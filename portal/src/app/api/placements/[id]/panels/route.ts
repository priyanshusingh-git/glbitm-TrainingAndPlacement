import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { authorizeStaffPermission } from '@/lib/auth-middleware';
import { logger } from '@/lib/logger';
import { broadcastMessage } from '@/lib/realtime';
import { logAudit } from '@/services/audit.service';

export interface PanelAssignmentItem {
  applicationId: string;
  studentId: string;
  userId: string;
  name: string;
  rollNo: string | null;
  branch: string | null;
  panelNumber: number;
  panelName: string;
  seatNumber?: number | null;
  venue: string | null;
  slotTime: string | null;
}

/**
 * GET /api/placements/[id]/panels
 * Returns the latest panel allocation for this placement drive.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await authorizeStaffPermission(req, 'manage_drives');
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { id: driveId } = await params;
    const logs = await prisma.auditLog.findMany({
      where: {
        entityType: 'PLACEMENT_DRIVE',
        entityId: driveId,
        details: { path: ['kind'], equals: 'PANEL_ALLOCATION' },
      },
      orderBy: { createdAt: 'desc' },
      take: 25,
    });

    if (logs.length === 0) {
      return NextResponse.json({ allocation: null, allocationsByStage: {} });
    }

    const allocationsByStage: Record<string, any> = {};
    for (const log of logs) {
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

    const latest = logs[0];
    return NextResponse.json({
      allocation: {
        id: latest.id,
        createdAt: latest.createdAt,
        ...(latest.details as Record<string, any>),
      },
      allocationsByStage,
    });
  } catch (error) {
    logger.error('Get Panel Allocation Error:', error);
    return NextResponse.json({ error: 'Failed to load panel allocation' }, { status: 500 });
  }
}

/**
 * POST /api/placements/[id]/panels
 * Automatically distributes candidates in a round across N panels evenly.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await authorizeStaffPermission(req, 'manage_drives');
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { id: driveId } = await params;
    const body = await req.json();
    const allocationMode: 'panels' | 'labs' = body.mode === 'labs' ? 'labs' : 'panels';
    const stageId = typeof body.stageId === 'string' ? body.stageId : 'applied';
    const stageLabel = typeof body.stageLabel === 'string' ? body.stageLabel : stageId;
    const panelCount = Math.min(50, Math.max(1, Number(body.panelCount) || 10));
    const panelPrefix = typeof body.panelPrefix === 'string' && body.panelPrefix.trim()
      ? body.panelPrefix.trim()
      : 'Panel';
    const venuesRaw = typeof body.venues === 'string' ? body.venues : '';
    const venueList = venuesRaw
      .split(/[\n,;]+/)
      .map((v: string) => v.trim())
      .filter(Boolean);
    const labsRaw = typeof body.labs === 'string' ? body.labs : '';
    const slotTime = typeof body.slotTime === 'string' && body.slotTime.trim() ? body.slotTime.trim() : null;
    const notifyStudents = Boolean(body.notifyStudents);

    const drive = await prisma.placementDrive.findUnique({
      where: { id: driveId },
      include: { company: { select: { name: true } } },
    });
    if (!drive) {
      return NextResponse.json({ error: 'Placement drive not found' }, { status: 404 });
    }

    const applications = await prisma.application.findMany({
      where: {
        driveId,
        ...(stageId === 'all' ? {} : { status: stageId }),
      },
      include: {
        student: {
          select: {
            id: true,
            userId: true,
            name: true,
            rollNo: true,
            branch: true,
            user: { select: { name: true } },
          },
        },
      },
      orderBy: [
        { student: { branch: 'asc' } },
        { student: { rollNo: 'asc' } },
        { appliedAt: 'asc' },
      ],
    });

    if (applications.length === 0) {
      return NextResponse.json(
        { error: `No candidates found in "${stageLabel}" to assign to panels.` },
        { status: 404 }
      );
    }

    let assignments: PanelAssignmentItem[] = [];
    let effectiveCount = panelCount;

    if (allocationMode === 'labs') {
      // Parse "Lab 1: 40, Lab 2: 35" or "Lab 1 (40)"
      const parsedLabs = labsRaw
        .split(/[\n,;]+/)
        .map((entry: string) => entry.trim())
        .filter(Boolean)
        .map((entry: string, idx: number) => {
          const match = entry.match(/^(.+?)\s*(?::|\(|-)\s*(\d+)\s*\)?$/);
          if (match) {
            return { name: match[1].trim(), capacity: Math.max(1, parseInt(match[2], 10)) };
          }
          return { name: entry || `Lab ${idx + 1}`, capacity: 40 };
        });

      if (parsedLabs.length === 0) {
        return NextResponse.json(
          { error: 'Please enter at least one lab with capacity (e.g. Lab 1: 40, Lab 2: 40).' },
          { status: 400 }
        );
      }

      effectiveCount = parsedLabs.length;
      let labIdx = 0;
      let seatInLab = 0;

      assignments = applications.map((app) => {
        while (labIdx < parsedLabs.length - 1 && seatInLab >= parsedLabs[labIdx].capacity) {
          labIdx++;
          seatInLab = 0;
        }
        seatInLab++;
        const currentLab = parsedLabs[labIdx];
        return {
          applicationId: app.id,
          studentId: app.student.id,
          userId: app.student.userId,
          name: app.student.name || app.student.user?.name || 'Student',
          rollNo: app.student.rollNo,
          branch: app.student.branch,
          panelNumber: labIdx + 1,
          panelName: currentLab.name,
          seatNumber: seatInLab,
          venue: currentLab.name,
          slotTime,
        };
      });
    } else {
      // Even round-robin distribution across 1..panelCount
      assignments = applications.map((app, idx) => {
        const panelNumber = (idx % panelCount) + 1;
        const panelName = `${panelPrefix} ${panelNumber}`;
        const venue = venueList[panelNumber - 1] || (venueList.length === 1 ? venueList[0] : null);
        return {
          applicationId: app.id,
          studentId: app.student.id,
          userId: app.student.userId,
          name: app.student.name || app.student.user?.name || 'Student',
          rollNo: app.student.rollNo,
          branch: app.student.branch,
          panelNumber,
          panelName,
          seatNumber: null,
          venue,
          slotTime,
        };
      });
    }

    const audit = await logAudit({
      action: 'CREATE',
      entityType: 'PLACEMENT_DRIVE',
      entityId: driveId,
      performedById: authResult.id,
      details: {
        kind: 'PANEL_ALLOCATION',
        mode: allocationMode,
        stageId,
        stageLabel,
        panelCount: effectiveCount,
        panelPrefix,
        slotTime,
        totalAssigned: assignments.length,
        assignments,
      },
    });

    if (notifyStudents) {
      const title =
        allocationMode === 'labs'
          ? `Test Lab Assigned: ${drive.company.name} (${stageLabel})`
          : `Panel Assigned: ${drive.company.name} (${stageLabel})`;
      await prisma.notification.createMany({
        data: assignments.map((a) => ({
          userId: a.userId,
          title,
          message:
            allocationMode === 'labs'
              ? `You are assigned to ${a.panelName}, Seat #${a.seatNumber}${a.slotTime ? ` (${a.slotTime})` : ''} for ${drive.company.name} — ${drive.role}.`
              : `You have been assigned to ${a.panelName}${a.venue ? ` at ${a.venue}` : ''}${a.slotTime ? ` (${a.slotTime})` : ''} for ${drive.company.name} — ${drive.role}.`,
          type: 'INFO',
        })),
      });

      const nowIso = new Date().toISOString();
      await Promise.allSettled(
        assignments.slice(0, 100).map((a) =>
          broadcastMessage({
            channel: `user-${a.userId}`,
            event: 'notification',
            payload: {
              title,
              message:
                allocationMode === 'labs'
                  ? `Assigned to ${a.panelName} (Seat #${a.seatNumber})`
                  : `Assigned to ${a.panelName}${a.venue ? ` (${a.venue})` : ''}`,
              type: 'INFO',
              isRead: false,
              createdAt: nowIso,
            },
          })
        )
      );
    }

    await broadcastMessage({
      channel: 'admin_updates',
      event: 'drive_updated',
      payload: { driveId, action: 'PANEL_ALLOCATION' },
    });

    return NextResponse.json({
      allocation: {
        id: audit?.id ?? null,
        createdAt: new Date().toISOString(),
        mode: allocationMode,
        stageId,
        stageLabel,
        panelCount: effectiveCount,
        totalAssigned: assignments.length,
        assignments,
      },
      message:
        allocationMode === 'labs'
          ? `Assigned ${assignments.length} student(s) across ${effectiveCount} test lab(s) with seat numbers.`
          : `Assigned ${assignments.length} student(s) evenly across ${effectiveCount} panel(s).`,
    });
  } catch (error: any) {
    logger.error('Auto-Assign Panels Error:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to assign panels' },
      { status: 500 }
    );
  }
}
