import { NextRequest, NextResponse } from 'next/server';
import { authorize } from '@/lib/auth-middleware';
import prisma from '@/lib/db';
import { logger } from '@/lib/logger';
import { broadcastMessage } from '@/lib/realtime';

async function requireLeadCoordinator(userId: string) {
  const student = await prisma.studentProfile.findUnique({
    where: { userId },
    select: { id: true, name: true, isCoordinator: true, coordinatorRole: true },
  });
  if (!student || !student.isCoordinator || student.coordinatorRole !== 'Lead Coordinator') {
    return null;
  }
  return student;
}

/**
 * GET /api/coordinator/team - Lead Coordinator views all active placement coordinators & their drives
 */
export async function GET(req: NextRequest) {
  const authResult = await authorize(req, ['STUDENT']);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const lead = await requireLeadCoordinator(authResult.id);
    if (!lead) {
      return NextResponse.json({ error: 'Lead Coordinator access required' }, { status: 403 });
    }

    const team = await prisma.studentProfile.findMany({
      where: { isCoordinator: true },
      select: {
        id: true,
        name: true,
        rollNo: true,
        admissionId: true,
        branch: true,
        year: true,
        coordinatorRole: true,
        user: { select: { email: true } },
        coordinatorAssignments: {
          include: {
            drive: {
              select: {
                id: true,
                role: true,
                date: true,
                status: true,
                company: { select: { name: true } },
              },
            },
          },
          orderBy: { assignedAt: 'desc' },
        },
      },
      orderBy: [{ coordinatorRole: 'asc' }, { name: 'asc' }],
    });

    return NextResponse.json(team);
  } catch (error) {
    logger.error('GET Coordinator Team Error:', error);
    return NextResponse.json({ error: 'Failed to load coordinator team' }, { status: 500 });
  }
}

/**
 * POST /api/coordinator/team - Lead Coordinator assigns an existing coordinator to a drive
 */
export async function POST(req: NextRequest) {
  const authResult = await authorize(req, ['STUDENT']);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const lead = await requireLeadCoordinator(authResult.id);
    if (!lead) {
      return NextResponse.json({ error: 'Lead Coordinator access required' }, { status: 403 });
    }

    const { studentId, driveId } = await req.json();
    if (!studentId || !driveId) {
      return NextResponse.json({ error: 'studentId and driveId are required' }, { status: 400 });
    }

    const target = await prisma.studentProfile.findFirst({
      where: { id: studentId, isCoordinator: true },
      select: { id: true, userId: true, name: true, coordinatorRole: true },
    });
    if (!target) {
      return NextResponse.json({ error: 'Coordinator not found' }, { status: 404 });
    }

    const assignment = await prisma.placementCoordinatorAssignment.upsert({
      where: { driveId_studentId: { driveId, studentId } },
      update: {},
      create: {
        driveId,
        studentId,
        role: target.coordinatorRole || 'Drive Coordinator',
      },
    });

    await Promise.all([
      broadcastMessage({ channel: 'admin_updates', event: 'coordinators_updated', payload: { studentId, driveId } }).catch(() => {}),
      broadcastMessage({ channel: `user-${target.userId}`, event: 'coordinator_updated', payload: { driveId } }).catch(() => {}),
    ]);

    return NextResponse.json(assignment, { status: 201 });
  } catch (error) {
    logger.error('POST Coordinator Team Error:', error);
    return NextResponse.json({ error: 'Failed to assign drive' }, { status: 500 });
  }
}

/**
 * DELETE /api/coordinator/team?assignmentId=... - Lead Coordinator removes a drive assignment
 */
export async function DELETE(req: NextRequest) {
  const authResult = await authorize(req, ['STUDENT']);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const lead = await requireLeadCoordinator(authResult.id);
    if (!lead) {
      return NextResponse.json({ error: 'Lead Coordinator access required' }, { status: 403 });
    }

    const assignmentId = new URL(req.url).searchParams.get('assignmentId');
    if (!assignmentId) {
      return NextResponse.json({ error: 'assignmentId is required' }, { status: 400 });
    }

    await prisma.placementCoordinatorAssignment.delete({ where: { id: assignmentId } });
    await broadcastMessage({ channel: 'admin_updates', event: 'coordinators_updated', payload: { assignmentId } }).catch(() => {});

    return NextResponse.json({ message: 'Drive assignment removed' });
  } catch (error) {
    logger.error('DELETE Coordinator Team Error:', error);
    return NextResponse.json({ error: 'Failed to remove drive assignment' }, { status: 500 });
  }
}
