import prisma from '@/lib/db';
import { evaluateStudentEligibility } from '@/lib/eligibility';
import { getCurrentPlacementCycle } from '@/lib/academic-cycle';
import { broadcastMessage } from '@/lib/realtime';
import { logger } from '@/lib/logger';

/**
 * Server-side service for placement-related database operations.
 * This service should only be used in API routes or Server Components.
 */

export const getPlacementDrives = async (studentId?: string, cycle?: string) => {
  const where = cycle && cycle !== 'all' ? { placementCycle: cycle } : undefined;
  if (studentId) {
    return prisma.placementDrive.findMany({
      where,
      orderBy: { date: 'asc' },
      include: {
        company: true,
        applications: {
          where: { studentId },
        },
        _count: {
          select: { applications: true },
        },
      },
    });
  }

  const [drives, students] = await Promise.all([
    prisma.placementDrive.findMany({
      where,
      orderBy: { date: 'asc' },
      include: {
        company: true,
        _count: {
          select: { applications: true },
        },
      },
    }),
    prisma.studentProfile.findMany({
      where: { user: { role: 'STUDENT' } },
      select: {
        cgpa: true,
        branch: true,
        year: true,
        class10Percentage: true,
        class12Percentage: true,
        semesterResults: {
          select: { sgpa: true, backlogs: true },
        },
      },
    }),
  ]);

  return drives.map((drive) => ({
    ...drive,
    eligibleCount: students.filter((s) => evaluateStudentEligibility(s, drive).isEligible).length,
  }));
};

export const notifyEligibleStudentsForDrive = async (drive: {
  id: string;
  role: string;
  ctc: string;
  date: Date;
  status: string;
  eligibilityCriteria: string | null;
  company: { name: string };
}) => {
  if (['completed', 'cancelled'].includes(drive.status.toLowerCase())) {
    return 0;
  }

  const students = await prisma.studentProfile.findMany({
    where: { user: { role: 'STUDENT' } },
    select: {
      userId: true,
      cgpa: true,
      branch: true,
      class10Percentage: true,
      class12Percentage: true,
      semesterResults: {
        select: {
          sgpa: true,
          backlogs: true,
        },
      },
    },
  });

  const eligibleUserIds = students
    .filter((student) => evaluateStudentEligibility(student, drive).isEligible)
    .map((student) => student.userId)
    .filter(Boolean);

  if (eligibleUserIds.length === 0) {
    return 0;
  }

  const formattedDate = new Date(drive.date).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const title = `New Placement Drive: ${drive.company.name}`;
  const message = `You are eligible for ${drive.role}${drive.ctc ? ` (${drive.ctc})` : ''} at ${drive.company.name}. Drive Date: ${formattedDate}.`;
  const type = 'INFO';

  await prisma.notification.createMany({
    data: eligibleUserIds.map((userId) => ({
      userId,
      title,
      message,
      type,
    })),
  });

  await Promise.allSettled(
    eligibleUserIds.flatMap((userId) => [
      broadcastMessage({
        channel: `user-${userId}`,
        event: 'notification',
        payload: { title, message, type, createdAt: new Date() },
      }),
      broadcastMessage({
        channel: `student-${userId}`,
        event: 'data-update',
        payload: { driveId: drive.id, action: 'DRIVE_CREATED' },
      }),
    ])
  );

  return eligibleUserIds.length;
};

export const createPlacementDrive = async (data: {
  companyId: string;
  role: string;
  ctc?: string;
  location?: string;
  date: string | Date;
  deadline?: string | Date | null;
  jobDescription?: string;
  ctcBreakup?: string;
  bondDetails?: string;
  selectionProcess?: string;
  attachmentUrl?: string;
  eligibilityCriteria?: string;
  status?: string;
  placementCycle?: string;
}) => {
  const drive = await prisma.placementDrive.create({
    data: {
      companyId: data.companyId,
      role: data.role,
      ctc: data.ctc || "",
      location: data.location || "",
      date: new Date(data.date),
      deadline: data.deadline ? new Date(data.deadline) : null,
      jobDescription: data.jobDescription || null,
      ctcBreakup: data.ctcBreakup || null,
      bondDetails: data.bondDetails || null,
      selectionProcess: data.selectionProcess || null,
      attachmentUrl: data.attachmentUrl || null,
      eligibilityCriteria: data.eligibilityCriteria || null,
      status: data.status || 'scheduled',
      placementCycle: data.placementCycle || getCurrentPlacementCycle(new Date(data.date)),
    },
    include: {
      company: true,
    },
  });

  try {
    await notifyEligibleStudentsForDrive(drive);
  } catch (err) {
    logger.warn('Failed to notify eligible students for new placement drive:', err);
  }

  return drive;
};

export const getPlacementStats = async () => {
  const [totalDrives, scheduledCount, ongoingCount, completedCount, totalApplications, placedCount] = await Promise.all([
    prisma.placementDrive.count(),
    prisma.placementDrive.count({ where: { status: 'scheduled' } }),
    prisma.placementDrive.count({ where: { status: 'ongoing' } }),
    prisma.placementDrive.count({ where: { status: 'completed' } }),
    prisma.application.count(),
    prisma.application.count({ where: { status: { in: ['placed', 'offered', 'PLACED', 'OFFERED'] } } })
  ]);

  return {
    totalDrives,
    scheduledCount,
    ongoingCount,
    completedCount,
    totalApplications,
    placedCount
  };
};
