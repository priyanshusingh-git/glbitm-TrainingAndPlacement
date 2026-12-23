import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { authorize } from '@/lib/auth-middleware';
import { logger } from '@/lib/logger';
import { broadcastMessage } from '@/lib/realtime';
import { sendBroadcastEmail } from '@/services/email.service';
import { logAudit } from '@/services/audit.service';

type AudienceType =
  | 'ALL_STUDENTS'
  | 'TRAINING_GROUP'
  | 'BRANCH_SEMESTER'
  | 'DRIVE_APPLICANTS'
  | 'INDIVIDUAL';

/**
 * GET /api/messages/broadcast
 * Returns targeting metadata (cohorts, drives) and recent broadcast history.
 */
export async function GET(req: NextRequest) {
  const authResult = await authorize(req, ['ADMIN', 'TRAINER']);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const isAdmin = authResult.role === 'ADMIN';

    const [groups, drives, historyLogs] = await Promise.all([
      prisma.trainingGroup.findMany({
        where: isAdmin ? undefined : { trainers: { some: { trainerId: authResult.id } } },
        select: {
          id: true,
          name: true,
          branch: true,
          year: true,
          _count: { select: { students: true } },
        },
        orderBy: [{ year: 'desc' }, { name: 'asc' }],
      }),
      isAdmin
        ? prisma.placementDrive.findMany({
            select: {
              id: true,
              role: true,
              status: true,
              company: { select: { name: true } },
              _count: { select: { applications: true } },
            },
            orderBy: { date: 'desc' },
            take: 25,
          })
        : Promise.resolve([]),
      prisma.auditLog.findMany({
        where: {
          action: 'CREATE',
          entityType: 'USER',
          details: { path: ['kind'], equals: 'ERP_BROADCAST' },
          ...(isAdmin ? {} : { performedById: authResult.id }),
        },
        include: {
          performedBy: { select: { name: true, email: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),
    ]);

    const history = historyLogs.map((log) => {
      const d = (log.details as any) || {};
      return {
        id: log.id,
        createdAt: log.createdAt,
        sender: log.performedBy?.name || log.performedBy?.email || 'Admin',
        title: d.title || 'Broadcast',
        audienceType: d.audienceType,
        audienceLabel: d.audienceLabel || d.audienceType,
        priority: d.priority || 'INFO',
        sendEmail: Boolean(d.sendEmail),
        notifiedCount: d.notifiedCount ?? 0,
        emailsSent: d.emailsSent ?? 0,
      };
    });

    return NextResponse.json({ groups, drives, history });
  } catch (error) {
    logger.error('Get Broadcast Metadata Error:', error);
    return NextResponse.json({ error: 'Failed to load messaging data' }, { status: 500 });
  }
}

/**
 * POST /api/messages/broadcast
 * Sends an in-app notification to targeted students and optionally dispatches email for important notices.
 */
export async function POST(req: NextRequest) {
  const authResult = await authorize(req, ['ADMIN', 'TRAINER']);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const body = await req.json();
    const audienceType = body.audienceType as AudienceType;
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const priority: 'INFO' | 'WARNING' | 'SUCCESS' =
      body.priority === 'WARNING' || body.priority === 'SUCCESS' ? body.priority : 'INFO';
    const sendEmail = Boolean(body.sendEmail);

    if (!title || !message) {
      return NextResponse.json({ error: 'Title and message are required' }, { status: 400 });
    }

    const isAdmin = authResult.role === 'ADMIN';
    if (!isAdmin && audienceType !== 'TRAINING_GROUP') {
      return NextResponse.json(
        { error: 'Trainers can only broadcast to their assigned training cohorts' },
        { status: 403 }
      );
    }

    let recipients: Array<{ userId: string; email: string }> = [];
    let audienceLabel = '';

    if (audienceType === 'ALL_STUDENTS') {
      const students = await prisma.studentProfile.findMany({
        select: { userId: true, user: { select: { email: true } } },
      });
      recipients = students.map((s) => ({ userId: s.userId, email: s.user.email }));
      audienceLabel = 'All Students';
    } else if (audienceType === 'TRAINING_GROUP') {
      const groupId = body.trainingGroupId as string;
      if (!groupId) {
        return NextResponse.json({ error: 'Please select a training cohort' }, { status: 400 });
      }
      const group = await prisma.trainingGroup.findUnique({
        where: { id: groupId },
        include: {
          trainers: { select: { trainerId: true } },
          students: { select: { userId: true, user: { select: { email: true } } } },
        },
      });
      if (!group) {
        return NextResponse.json({ error: 'Training cohort not found' }, { status: 404 });
      }
      if (!isAdmin && !group.trainers.some((t) => t.trainerId === authResult.id)) {
        return NextResponse.json({ error: 'You are not assigned to this cohort' }, { status: 403 });
      }
      recipients = group.students.map((s) => ({ userId: s.userId, email: s.user.email }));
      audienceLabel = `${group.name} (${group.branch === 'ALL' ? 'All Branches' : group.branch})`;
    } else if (audienceType === 'BRANCH_SEMESTER') {
      const branch = body.branch as string | undefined;
      const semester = body.semester ? Number(body.semester) : undefined;
      const students = await prisma.studentProfile.findMany({
        where: {
          ...(branch && branch !== 'all' ? { branch } : {}),
          ...(semester ? { currentSemester: semester } : {}),
        },
        select: { userId: true, user: { select: { email: true } } },
      });
      recipients = students.map((s) => ({ userId: s.userId, email: s.user.email }));
      audienceLabel = `${branch && branch !== 'all' ? branch : 'All Branches'}${semester ? ` · Sem ${semester}` : ''}`;
    } else if (audienceType === 'DRIVE_APPLICANTS') {
      const driveId = body.driveId as string;
      if (!driveId) {
        return NextResponse.json({ error: 'Please select a placement drive' }, { status: 400 });
      }
      const drive = await prisma.placementDrive.findUnique({
        where: { id: driveId },
        include: {
          company: { select: { name: true } },
          applications: {
            select: {
              student: { select: { userId: true, user: { select: { email: true } } } },
            },
          },
        },
      });
      if (!drive) {
        return NextResponse.json({ error: 'Placement drive not found' }, { status: 404 });
      }
      recipients = drive.applications.map((a) => ({
        userId: a.student.userId,
        email: a.student.user.email,
      }));
      audienceLabel = `${drive.company.name} — ${drive.role}`;
    } else if (audienceType === 'INDIVIDUAL') {
      const rawIdentifiers = typeof body.identifiers === 'string' ? body.identifiers : '';
      const tokens = rawIdentifiers
        .split(/[\s,]+/)
        .map((t: string) => t.trim())
        .filter(Boolean);
      if (tokens.length === 0) {
        return NextResponse.json(
          { error: 'Enter at least one Admission ID, Roll No, or Email' },
          { status: 400 }
        );
      }
      const students = await prisma.studentProfile.findMany({
        where: {
          OR: [
            ...tokens.map((val: string) => ({ admissionId: { equals: val, mode: 'insensitive' as const } })),
            ...tokens.map((val: string) => ({ rollNo: { equals: val, mode: 'insensitive' as const } })),
            ...tokens.map((val: string) => ({ user: { email: { equals: val, mode: 'insensitive' as const } } })),
          ],
        },
        select: { userId: true, user: { select: { email: true } } },
      });
      recipients = students.map((s) => ({ userId: s.userId, email: s.user.email }));
      audienceLabel = `Individual (${tokens.length} IDs)`;
    } else {
      return NextResponse.json({ error: 'Invalid audienceType' }, { status: 400 });
    }

    // Deduplicate by userId
    const uniqueRecipients = Array.from(
      new Map(recipients.map((r) => [r.userId, r])).values()
    );

    if (uniqueRecipients.length === 0) {
      return NextResponse.json(
        { error: 'No students matched the selected audience' },
        { status: 404 }
      );
    }

    // 1. In-App Notification Delivery
    await prisma.notification.createMany({
      data: uniqueRecipients.map((r) => ({
        userId: r.userId,
        title,
        message,
        type: priority,
      })),
    });

    // Realtime push (best-effort)
    const nowIso = new Date().toISOString();
    await Promise.allSettled(
      uniqueRecipients.slice(0, 100).map((r) =>
        broadcastMessage({
          channel: `user-${r.userId}`,
          event: 'notification',
          payload: { title, message, type: priority, isRead: false, createdAt: nowIso },
        })
      )
    );

    // 2. Optional Email Delivery for Important Notices
    let emailsSent = 0;
    let emailsFailed = 0;
    if (sendEmail) {
      const BATCH_SIZE = 10;
      for (let i = 0; i < uniqueRecipients.length; i += BATCH_SIZE) {
        const batch = uniqueRecipients.slice(i, i + BATCH_SIZE);
        const results = await Promise.all(
          batch.map((r) => sendBroadcastEmail(r.email, title, message, priority))
        );
        for (const ok of results) {
          if (ok) emailsSent++;
          else emailsFailed++;
        }
      }
    }

    await logAudit({
      action: 'CREATE',
      entityType: 'USER',
      performedById: authResult.id,
      details: {
        kind: 'ERP_BROADCAST',
        title,
        audienceType,
        audienceLabel,
        priority,
        sendEmail,
        notifiedCount: uniqueRecipients.length,
        emailsSent,
        emailsFailed,
      },
    });

    return NextResponse.json({
      notifiedCount: uniqueRecipients.length,
      emailsSent,
      emailsFailed,
      message: sendEmail
        ? `Sent in-app notification to ${uniqueRecipients.length} student(s) and emailed ${emailsSent}.`
        : `Sent in-app notification to ${uniqueRecipients.length} student(s).`,
    });
  } catch (error: any) {
    logger.error('Broadcast Message Error:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to send broadcast message' },
      { status: 500 }
    );
  }
}
