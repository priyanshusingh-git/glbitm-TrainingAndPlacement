import { NextRequest, NextResponse } from 'next/server';
import { authorizeStaffPermission } from '@/lib/auth-middleware';
import prisma from '@/lib/db';
import { logger } from '@/lib/logger';
import { evaluateStudentEligibility } from '@/lib/eligibility';
import { broadcastMessage } from '@/lib/realtime';
import { sendBroadcastEmail } from '@/services/email.service';
import { logAudit } from '@/services/audit.service';

/**
 * POST /api/placements/[id]/remind
 * Sends an in-app notification (and optional email) to eligible students who have not applied yet.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await authorizeStaffPermission(req, 'manage_drives');
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { id: driveId } = await params;
    const body = await req.json().catch(() => ({}));
    const sendEmail = Boolean(body?.sendEmail);

    const drive = await prisma.placementDrive.findUnique({
      where: { id: driveId },
      include: {
        company: { select: { name: true } },
        applications: { select: { studentId: true } },
      },
    });

    if (!drive) {
      return NextResponse.json({ error: 'Placement drive not found' }, { status: 404 });
    }

    if (['completed', 'closed', 'paused'].includes(drive.status.toLowerCase())) {
      return NextResponse.json(
        { error: `Cannot send reminders for a ${drive.status} drive.` },
        { status: 400 }
      );
    }

    const appliedStudentIds = new Set(drive.applications.map((a) => a.studentId));

    const students = await prisma.studentProfile.findMany({
      where: { user: { role: 'STUDENT' } },
      select: {
        id: true,
        userId: true,
        cgpa: true,
        branch: true,
        year: true,
        class10Percentage: true,
        class12Percentage: true,
        user: { select: { email: true } },
        semesterResults: { select: { sgpa: true, backlogs: true } },
      },
    });

    const pendingEligible = students.filter(
      (s) => !appliedStudentIds.has(s.id) && evaluateStudentEligibility(s, drive).isEligible
    );

    if (pendingEligible.length === 0) {
      return NextResponse.json({
        notifiedCount: 0,
        emailsSent: 0,
        message: 'All eligible students have already applied for this drive.',
      });
    }

    const deadlineText = drive.deadline
      ? ` Deadline: ${new Date(drive.deadline).toLocaleString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })}.`
      : '';
    const title = `Reminder: ${drive.company.name} — ${drive.role}`;
    const message = `You are eligible for ${drive.company.name} (${drive.role}, ${drive.ctc}) and haven't applied yet.${deadlineText} Apply from Campus Placement Drives.`;

    await prisma.notification.createMany({
      data: pendingEligible.map((s) => ({
        userId: s.userId,
        title,
        message,
        type: 'WARNING',
      })),
    });

    const nowIso = new Date().toISOString();
    await Promise.allSettled(
      pendingEligible.slice(0, 100).map((s) =>
        broadcastMessage({
          channel: `user-${s.userId}`,
          event: 'notification',
          payload: { title, message, type: 'WARNING', isRead: false, createdAt: nowIso },
        })
      )
    );

    let emailsSent = 0;
    if (sendEmail) {
      const BATCH_SIZE = 10;
      for (let i = 0; i < pendingEligible.length; i += BATCH_SIZE) {
        const batch = pendingEligible.slice(i, i + BATCH_SIZE);
        const results = await Promise.all(
          batch.map((s) => sendBroadcastEmail(s.user.email, title, message, 'WARNING'))
        );
        emailsSent += results.filter(Boolean).length;
      }
    }

    await logAudit({
      action: 'CREATE',
      entityType: 'PLACEMENT_DRIVE',
      entityId: driveId,
      performedById: authResult.id,
      details: {
        kind: 'DRIVE_DEADLINE_REMINDER',
        notifiedCount: pendingEligible.length,
        emailsSent,
      },
    });

    return NextResponse.json({
      notifiedCount: pendingEligible.length,
      emailsSent,
      message: sendEmail
        ? `Sent deadline reminder to ${pendingEligible.length} eligible student(s) and emailed ${emailsSent}.`
        : `Sent deadline reminder to ${pendingEligible.length} eligible student(s).`,
    });
  } catch (error: any) {
    logger.error('Send Drive Reminder Error:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to send deadline reminder' },
      { status: 500 }
    );
  }
}
