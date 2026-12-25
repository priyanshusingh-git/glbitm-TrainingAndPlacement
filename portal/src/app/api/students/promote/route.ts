import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { authorizeStaffAction } from '@/lib/auth-middleware';
import { logger } from '@/lib/logger';
import { logAudit } from '@/services/audit.service';
import { broadcastMessage } from '@/lib/realtime';

interface PreviewStudent {
  id: string;
  name: string;
  rollNo: string | null;
  branch: string | null;
  currentSemester: number;
  year: number | null;
  cgpa: number | null;
  totalBacklogs: number;
  trainingGroupName?: string | null;
  reason?: string;
}

interface PreviousStudentSnapshot {
  id: string;
  currentSemester: number | null;
  year: number | null;
  trainingGroupId: string | null;
  batchId: string | null;
  isProfileLocked: boolean;
  isAlumni?: boolean;
  graduatedAt?: string | null;
}

/**
 * GET /api/students/promote
 * Returns recent student promotion and rollback audit entries.
 */
export async function GET(req: NextRequest) {
  const authResult = await authorizeStaffAction(req, 'manage_students', 'update');
  if (authResult instanceof NextResponse) return authResult;

  try {
    const logs = await prisma.auditLog.findMany({
      where: {
        entityType: 'STUDENT',
        action: { in: ['PROMOTE', 'ROLLBACK'] },
      },
      include: {
        performedBy: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    const rolledBackIds = new Set(
      logs
        .filter((l) => l.action === 'ROLLBACK')
        .map((l) => (l.details as any)?.rolledBackPromotionId)
        .filter(Boolean)
    );

    const history = logs
      .filter((l) => l.action === 'PROMOTE')
      .map((l) => {
        const details = (l.details as any) || {};
        return {
          id: l.id,
          createdAt: l.createdAt,
          performedBy: l.performedBy?.name || l.performedBy?.email || 'Admin',
          branch: details.branch || 'All Branches',
          fromSemester: details.fromSemester,
          toSemester: details.toSemester,
          isGraduation: Boolean(details.isGraduation),
          promotedCount: details.promotedCount ?? 0,
          heldBackCount: details.heldBackCount ?? 0,
          maxBacklogs: details.maxBacklogs ?? null,
          isRolledBack: rolledBackIds.has(l.id),
        };
      });

    return NextResponse.json({ history });
  } catch (error) {
    logger.error('Get Promotion History Error:', error);
    return NextResponse.json({ error: 'Failed to load promotion history' }, { status: 500 });
  }
}

/**
 * POST /api/students/promote
 * Supports three modes:
 *  - "preview": Dry-run evaluation of eligible vs held-back students (including Sem 8 graduation)
 *  - "execute": Transactional promotion/graduation + training-group sync + audit snapshot
 *  - "rollback": Transactional restoration of a previous promotion/graduation batch
 */
export async function POST(req: NextRequest) {
  const authResult = await authorizeStaffAction(req, 'manage_students', 'update');
  if (authResult instanceof NextResponse) return authResult;

  try {
    const body = await req.json();
    const mode: 'preview' | 'execute' | 'rollback' = body.mode;

    if (mode === 'rollback') {
      const promotionId = body.promotionId as string | undefined;
      if (!promotionId) {
        return NextResponse.json({ error: 'promotionId is required for rollback' }, { status: 400 });
      }

      const promoLog = await prisma.auditLog.findUnique({ where: { id: promotionId } });
      if (!promoLog || promoLog.action !== 'PROMOTE') {
        return NextResponse.json({ error: 'Promotion record not found' }, { status: 404 });
      }

      const existingRollback = await prisma.auditLog.findFirst({
        where: {
          entityType: 'STUDENT',
          action: 'ROLLBACK',
          details: { path: ['rolledBackPromotionId'], equals: promotionId },
        },
      });
      if (existingRollback) {
        return NextResponse.json({ error: 'This promotion batch has already been rolled back' }, { status: 409 });
      }

      const details = (promoLog.details as any) || {};
      const previousStates: PreviousStudentSnapshot[] = details.previousStates || [];

      if (previousStates.length === 0) {
        return NextResponse.json({ error: 'No student snapshots found for rollback' }, { status: 400 });
      }

      await prisma.$transaction(
        previousStates.map((s) =>
          prisma.studentProfile.update({
            where: { id: s.id },
            data: {
              currentSemester: s.currentSemester,
              year: s.year,
              trainingGroupId: s.trainingGroupId ?? null,
              batchId: s.batchId ?? null,
              ...(typeof s.isProfileLocked === 'boolean' ? { isProfileLocked: s.isProfileLocked } : {}),
              ...(typeof s.isAlumni === 'boolean' ? { isAlumni: s.isAlumni, graduatedAt: s.graduatedAt ? new Date(s.graduatedAt) : null } : {}),
            },
          })
        )
      );

      await logAudit({
        action: 'ROLLBACK',
        entityType: 'STUDENT',
        entityId: promotionId,
        performedById: authResult.id,
        details: {
          rolledBackPromotionId: promotionId,
          restoredCount: previousStates.length,
          fromSemester: details.toSemester,
          toSemester: details.fromSemester,
        },
      });

      await Promise.allSettled([
        broadcastMessage({ channel: 'admin-activity', event: 'student-update', payload: { kind: 'promotion_rollback' } }),
        broadcastMessage({ channel: 'admin_updates', event: 'students_updated', payload: { kind: 'promotion_rollback' } }),
      ]);

      return NextResponse.json({
        message: `Rolled back ${previousStates.length} student(s) to Semester ${details.fromSemester}`,
        restoredCount: previousStates.length,
      });
    }

    const fromSemester = Number(body.fromSemester);
    const branch = (body.branch as string) || 'all';
    const maxBacklogs =
      body.maxBacklogs === null || body.maxBacklogs === undefined || body.maxBacklogs === ''
        ? null
        : Number(body.maxBacklogs);
    const syncYear = body.syncYear !== false;
    const syncTrainingGroup = body.syncTrainingGroup !== false;
    const selectedIds = Array.isArray(body.studentIds) ? (body.studentIds as string[]) : null;

    if (!Number.isInteger(fromSemester) || fromSemester < 1 || fromSemester > 8) {
      return NextResponse.json(
        { error: 'fromSemester must be an integer between 1 and 8' },
        { status: 400 }
      );
    }

    const isGraduation = fromSemester === 8;
    const toSemester = isGraduation ? 8 : fromSemester + 1;
    const toYear = isGraduation ? 4 : Math.ceil(toSemester / 2);

    const whereClause: any = {
      currentSemester: fromSemester,
      ...(isGraduation ? { isProfileLocked: false } : {}),
    };
    if (branch !== 'all') {
      whereClause.branch = branch;
    }

    const matchedStudents = await prisma.studentProfile.findMany({
      where: whereClause,
      select: {
        id: true,
        name: true,
        rollNo: true,
        branch: true,
        currentSemester: true,
        year: true,
        cgpa: true,
        trainingGroupId: true,
        batchId: true,
        isProfileLocked: true,
        isAlumni: true,
        graduatedAt: true,
        trainingGroup: {
          select: { id: true, name: true, branch: true, year: true },
        },
        semesterResults: {
          select: { backlogs: true },
        },
      },
      orderBy: [{ branch: 'asc' }, { rollNo: 'asc' }, { name: 'asc' }],
    });

    const eligibleStudents: Array<
      PreviewStudent & {
        trainingGroupId: string | null;
        batchId: string | null;
        isProfileLocked: boolean;
        isAlumni: boolean;
        graduatedAt: Date | null;
        trainingGroupBranch: string | null;
      }
    > = [];
    const heldBackStudents: PreviewStudent[] = [];

    for (const s of matchedStudents) {
      const totalBacklogs = s.semesterResults.reduce((sum, r) => sum + (r.backlogs || 0), 0);
      const base: PreviewStudent = {
        id: s.id,
        name: s.name || 'Unnamed Student',
        rollNo: s.rollNo,
        branch: s.branch,
        currentSemester: s.currentSemester ?? fromSemester,
        year: s.year,
        cgpa: s.cgpa,
        totalBacklogs,
        trainingGroupName: s.trainingGroup?.name ?? null,
      };

      const failsBacklogRule = maxBacklogs !== null && totalBacklogs > maxBacklogs;
      const excludedBySelection = selectedIds !== null && !selectedIds.includes(s.id);

      if (failsBacklogRule) {
        heldBackStudents.push({
          ...base,
          reason: `${totalBacklogs} backlog(s) exceed limit of ${maxBacklogs}`,
        });
      } else if (excludedBySelection) {
        heldBackStudents.push({
          ...base,
          reason: 'Excluded from selection',
        });
      } else {
        eligibleStudents.push({
          ...base,
          trainingGroupId: s.trainingGroupId,
          batchId: s.batchId,
          isProfileLocked: s.isProfileLocked,
          isAlumni: s.isAlumni,
          graduatedAt: s.graduatedAt,
          trainingGroupBranch: s.trainingGroup?.branch ?? s.branch,
        });
      }
    }

    if (mode === 'preview') {
      return NextResponse.json({
        fromSemester,
        toSemester,
        toYear,
        isGraduation,
        branch,
        maxBacklogs,
        syncYear,
        syncTrainingGroup,
        totalMatched: matchedStudents.length,
        eligibleCount: eligibleStudents.length,
        heldBackCount: heldBackStudents.length,
        eligibleStudents: eligibleStudents.map(({ trainingGroupId, batchId, isProfileLocked, trainingGroupBranch, ...rest }) => rest),
        heldBackStudents,
      });
    }

    if (mode === 'execute') {
      if (eligibleStudents.length === 0) {
        return NextResponse.json(
          { error: 'No eligible students to promote with the current criteria' },
          { status: 400 }
        );
      }

      const previousStates: PreviousStudentSnapshot[] = eligibleStudents.map((s) => ({
        id: s.id,
        currentSemester: s.currentSemester,
        year: s.year,
        trainingGroupId: s.trainingGroupId,
        batchId: s.batchId,
        isProfileLocked: s.isProfileLocked,
        isAlumni: s.isAlumni,
        graduatedAt: s.graduatedAt ? s.graduatedAt.toISOString() : null,
      }));

      // Preload target-year training groups if syncing across a year boundary
      const nextYearGroups =
        !isGraduation && syncTrainingGroup
          ? await prisma.trainingGroup.findMany({
              where: { year: toYear },
              select: { id: true, name: true, branch: true },
            })
          : [];

      const groupLookup = new Map<string, string>();
      for (const g of nextYearGroups) {
        groupLookup.set(`${g.branch}::${g.name}`, g.id);
      }

      await prisma.$transaction(
        eligibleStudents.map((s) => {
          if (isGraduation) {
            return prisma.studentProfile.update({
              where: { id: s.id },
              data: {
                isProfileLocked: true,
                isAlumni: true,
                graduatedAt: new Date(),
                trainingGroupId: null,
                batchId: null,
              },
            });
          }

          const yearChanged = s.year !== toYear;
          let nextTrainingGroupId = s.trainingGroupId;

          if (syncTrainingGroup && yearChanged && s.trainingGroupId) {
            const key = `${s.trainingGroupBranch ?? ''}::${s.trainingGroupName ?? ''}`;
            nextTrainingGroupId = groupLookup.get(key) ?? null;
          }

          return prisma.studentProfile.update({
            where: { id: s.id },
            data: {
              currentSemester: toSemester,
              ...(syncYear ? { year: toYear } : {}),
              ...(syncTrainingGroup && yearChanged ? { trainingGroupId: nextTrainingGroupId } : {}),
            },
          });
        })
      );

      const audit = await logAudit({
        action: 'PROMOTE',
        entityType: 'STUDENT',
        performedById: authResult.id,
        details: {
          branch: branch === 'all' ? 'All Branches' : branch,
          fromSemester,
          toSemester,
          toYear: syncYear ? toYear : null,
          isGraduation,
          maxBacklogs,
          syncYear,
          syncTrainingGroup,
          promotedCount: eligibleStudents.length,
          heldBackCount: heldBackStudents.length,
          previousStates,
        },
      });

      await Promise.allSettled([
        broadcastMessage({ channel: 'admin-activity', event: 'student-update', payload: { kind: 'promotion' } }),
        broadcastMessage({ channel: 'admin_updates', event: 'students_updated', payload: { kind: 'promotion' } }),
      ]);

      return NextResponse.json({
        promotionId: audit?.id ?? null,
        promotedCount: eligibleStudents.length,
        heldBackCount: heldBackStudents.length,
        fromSemester,
        toSemester,
        toYear,
        isGraduation,
        message: isGraduation
          ? `Graduated ${eligibleStudents.length} Semester 8 student(s) and archived active training assignments`
          : `Promoted ${eligibleStudents.length} student(s) from Semester ${fromSemester} to Semester ${toSemester}`,
      });
    }

    return NextResponse.json({ error: 'Invalid mode' }, { status: 400 });
  } catch (error: any) {
    logger.error('Promote Students Error:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to process student promotion' },
      { status: 500 }
    );
  }
}
