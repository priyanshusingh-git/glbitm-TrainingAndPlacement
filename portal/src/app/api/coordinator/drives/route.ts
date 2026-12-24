import { NextRequest, NextResponse } from 'next/server';
import { authorize } from '@/lib/auth-middleware';
import prisma from '@/lib/db';
import { logger } from '@/lib/logger';

/**
 * GET /api/coordinator/drives - Fetch placement drives managed by the logged-in student coordinator
 */
export async function GET(req: NextRequest) {
  const authResult = await authorize(req, ['STUDENT']);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const student = await prisma.studentProfile.findUnique({
      where: { userId: authResult.id },
      select: {
        id: true,
        name: true,
        isCoordinator: true,
        coordinatorRole: true,
      },
    });

    if (!student || !student.isCoordinator) {
      return NextResponse.json({ error: 'Coordinator access required' }, { status: 403 });
    }

    const isLead = student.coordinatorRole === 'Lead Coordinator';

    const drives = isLead
      ? await prisma.placementDrive.findMany({
          include: {
            company: { select: { id: true, name: true, location: true } },
            _count: { select: { applications: true } },
            coordinators: {
              where: { studentId: student.id },
              select: { role: true },
            },
          },
          orderBy: { date: 'desc' },
        })
      : await prisma.placementDrive.findMany({
          where: {
            coordinators: {
              some: { studentId: student.id },
            },
          },
          include: {
            company: { select: { id: true, name: true, location: true } },
            _count: { select: { applications: true } },
            coordinators: {
              where: { studentId: student.id },
              select: { role: true },
            },
          },
          orderBy: { date: 'desc' },
        });

    return NextResponse.json({
      coordinator: {
        id: student.id,
        name: student.name,
        role: student.coordinatorRole || 'Drive Coordinator',
        isLead,
      },
      drives,
    });
  } catch (error) {
    logger.error('GET Coordinator Drives Error:', error);
    return NextResponse.json({ error: 'Failed to load coordinator drives' }, { status: 500 });
  }
}
