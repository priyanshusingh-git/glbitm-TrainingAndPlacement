import { NextRequest, NextResponse } from 'next/server';
import { authorize } from '@/lib/auth-middleware';
import prisma from '@/lib/db';
import { z } from 'zod';
import { logger } from '@/lib/logger';
import { broadcastMessage } from '@/lib/realtime';

const studentProfileUpdateSchema = z.object({
  name: z.string().optional(),
  dob: z.string().datetime().optional().nullable(),
  gender: z.enum(['Male', 'Female', 'Other']).optional().nullable(),
  rollNo: z.string().regex(/^\d{13}$/, "Roll Number must be exactly 13 digits").optional().nullable(),
  branch: z.string().optional().nullable(),
  year: z.number().optional().nullable(),
  course: z.string().optional().nullable(),
  studentType: z.string().optional().nullable(),
  jeeApplicationNo: z.string().max(40).optional().nullable(),
  jeeRank: z.number().int().positive().optional().nullable(),
  jeePercentile: z.number().min(0).max(100).optional().nullable(),
  jeeQuota: z.string().max(100).optional().nullable(),
  jeeQuotaRank: z.number().int().positive().optional().nullable(),
  jeeAllotmentCategory: z.string().max(100).optional().nullable(),
  jeeAllotmentQuota: z.string().max(100).optional().nullable(),
  admissionId: z.string().min(6).max(15).regex(/^[A-Z0-9]+$/).optional().nullable(),
  currentSemester: z.number().optional().nullable(),

 class10School: z.string().optional().nullable(),
 class10Board: z.string().optional().nullable(),
 class10Percentage: z.number().optional().nullable(),
 class10Year: z.number().optional().nullable(),

 class12School: z.string().optional().nullable(),
 class12Board: z.string().optional().nullable(),
 class12Percentage: z.number().optional().nullable(),
 class12PcmPercentage: z.number().optional().nullable(),
 class12MathPercentage: z.number().optional().nullable(),
 class12Year: z.number().optional().nullable(),

 diplomaInstitute: z.string().optional().nullable(),
 diplomaBranch: z.string().optional().nullable(),
 diplomaPercentage: z.number().optional().nullable(),
 diplomaYear: z.number().optional().nullable(),

 photoUrl: z.string().optional().nullable(),

 // Career Fields
 githubId: z.string().optional().nullable(),
 leetcodeId: z.string().optional().nullable(),
 codechefId: z.string().optional().nullable(),
 linkedinId: z.string().optional().nullable(),
 resumeLink: z.string().optional().nullable(),
 bio: z.string().optional().nullable(),
 skills: z.array(z.string()).optional(),

 // Personal Fields
 mobileNo: z.string().optional().nullable(),
 personalEmail: z.string().optional().nullable(),
 fatherName: z.string().optional().nullable(),
 fatherOccupation: z.string().optional().nullable(),
 fatherMobile: z.string().optional().nullable(),
 fatherEmail: z.string().optional().nullable(),
 motherName: z.string().optional().nullable(),
 motherOccupation: z.string().optional().nullable(),
 motherMobile: z.string().optional().nullable(),
 motherEmail: z.string().optional().nullable(),
 presentHouseNo: z.string().optional().nullable(),
 presentBlock: z.string().optional().nullable(),
 presentLocality: z.string().optional().nullable(),
 presentCity: z.string().optional().nullable(),
 presentTehsil: z.string().optional().nullable(),
 presentDistrict: z.string().optional().nullable(),
 presentState: z.string().optional().nullable(),
 presentCountry: z.string().optional().nullable(),
 presentPincode: z.string().optional().nullable(),
 permanentHouseNo: z.string().optional().nullable(),
 permanentBlock: z.string().optional().nullable(),
 permanentLocality: z.string().optional().nullable(),
 permanentCity: z.string().optional().nullable(),
 permanentTehsil: z.string().optional().nullable(),
 permanentDistrict: z.string().optional().nullable(),
 permanentState: z.string().optional().nullable(),
 permanentCountry: z.string().optional().nullable(),
 permanentPincode: z.string().optional().nullable(),

 isBasicInfoLocked: z.boolean().optional(),
 isAcademicInfoLocked: z.boolean().optional(),
 isJeeInfoLocked: z.boolean().optional(),
 isClass10Locked: z.boolean().optional(),
 isClass12Locked: z.boolean().optional(),
 isDiplomaLocked: z.boolean().optional(),
 isPersonalInfoLocked: z.boolean().optional(),
 isFamilyInfoLocked: z.boolean().optional(),
 isAddressInfoLocked: z.boolean().optional(),

  semesterResults: z.array(z.object({
    semester: z.number(),
    sgpa: z.number(),
    backlogs: z.number().optional(),
    totalMarks: z.number().optional(),
    obtainedMarks: z.number().optional(),
    percentage: z.number().optional(),
    isLocked: z.boolean().optional()
  })).optional()
});

export async function GET(req: NextRequest) {
 const authResult = await authorize(req, ['STUDENT']);
 if (authResult instanceof NextResponse) return authResult;

 try {
 const student = await prisma.studentProfile.findUnique({
 where: { userId: authResult.id },
 include: {
 batch: true,
 results: { include: { test: true } },
 attendances: true,
 semesterResults: { orderBy: { semester: 'asc' } }
 }
 });

 if (!student) {
 return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
 }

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

  return NextResponse.json(student);
 } catch (error) {
 logger.error("Get Profile Error:", error);
 return NextResponse.json({ error: 'Server error' }, { status: 500 });
 }
}

export async function PUT(req: NextRequest) {
 const authResult = await authorize(req, ['STUDENT']);
 if (authResult instanceof NextResponse) return authResult;

 try {
 const body = await req.json();

 const validation = studentProfileUpdateSchema.safeParse(body);
 if (!validation.success) {
 return NextResponse.json({ error: validation.error.errors[0].message }, { status: 400 });
 }

 const value = validation.data;

 const currentProfile = await prisma.studentProfile.findUnique({
 where: { userId: authResult.id },
 include: { user: { select: { email: true } } },
 });

 if (!currentProfile) {
 return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
 }

 if (currentProfile.isProfileLocked) {
 return NextResponse.json({ error:"Your profile is locked. Contact admin to make changes." }, { status: 403 });
 }

 const { semesterResults, photoUrl, ...otherFields } = value;

 // @ts-ignore
 delete otherFields.isProfileLocked;

 // @ts-ignore
 if (otherFields.isBasicInfoLocked !== true) delete otherFields.isBasicInfoLocked;
 // @ts-ignore
 if (otherFields.isAcademicInfoLocked !== true) delete otherFields.isAcademicInfoLocked;
 // @ts-ignore
 if (otherFields.isJeeInfoLocked !== true) delete otherFields.isJeeInfoLocked;
 // @ts-ignore
 if (otherFields.isClass10Locked !== true) delete otherFields.isClass10Locked;
 // @ts-ignore
 if (otherFields.isClass12Locked !== true) delete otherFields.isClass12Locked;
 // @ts-ignore
 if (otherFields.isDiplomaLocked !== true) delete otherFields.isDiplomaLocked;
 // @ts-ignore
 if (otherFields.isPersonalInfoLocked !== true) delete otherFields.isPersonalInfoLocked;
 // @ts-ignore
 if (otherFields.isFamilyInfoLocked !== true) delete otherFields.isFamilyInfoLocked;
 // @ts-ignore
 if (otherFields.isAddressInfoLocked !== true) delete otherFields.isAddressInfoLocked;

 const basicInfoFields = ['name', 'dob', 'gender', 'fatherName', 'motherName'];
 const academicInfoFields = ['rollNo', 'admissionId', 'branch', 'year', 'currentSemester', 'course', 'studentType'];
 const jeeInfoFields = ['jeeApplicationNo', 'jeeRank', 'jeePercentile', 'jeeQuota', 'jeeQuotaRank', 'jeeAllotmentCategory', 'jeeAllotmentQuota'];
 const class10Fields = ['class10School', 'class10Board', 'class10Percentage', 'class10Year'];
 const class12Fields = ['class12School', 'class12Board', 'class12Percentage', 'class12PcmPercentage', 'class12MathPercentage', 'class12Year'];
 const diplomaFields = ['diplomaInstitute', 'diplomaBranch', 'diplomaPercentage', 'diplomaYear'];
 const personalInfoFields = ['mobileNo', 'personalEmail'];
 const familyInfoFields = [
   'fatherOccupation', 'fatherMobile', 'fatherEmail',
   'motherOccupation', 'motherMobile', 'motherEmail',
 ];
 const addressInfoFields = [
   'permanentHouseNo', 'permanentBlock', 'permanentLocality', 'permanentCity', 'permanentTehsil', 'permanentDistrict', 'permanentState', 'permanentCountry', 'permanentPincode',
 ];

 const hasFieldUpdate = (fields: string[]) => fields.some(f => (otherFields as any)[f] !== undefined);

 if (currentProfile.isBasicInfoLocked && hasFieldUpdate(basicInfoFields)) {
 return NextResponse.json({ error:"Core identity details are read-only once saved. Contact your placement department or admin office to update them." }, { status: 403 });
 }
 if (currentProfile.isAcademicInfoLocked && hasFieldUpdate(academicInfoFields)) {
 return NextResponse.json({ error:"Academic standing details are read-only once saved. Contact your placement department or admin office to update them." }, { status: 403 });
 }
 if (currentProfile.isJeeInfoLocked && hasFieldUpdate(jeeInfoFields)) {
 return NextResponse.json({ error:"JEE admission details are read-only once saved. Contact your placement department or admin office to update them." }, { status: 403 });
 }
 if (currentProfile.isClass10Locked && hasFieldUpdate(class10Fields)) {
 return NextResponse.json({ error:"Class 10 details are read-only once saved. Contact your placement department or admin office to update them." }, { status: 403 });
 }
 if (currentProfile.isClass12Locked && hasFieldUpdate(class12Fields)) {
 return NextResponse.json({ error:"Class 12 details are read-only once saved. Contact your placement department or admin office to update them." }, { status: 403 });
 }
 if (currentProfile.isDiplomaLocked && hasFieldUpdate(diplomaFields)) {
 return NextResponse.json({ error:"Diploma details are read-only once saved. Contact your placement department or admin office to update them." }, { status: 403 });
 }
 if (currentProfile.isPersonalInfoLocked && hasFieldUpdate(personalInfoFields)) {
 return NextResponse.json({ error:"Direct contact section is locked. Contact your placement department or admin office to make changes." }, { status: 403 });
 }
 if (currentProfile.isFamilyInfoLocked && hasFieldUpdate(familyInfoFields)) {
 return NextResponse.json({ error:"Parents' contact section is locked. Contact your placement department or admin office to make changes." }, { status: 403 });
 }
 if (currentProfile.isAddressInfoLocked && hasFieldUpdate(addressInfoFields)) {
 return NextResponse.json({ error:"Permanent address is locked. Contact your placement department or admin office to make changes." }, { status: 403 });
 }

 // Prevent parent mobile/email from matching student's own mobile or emails
 const normPhone = (p?: string | null) => (p || '').replace(/\D/g, '').slice(-10);
 const normEmail = (em?: string | null) => (em || '').trim().toLowerCase();

 const effectiveStudentMobile = normPhone(otherFields.mobileNo !== undefined ? otherFields.mobileNo : currentProfile.mobileNo);
 const effectiveStudentPersonalEmail = normEmail(otherFields.personalEmail !== undefined ? otherFields.personalEmail : currentProfile.personalEmail);
 const studentCollegeEmail = normEmail(currentProfile.user?.email);
 const effectiveFatherMobile = normPhone(otherFields.fatherMobile !== undefined ? otherFields.fatherMobile : currentProfile.fatherMobile);
 const effectiveMotherMobile = normPhone(otherFields.motherMobile !== undefined ? otherFields.motherMobile : currentProfile.motherMobile);
 const effectiveFatherEmail = normEmail(otherFields.fatherEmail !== undefined ? otherFields.fatherEmail : currentProfile.fatherEmail);
 const effectiveMotherEmail = normEmail(otherFields.motherEmail !== undefined ? otherFields.motherEmail : currentProfile.motherEmail);

 if (effectiveStudentMobile && effectiveStudentMobile.length === 10) {
   if (otherFields.fatherMobile !== undefined && effectiveFatherMobile === effectiveStudentMobile) {
     return NextResponse.json({ error: "Father's mobile number cannot be the same as the student's mobile number." }, { status: 400 });
   }
   if (otherFields.motherMobile !== undefined && effectiveMotherMobile === effectiveStudentMobile) {
     return NextResponse.json({ error: "Mother's mobile number cannot be the same as the student's mobile number." }, { status: 400 });
   }
   if (otherFields.mobileNo !== undefined && (effectiveStudentMobile === effectiveFatherMobile || effectiveStudentMobile === effectiveMotherMobile)) {
     return NextResponse.json({ error: "Student's mobile number cannot match father's or mother's mobile number." }, { status: 400 });
   }
 }

 const studentEmails = new Set([effectiveStudentPersonalEmail, studentCollegeEmail].filter(Boolean));
 if (otherFields.fatherEmail !== undefined && effectiveFatherEmail && studentEmails.has(effectiveFatherEmail)) {
   return NextResponse.json({ error: "Father's email cannot be the same as the student's email." }, { status: 400 });
 }
 if (otherFields.motherEmail !== undefined && effectiveMotherEmail && studentEmails.has(effectiveMotherEmail)) {
   return NextResponse.json({ error: "Mother's email cannot be the same as the student's email." }, { status: 400 });
 }
 if (otherFields.personalEmail !== undefined && effectiveStudentPersonalEmail && (effectiveStudentPersonalEmail === effectiveFatherEmail || effectiveStudentPersonalEmail === effectiveMotherEmail)) {
   return NextResponse.json({ error: "Student's personal email cannot match father's or mother's email." }, { status: 400 });
 }

  const updateData: any = { ...otherFields };
  if (photoUrl !== undefined) updateData.photoUrl = photoUrl;
  

  let student = await prisma.studentProfile.update({
  where: { userId: authResult.id },
  data: updateData
  });

 if (semesterResults && Array.isArray(semesterResults)) {
 if (currentProfile.currentSemester) {
 const invalidSemester = semesterResults.find(r => r.semester > (currentProfile.currentSemester as number));
 if (invalidSemester) {
 return NextResponse.json({
 error: `Cannot add results for Semester ${invalidSemester.semester}. Your current semester is ${currentProfile.currentSemester}.`
 }, { status: 400 });
 }
 }

 for (const result of semesterResults) {
    let percentage: number | null = null;
    if (result.percentage !== undefined && result.percentage !== null) {
      percentage = result.percentage;
    } else if (result.obtainedMarks !== undefined && result.obtainedMarks !== null && result.totalMarks && result.totalMarks > 0) {
      percentage = parseFloat(((result.obtainedMarks / result.totalMarks) * 100).toFixed(2));
    } else if (result.sgpa !== undefined && result.sgpa !== null) {
      percentage = parseFloat((result.sgpa * 10).toFixed(2));
    }

 await prisma.semesterResult.upsert({
 where: { studentId_semester: { studentId: student.id, semester: result.semester } },
 update: {
 sgpa: result.sgpa,
 backlogs: result.backlogs || 0,
 totalMarks: result.totalMarks,
 obtainedMarks: result.obtainedMarks,
 percentage: percentage
 },
 create: {
 studentId: student.id,
 semester: result.semester,
 sgpa: result.sgpa,
 backlogs: result.backlogs || 0,
 totalMarks: result.totalMarks,
 obtainedMarks: result.obtainedMarks,
 percentage: percentage
 }
 });
 }

 // Recalculate & Persist Overall Cumulative CGPA
 const allSems = await prisma.semesterResult.findMany({
   where: { studentId: student.id }
 });
 const validSgpas = allSems
   .map(s => s.sgpa)
   .filter((s): s is number => s !== null && s !== undefined && !isNaN(Number(s)) && Number(s) > 0);

 if (validSgpas.length > 0) {
   const calculatedCgpa = parseFloat((validSgpas.reduce((a, b) => a + Number(b), 0) / validSgpas.length).toFixed(2));
   student = await prisma.studentProfile.update({
     where: { id: student.id },
     data: { cgpa: calculatedCgpa }
   });
 }
 }

  // Broadcast real-time update to the student's dashboard
  await broadcastMessage({
    channel: `student-${authResult.id}`,
    event: 'data-update',
    payload: { type: 'PROFILE_UPDATED', name: student.name }
  });

  // Broadcast real-time update to the admin dashboard
  await broadcastMessage({
    channel: 'admin-activity',
    event: 'student-update',
    payload: { userId: authResult.id, student }
  });

  return NextResponse.json(student);

 } catch (error) {
 logger.error("Update Profile Error:", error);
 return NextResponse.json({ error: 'Server error' }, { status: 500 });
 }
}
