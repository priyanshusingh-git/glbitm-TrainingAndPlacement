import { NextRequest, NextResponse } from 'next/server';
import { authorize } from '@/lib/auth-middleware';
import prisma from '@/lib/db';
import { logger } from '@/lib/logger';
import { logAudit } from '@/services/audit.service';
import { broadcastMessage } from '@/lib/realtime';

async function verifyCoordinatorDriveAccess(userId: string, driveId: string) {
  const student = await prisma.studentProfile.findUnique({
    where: { userId },
    select: {
      id: true,
      name: true,
      isCoordinator: true,
      coordinatorRole: true,
      coordinatorAssignments: {
        where: { driveId },
        select: { id: true, role: true },
      },
    },
  });

  if (!student || !student.isCoordinator) {
    return { allowed: false as const, status: 403, error: 'Coordinator access required' };
  }

  const isLead = student.coordinatorRole === 'Lead Coordinator';
  const hasAssignment = student.coordinatorAssignments.length > 0;
  if (!isLead && !hasAssignment) {
    return { allowed: false as const, status: 403, error: 'You are not assigned to this placement drive' };
  }

  return { allowed: true as const, student };
}

/**
 * GET /api/coordinator/drives/[id] - Full drive details, applicants, and panel/lab allocations for coordinator
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await authorize(req, ['STUDENT']);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { id: driveId } = await params;
    const access = await verifyCoordinatorDriveAccess(authResult.id, driveId);
    if (!access.allowed) {
      return NextResponse.json({ error: access.error }, { status: access.status });
    }

    const [drive, applications, panelLogs] = await Promise.all([
      prisma.placementDrive.findUnique({
        where: { id: driveId },
        include: { company: true },
      }),
      prisma.application.findMany({
        where: { driveId },
        include: {
          student: {
            select: {
              id: true,
              userId: true,
              name: true,
              rollNo: true,
              admissionId: true,
              branch: true,
              year: true,
              cgpa: true,
              user: { select: { email: true } },
            },
          },
        },
        orderBy: { appliedAt: 'asc' },
      }),
      prisma.auditLog.findMany({
        where: {
          entityType: 'PLACEMENT_DRIVE',
          entityId: driveId,
          details: { path: ['kind'], equals: 'PANEL_ALLOCATION' },
        },
        orderBy: { createdAt: 'desc' },
        take: 25,
      }),
    ]);

    if (!drive) {
      return NextResponse.json({ error: 'Drive not found' }, { status: 404 });
    }

    const allocationsByStage: Record<string, any> = {};
    for (const log of panelLogs) {
      const d = (log.details as Record<string, any>) || {};
      const sId = d.stageId || 'applied';
      if (!allocationsByStage[sId]) {
        allocationsByStage[sId] = {
          id: log.id,
          createdAt: log.createdAt,
          ...d,
        };
      }
    }

    return NextResponse.json({
      drive,
      applications,
      allocationsByStage,
    });
  } catch (error) {
    logger.error('GET Coordinator Drive Detail Error:', error);
    return NextResponse.json({ error: 'Failed to load drive details' }, { status: 500 });
  }
}

/**
 * PATCH /api/coordinator/drives/[id] - Update candidate stages or send drive announcements
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await authorize(req, ['STUDENT']);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { id: driveId } = await params;
    const access = await verifyCoordinatorDriveAccess(authResult.id, driveId);
    if (!access.allowed) {
      return NextResponse.json({ error: access.error }, { status: access.status });
    }

    const body = await req.json();
    const { action } = body as { action?: string };

    if (action === 'CHECK_IN') {
      const { applicationId, checkedIn } = body as { applicationId?: string; checkedIn?: boolean };
      if (!applicationId) {
        return NextResponse.json({ error: 'applicationId is required' }, { status: 400 });
      }
      const nextCheckedIn = Boolean(checkedIn);
      const updated = await prisma.application.update({
        where: { id: applicationId },
        data: {
          checkedIn: nextCheckedIn,
          checkedInAt: nextCheckedIn ? new Date() : null,
          checkedInBy: nextCheckedIn ? access.student.name : null,
          isNoShow: nextCheckedIn ? false : undefined,
        },
      });
      await Promise.all([
        broadcastMessage({ channel: 'admin_updates', event: 'application_updated', payload: { driveId } }).catch(() => {}),
        broadcastMessage({ channel: 'placements_updates', event: 'application_updated', payload: { driveId } }).catch(() => {}),
      ]);
      return NextResponse.json(updated);
    }

    if (action === 'NO_SHOW') {
      const { applicationId, isNoShow } = body as { applicationId?: string; isNoShow?: boolean };
      if (!applicationId) {
        return NextResponse.json({ error: 'applicationId is required' }, { status: 400 });
      }
      const app = await prisma.application.findUnique({ where: { id: applicationId }, select: { studentId: true, isNoShow: true } });
      if (!app) return NextResponse.json({ error: 'Application not found' }, { status: 404 });

      const nextNoShow = Boolean(isNoShow);
      await prisma.$transaction(async (tx) => {
        await tx.application.update({
          where: { id: applicationId },
          data: { isNoShow: nextNoShow, checkedIn: nextNoShow ? false : undefined },
        });
        if (nextNoShow !== app.isNoShow) {
          await tx.studentProfile.update({
            where: { id: app.studentId },
            data: { noShowCount: nextNoShow ? { increment: 1 } : { decrement: 1 } },
          });
        }
      });

      await Promise.all([
        broadcastMessage({ channel: 'admin_updates', event: 'application_updated', payload: { driveId } }).catch(() => {}),
        broadcastMessage({ channel: 'placements_updates', event: 'application_updated', payload: { driveId } }).catch(() => {}),
      ]);
      return NextResponse.json({ message: nextNoShow ? 'Marked as No-Show' : 'No-Show cleared' });
    }

    if (action === 'ANNOUNCE') {
      const title = typeof body.title === 'string' ? body.title.trim() : '';
      const message = typeof body.message === 'string' ? body.message.trim() : '';
      if (!title || !message) {
        return NextResponse.json({ error: 'Title and message are required' }, { status: 400 });
      }

      const applicants = await prisma.application.findMany({
        where: { driveId },
        select: { student: { select: { userId: true } } },
      });

      const userIds = Array.from(new Set(applicants.map((a) => a.student.userId)));
      if (userIds.length > 0) {
        await prisma.notification.createMany({
          data: userIds.map((userId) => ({
            userId,
            title,
            message,
            type: 'INFO',
          })),
        });

        await Promise.all(
          userIds.map((userId) =>
            broadcastMessage({
              channel: `user-${userId}`,
              event: 'notification',
              payload: { title, message },
            }).catch(() => {})
          )
        );
      }

      await logAudit({
        action: 'UPDATE',
        entityType: 'PLACEMENT_DRIVE',
        entityId: driveId,
        performedById: authResult.id,
        details: { kind: 'COORDINATOR_ANNOUNCEMENT', title, recipientCount: userIds.length, coordinatorName: access.student.name },
      });

      return NextResponse.json({ message: `Announcement sent to ${userIds.length} applicant(s).` });
    }

    // Default: update candidate stage(s)
    const { applicationIds, status } = body as { applicationIds?: string[]; status?: string };
    if (!Array.isArray(applicationIds) || applicationIds.length === 0 || !status) {
      return NextResponse.json({ error: 'applicationIds and status are required' }, { status: 400 });
    }

    await prisma.application.updateMany({
      where: {
        id: { in: applicationIds },
        driveId,
      },
      data: { status },
    });

    await logAudit({
      action: 'UPDATE',
      entityType: 'PLACEMENT_DRIVE',
      entityId: driveId,
      performedById: authResult.id,
      details: { kind: 'COORDINATOR_STAGE_UPDATE', applicationIds, status, coordinatorName: access.student.name },
    });

    await Promise.all([
      broadcastMessage({ channel: 'admin_updates', event: 'application_updated', payload: { driveId, status } }).catch(() => {}),
      broadcastMessage({ channel: 'placements_updates', event: 'application_updated', payload: { driveId, status } }).catch(() => {}),
    ]);

    return NextResponse.json({ message: `Updated ${applicationIds.length} candidate(s) to ${status}.` });
  } catch (error) {
    logger.error('PATCH Coordinator Drive Error:', error);
    return NextResponse.json({ error: 'Failed to update drive candidates' }, { status: 500 });
  }
}
