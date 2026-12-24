import { NextRequest, NextResponse } from 'next/server';
import { authorizeStaffPermission } from '@/lib/auth-middleware';
import prisma from '@/lib/db';
import { logger } from '@/lib/logger';
import { logAudit } from '@/services/audit.service';
import { broadcastMessage } from '@/lib/realtime';

/**
 * GET /api/placements/coordinators - List all Student Placement Coordinators and their assigned drives
 */
export async function GET(req: NextRequest) {
  const authResult = await authorizeStaffPermission(req, 'manage_coordinators');
  if (authResult instanceof NextResponse) return authResult;

  try {
    const coordinators = await prisma.studentProfile.findMany({
      where: { isCoordinator: true },
      select: {
        id: true,
        userId: true,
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
      orderBy: { name: 'asc' },
    });

    return NextResponse.json(coordinators);
  } catch (error) {
    logger.error('GET Placement Coordinators Error:', error);
    return NextResponse.json({ error: 'Failed to load placement coordinators' }, { status: 500 });
  }
}

/**
 * POST /api/placements/coordinators - Designate a student as Placement Coordinator and/or assign drives
 */
export async function POST(req: NextRequest) {
  const authResult = await authorizeStaffPermission(req, 'manage_coordinators');
  if (authResult instanceof NextResponse) return authResult;

  try {
    const body = await req.json();
    const {
      studentId,
      coordinatorRole = 'Drive Coordinator',
      driveIds = [],
    } = body as {
      studentId?: string;
      coordinatorRole?: string;
      driveIds?: string[];
    };

    if (!studentId) {
      return NextResponse.json({ error: 'studentId is required' }, { status: 400 });
    }

    const student = await prisma.studentProfile.findUnique({
      where: { id: studentId },
      select: { id: true, userId: true, name: true },
    });

    if (!student) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 });
    }

    await prisma.$transaction(async (tx) => {
      await tx.studentProfile.update({
        where: { id: studentId },
        data: {
          isCoordinator: true,
          coordinatorRole: coordinatorRole || 'Drive Coordinator',
        },
      });

      if (Array.isArray(driveIds) && driveIds.length > 0) {
        for (const driveId of driveIds) {
          await tx.placementCoordinatorAssignment.upsert({
            where: {
              driveId_studentId: { driveId, studentId },
            },
            update: { role: coordinatorRole || 'Drive Coordinator' },
            create: {
              driveId,
              studentId,
              role: coordinatorRole || 'Drive Coordinator',
            },
          });
        }
      }
    });

    await prisma.notification.create({
      data: {
        userId: student.userId,
        title: 'Placement Coordinator Access Granted',
        message: `You have been designated as a ${coordinatorRole || 'Drive Coordinator'}. Open Coordinator Desk from your sidebar to manage assigned placement drives.`,
        type: 'SUCCESS',
      },
    });

    await logAudit({
      action: 'UPDATE',
      entityType: 'STUDENT',
      entityId: studentId,
      performedById: authResult.id,
      details: { kind: 'ASSIGN_COORDINATOR', coordinatorRole, driveIds },
    });

    await Promise.all([
      broadcastMessage({ channel: 'admin_updates', event: 'coordinators_updated', payload: { studentId } }).catch(() => {}),
      broadcastMessage({ channel: `user-${student.userId}`, event: 'notification', payload: { title: 'Placement Coordinator Access Granted' } }).catch(() => {}),
    ]);

    return NextResponse.json({ message: `${student.name} updated as Placement Coordinator.` });
  } catch (error) {
    logger.error('POST Placement Coordinator Error:', error);
    return NextResponse.json({ error: 'Failed to assign placement coordinator' }, { status: 500 });
  }
}

/**
 * DELETE /api/placements/coordinators - Remove drive assignment (?assignmentId=...) or revoke coordinator (?studentId=...)
 */
export async function DELETE(req: NextRequest) {
  const authResult = await authorizeStaffPermission(req, 'manage_coordinators');
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { searchParams } = new URL(req.url);
    const assignmentId = searchParams.get('assignmentId');
    const studentId = searchParams.get('studentId');

    if (assignmentId) {
      const deleted = await prisma.placementCoordinatorAssignment.delete({
        where: { id: assignmentId },
        include: { student: { select: { userId: true } } },
      });

      await Promise.all([
        broadcastMessage({ channel: 'admin_updates', event: 'coordinators_updated', payload: { assignmentId } }).catch(() => {}),
        broadcastMessage({ channel: `user-${deleted.student.userId}`, event: 'coordinator_updated', payload: {} }).catch(() => {}),
      ]);

      return NextResponse.json({ message: 'Drive assignment removed' });
    }

    if (studentId) {
      const student = await prisma.studentProfile.findUnique({
        where: { id: studentId },
        select: { id: true, userId: true, name: true },
      });

      if (!student) {
        return NextResponse.json({ error: 'Student not found' }, { status: 404 });
      }

      await prisma.$transaction(async (tx) => {
        await tx.placementCoordinatorAssignment.deleteMany({ where: { studentId } });
        await tx.studentProfile.update({
          where: { id: studentId },
          data: { isCoordinator: false, coordinatorRole: null },
        });
      });

      await logAudit({
        action: 'DELETE',
        entityType: 'STUDENT',
        entityId: studentId,
        performedById: authResult.id,
        details: { kind: 'REVOKE_COORDINATOR', studentId },
      });

      await Promise.all([
        broadcastMessage({ channel: 'admin_updates', event: 'coordinators_updated', payload: { studentId } }).catch(() => {}),
        broadcastMessage({ channel: `user-${student.userId}`, event: 'coordinator_updated', payload: {} }).catch(() => {}),
      ]);

      return NextResponse.json({ message: 'Coordinator access revoked' });
    }

    return NextResponse.json({ error: 'assignmentId or studentId is required' }, { status: 400 });
  } catch (error) {
    logger.error('DELETE Placement Coordinator Error:', error);
    return NextResponse.json({ error: 'Failed to remove coordinator' }, { status: 500 });
  }
}
