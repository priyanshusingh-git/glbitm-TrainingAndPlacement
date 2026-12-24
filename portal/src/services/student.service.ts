import bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';
import prisma from '@/lib/db';
import { logger } from '@/lib/logger';
import { generateStrongPassword } from '@/lib/password';
import { sendWelcomeEmail } from '@/services/email.service';
import { logAudit } from '@/services/audit.service';
import { broadcastMessage } from '@/lib/realtime';
import { publishEmailTask } from '@/services/qstash.service';

/**
 * Server-side service for student-related database operations.
 */

export const getStudents = async () => {
  return prisma.studentProfile.findMany({
    include: {
      user: { select: { email: true, role: true } },
      batch: { select: { id: true, name: true } },
      applications: { select: { status: true } },
      semesterResults: { select: { backlogs: true, sgpa: true, semester: true } }
    },
    orderBy: { admissionId: 'asc' }
  });
};

export const getStudentById = async (id: string) => {
  // Query by profile ID or userId to support both admin and student views
  const student = await prisma.studentProfile.findFirst({
    where: { 
      OR: [
        { id },
        { userId: id }
      ]
    },
    include: {
      user: { select: { email: true, role: true, name: true } },
      batch: true,
      trainingGroup: true,
      semesterResults: {
        orderBy: { semester: 'asc' }
      },
      projects: {
        orderBy: { createdAt: 'desc' }
      },
      certifications: {
        orderBy: { issueDate: 'desc' }
      },
      codingProfiles: true,
      hackathons: {
        orderBy: { date: 'desc' }
      },
      workExperience: {
        orderBy: { startDate: 'desc' }
      },
      education: true,
      results: {
        include: { test: true },
        orderBy: { test: { date: 'desc' } }
      },
      coordinatorAssignments: {
        include: {
          drive: {
            include: { company: true }
          }
        },
        orderBy: { assignedAt: 'desc' }
      },
      attendances: {
        include: { session: true, batch: true },
        orderBy: { date: 'desc' }
      },
      applications: {
        include: {
          drive: {
            include: { company: true }
          }
        },
        orderBy: { appliedAt: 'desc' }
      }
    }
  });

  if (student && student.semesterResults && student.semesterResults.length > 0) {
    const validSgpas = student.semesterResults
      .map(s => s.sgpa)
      .filter((s): s is number => s !== null && s !== undefined && !isNaN(Number(s)) && Number(s) > 0);

    if (validSgpas.length > 0) {
      const calculatedCgpa = parseFloat((validSgpas.reduce((a, b) => a + Number(b), 0) / validSgpas.length).toFixed(2));
      if (student.cgpa !== calculatedCgpa) {
        await prisma.studentProfile.update({
          where: { id: student.id },
          data: { cgpa: calculatedCgpa }
        });
        student.cgpa = calculatedCgpa;
      }
    }
  }

  return student;
};

export const createStudent = async (data: any) => {
  const { email, name, rollNo, admissionId, branch, course, batch } = data;

  if (!email || !email.trim()) {
    throw new Error("Student email address is required");
  }
  const cleanEmail = email.trim().toLowerCase();

  // 1. Check existing
  const existingUser = await prisma.user.findUnique({ where: { email: cleanEmail } });
  if (existingUser) throw new Error("A user with this email already exists");

  if (rollNo && rollNo.trim()) {
    const existingProfile = await prisma.studentProfile.findUnique({ where: { rollNo: rollNo.trim() } });
    if (existingProfile) throw new Error("A student profile with this roll number already exists");
  }

  if (admissionId && admissionId.trim()) {
    const existingAdm = await prisma.studentProfile.findUnique({ where: { admissionId: admissionId.trim() } });
    if (existingAdm) throw new Error("A student profile with this admission ID already exists");
  }

  // Derive initial student display name
  let studentName = (name || "").trim();
  if (!studentName) {
    const localPart = cleanEmail.split("@")[0];
    studentName = localPart
      .replace(/[._-]+/g, ' ')
      .replace(/\b\w/g, (c: string) => c.toUpperCase());
  }

  // 2. Generate Random Temp Password & Induction Token
  const password = generateStrongPassword(10);
  const hashedPassword = await bcrypt.hash(password, 10);
  const magicToken = randomUUID();
  const magicTokenExpires = new Date(Date.now() + 48 * 60 * 60 * 1000); // 48 hours

  // 3. Create User & Profile in Database natively
  const result = await prisma.$transaction(async (tx: any) => {
    const user = await tx.user.create({
      data: {
        email: cleanEmail,
        password: hashedPassword,
        role: 'STUDENT',
        mustChangePassword: true,
        name: studentName,
        magicToken,
        magicTokenExpires
      }
    });

    const profile = await tx.studentProfile.create({
      data: {
        userId: user.id,
        admissionId: admissionId ? admissionId.trim() : null,
        rollNo: rollNo ? rollNo.trim() : null,
        branch: branch || null,
        name: studentName,
        skills: []
      }
    });

    // 4. Queue Welcome Email
    const emailQueue = await tx.emailQueue.create({
      data: {
        to: cleanEmail,
        subject: "Welcome to GL Bajaj Training & Placement Portal",
        payload: JSON.stringify({ 
          name: studentName, 
          email: cleanEmail, 
          magicToken 
        }),
        status: "PENDING"
      }
    });

    return { user, profile, emailQueueId: emailQueue.id };
  });

  // Asynchronously dispatch to QStash
  publishEmailTask(result.emailQueueId).catch(err => {
    logger.error("Failed to asynchronously publish QStash email task", err);
  });

  return { ...result.profile, emailSent: true };
};

export const updateStudent = async (id: string, body: any, performedById: string, context?: { ipAddress?: string; userAgent?: string }) => {
  const { name, email, role, isProfileLocked, branch, year, currentSemester, semesterResults, ...rest } = body;

  let profile = await prisma.studentProfile.findUnique({
    where: { id },
    include: { user: true }
  });
  if (!profile) {
    profile = await prisma.studentProfile.findUnique({
      where: { userId: id },
      include: { user: true }
    });
  }

  if (!profile) throw new Error('Student profile not found');

  const userId = profile.userId;
  const profileId = profile.id;

  // 1. Update User details if provided
  if (name || email || role) {
    if (email && email !== profile.user?.email) {
      const existingUser = await prisma.user.findFirst({
        where: { email: email.trim().toLowerCase(), NOT: { id: userId } }
      });
      if (existingUser) {
        throw new Error(`Email "${email}" is already in use by another user`);
      }
    }

    await prisma.user.update({
      where: { id: userId },
      data: {
        ...(name && { name: name.trim() }),
        ...(email && { email: email.trim().toLowerCase() }),
        ...(role && { role })
      }
    });
  }

  // 2. Check unique constraints for rollNo and admissionId if changed
  if (body.admissionId && body.admissionId !== profile.admissionId) {
    const existingAdm = await prisma.studentProfile.findFirst({
      where: { admissionId: body.admissionId.trim().toUpperCase(), NOT: { id: profileId } }
    });
    if (existingAdm) {
      throw new Error(`Admission ID "${body.admissionId}" is already assigned to another student`);
    }
  }

  if (body.rollNo && body.rollNo !== profile.rollNo) {
    const existingRoll = await prisma.studentProfile.findFirst({
      where: { rollNo: body.rollNo.trim(), NOT: { id: profileId } }
    });
    if (existingRoll) {
      throw new Error(`University Roll Number "${body.rollNo}" is already assigned to another student`);
    }
  }

  // 3. Prepare StudentProfile update data
  const profileData: any = {};
  if (typeof isProfileLocked === 'boolean') profileData.isProfileLocked = isProfileLocked;
  if (typeof body.isBasicInfoLocked === 'boolean') profileData.isBasicInfoLocked = body.isBasicInfoLocked;
  if (typeof body.isAcademicInfoLocked === 'boolean') profileData.isAcademicInfoLocked = body.isAcademicInfoLocked;
  if (typeof body.isJeeInfoLocked === 'boolean') profileData.isJeeInfoLocked = body.isJeeInfoLocked;
  if (typeof body.isClass10Locked === 'boolean') profileData.isClass10Locked = body.isClass10Locked;
  if (typeof body.isClass12Locked === 'boolean') profileData.isClass12Locked = body.isClass12Locked;
  if (typeof body.isDiplomaLocked === 'boolean') profileData.isDiplomaLocked = body.isDiplomaLocked;
  if (typeof body.isPersonalInfoLocked === 'boolean') profileData.isPersonalInfoLocked = body.isPersonalInfoLocked;
  if (typeof body.isFamilyInfoLocked === 'boolean') profileData.isFamilyInfoLocked = body.isFamilyInfoLocked;
  if (typeof body.isAddressInfoLocked === 'boolean') profileData.isAddressInfoLocked = body.isAddressInfoLocked;

  if (name !== undefined) profileData.name = name ? name.trim() : null;
  if (branch !== undefined) profileData.branch = branch ? branch.trim() : null;
  if (year !== undefined) profileData.year = year ? parseInt(year.toString()) : null;
  if (currentSemester !== undefined) profileData.currentSemester = currentSemester ? parseInt(currentSemester.toString()) : null;

  // Date of birth
  if (body.dob !== undefined) {
    profileData.dob = body.dob ? new Date(body.dob) : null;
  }

  // String fields
  const stringFields = [
    'studentType', 'rollNo', 'admissionId', 'section', 'course', 'gender', 'jeeApplicationNo', 'jeeQuota', 'jeeAllotmentCategory', 'jeeAllotmentQuota',
    'mobileNo', 'personalEmail',
    'fatherName', 'fatherMobile', 'fatherOccupation', 'fatherEmail',
    'motherName', 'motherMobile', 'motherOccupation', 'motherEmail',
    'presentHouseNo', 'presentLocality', 'presentCity', 'presentDistrict', 'presentState', 'presentPincode', 'presentBlock', 'presentTehsil', 'presentCountry',
    'permanentHouseNo', 'permanentLocality', 'permanentCity', 'permanentDistrict', 'permanentState', 'permanentPincode', 'permanentBlock', 'permanentTehsil', 'permanentCountry',
    'class10School', 'class10Board',
    'class12School', 'class12Board',
    'diplomaInstitute', 'diplomaBranch',
    'leetcodeId', 'githubId', 'codechefId', 'linkedinId', 'resumeLink', 'bio',
    'trainingGroupId', 'batchId'
  ];

  stringFields.forEach(field => {
    if (body[field] !== undefined) {
      if (body[field] === "" || body[field] === "none" || body[field] === null) {
        profileData[field] = null;
      } else if (typeof body[field] === 'string') {
        profileData[field] = body[field].trim();
      } else {
        profileData[field] = body[field];
      }
    }
  });

  // Numeric float & int fields
  const numericFields: { key: string; isFloat: boolean }[] = [
    { key: 'cgpa', isFloat: true },
    { key: 'attendancePercentage', isFloat: true },
    { key: 'class10Percentage', isFloat: true },
    { key: 'class10Year', isFloat: false },
    { key: 'class12Percentage', isFloat: true },
    { key: 'class12PcmPercentage', isFloat: true },
    { key: 'class12MathPercentage', isFloat: true },
    { key: 'class12Year', isFloat: false },
    { key: 'diplomaPercentage', isFloat: true },
    { key: 'diplomaYear', isFloat: false },
    { key: 'jeeRank', isFloat: false },
    { key: 'jeePercentile', isFloat: true },
    { key: 'jeeQuotaRank', isFloat: false },
  ];

  numericFields.forEach(({ key, isFloat }) => {
    if (body[key] !== undefined) {
      if (body[key] === null || body[key] === "") {
        profileData[key] = null;
      } else {
        const val = isFloat ? parseFloat(body[key].toString()) : parseInt(body[key].toString());
        profileData[key] = isNaN(val) ? null : val;
      }
    }
  });

  // 4. Update Profile
  if (Object.keys(profileData).length > 0) {
    await prisma.studentProfile.update({
      where: { id: profileId },
      data: profileData
    });

    const ipAddress = context?.ipAddress;
    const userAgent = context?.userAgent;

    // Check if isProfileLocked explicitly changed
    if (typeof isProfileLocked === 'boolean' && isProfileLocked !== profile.isProfileLocked) {
      await logAudit({
        action: isProfileLocked ? 'LOCK' : 'UNLOCK',
        entityType: 'STUDENT',
        entityId: userId,
        performedById,
        details: { previousStatus: profile.isProfileLocked, currentStatus: isProfileLocked },
        ipAddress,
        userAgent
      });

      const notification = await prisma.notification.create({
        data: {
          userId,
          title: isProfileLocked ? "Profile Locked 🔒" : "Profile Unlocked 🔓",
          message: isProfileLocked
            ? "Your entire profile has been locked by admin. You can no longer make changes."
            : "Your profile has been unlocked by admin. You can now make changes.",
          type: isProfileLocked ? 'WARNING' : 'SUCCESS'
        }
      });

      try {
        await broadcastMessage({
          channel: `student-${userId}`,
          event: 'data-update',
          payload: { type: isProfileLocked ? 'PROFILE_LOCKED' : 'PROFILE_UNLOCKED' }
        });

        await broadcastMessage({
          channel: `user-${userId}`,
          event: 'notification',
          payload: notification
        });
      } catch (broadcastError) {
        logger.warn('Realtime broadcast failed during profile status change:', broadcastError);
      }
    } else {
      await logAudit({
        action: 'UPDATE',
        entityType: 'STUDENT',
        entityId: userId,
        performedById,
        details: { updatedFields: Object.keys(profileData) },
        ipAddress,
        userAgent
      });

      const updateFields = Object.keys(profileData).filter(k => !k.includes('Locked'));
      if (updateFields.length > 0) {
        try {
          await broadcastMessage({
            channel: `student-${userId}`,
            event: 'data-update',
            payload: { type: 'PROFILE_UPDATED' }
          });
        } catch (broadcastError) {
          logger.warn('Realtime broadcast failed during profile data update:', broadcastError);
        }
      }
    }
  }

  // 5. Semester Results
  if (semesterResults && Array.isArray(semesterResults)) {
    for (const sem of semesterResults) {
      if (!sem.semester) continue;
      const semNumber = parseInt(sem.semester.toString());
      const sgpa = sem.sgpa !== undefined && sem.sgpa !== null && sem.sgpa !== "" ? parseFloat(sem.sgpa.toString()) : null;
      const backlogs = sem.backlogs !== undefined && sem.backlogs !== null && sem.backlogs !== "" ? parseInt(sem.backlogs.toString()) : 0;
      const totalMarks = sem.totalMarks !== undefined && sem.totalMarks !== null && sem.totalMarks !== "" ? parseInt(sem.totalMarks.toString()) : null;
      const obtainedMarks = sem.obtainedMarks !== undefined && sem.obtainedMarks !== null && sem.obtainedMarks !== "" ? parseInt(sem.obtainedMarks.toString()) : null;

      let percentage: number | null = null;
      if (sem.percentage !== undefined && sem.percentage !== null && sem.percentage !== "") {
        percentage = parseFloat(sem.percentage.toString());
      } else if (obtainedMarks !== null && totalMarks !== null && totalMarks > 0) {
        percentage = parseFloat(((obtainedMarks / totalMarks) * 100).toFixed(2));
      } else if (sgpa !== null && !isNaN(sgpa)) {
        percentage = parseFloat((sgpa * 10).toFixed(2));
      }

      await prisma.semesterResult.upsert({
        where: {
          studentId_semester: {
            studentId: profileId,
            semester: semNumber
          }
        },
        update: {
          sgpa: isNaN(sgpa as number) ? null : sgpa,
          backlogs: isNaN(backlogs) ? 0 : backlogs,
          totalMarks: isNaN(totalMarks as number) ? null : totalMarks,
          obtainedMarks: isNaN(obtainedMarks as number) ? null : obtainedMarks,
          percentage: isNaN(percentage as number) ? null : percentage
        },
        create: {
          studentId: profileId,
          semester: semNumber,
          sgpa: isNaN(sgpa as number) ? null : sgpa,
          backlogs: isNaN(backlogs) ? 0 : backlogs,
          totalMarks: isNaN(totalMarks as number) ? null : totalMarks,
          obtainedMarks: isNaN(obtainedMarks as number) ? null : obtainedMarks,
          percentage: isNaN(percentage as number) ? null : percentage
        }
      });
    }
  }

  // 6. Recalculate & Persist Overall Cumulative CGPA (Average of all valid Semester SGPAs)
  const allSemesters = await prisma.semesterResult.findMany({
    where: { studentId: profileId }
  });
  const validSgpas = allSemesters
    .map(s => s.sgpa)
    .filter((s): s is number => s !== null && s !== undefined && !isNaN(Number(s)) && Number(s) > 0);

  let finalCgpa: number | null = null;
  if (validSgpas.length > 0) {
    const avg = validSgpas.reduce((acc, curr) => acc + Number(curr), 0) / validSgpas.length;
    finalCgpa = parseFloat(avg.toFixed(2));
  } else if (profileData.cgpa !== undefined && profileData.cgpa !== null) {
    finalCgpa = profileData.cgpa;
  }

  if (finalCgpa !== null || profileData.cgpa === null) {
    await prisma.studentProfile.update({
      where: { id: profileId },
      data: { cgpa: finalCgpa }
    });
  }

  return getStudentById(profileId);
};

export const deleteStudent = async (id: string) => {
  let profile = await prisma.studentProfile.findUnique({ where: { id } });
  if (!profile) {
    profile = await prisma.studentProfile.findUnique({ where: { userId: id } });
  }

  if (!profile) throw new Error('Student profile not found');

  const userId = profile.userId;

  // 1. Prisma Delete (Cascade takes care of profile links)
  await prisma.studentProfile.delete({ where: { id: profile.id } });
  await prisma.notification.deleteMany({ where: { userId } });

  // 2. User Table Delete (Postgres is sole authority)
  await prisma.user.delete({ where: { id: userId } });

  return { message: 'Student deleted successfully' };
};
