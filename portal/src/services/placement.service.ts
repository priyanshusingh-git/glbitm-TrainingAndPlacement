import prisma from '@/lib/db';

/**
 * Server-side service for placement-related database operations.
 * This service should only be used in API routes or Server Components.
 */

export const getPlacementDrives = async (studentId?: string) => {
  return prisma.placementDrive.findMany({
    orderBy: { date: 'asc' },
    include: {
      company: true,
      applications: studentId
        ? {
            where: { studentId },
          }
        : true,
      _count: {
        select: { applications: true },
      },
    },
  });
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
}) => {
  return prisma.placementDrive.create({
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
    },
    include: {
      company: true,
    },
  });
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
