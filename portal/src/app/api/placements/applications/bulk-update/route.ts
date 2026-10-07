import { NextRequest, NextResponse } from 'next/server';
import { authorize } from '@/lib/auth-middleware';
import prisma from '@/lib/db';
import { logger } from '@/lib/logger';
import { logAudit } from '@/services/audit.service';
import { broadcastMessage } from '@/lib/realtime';

// POST /api/placements/applications/bulk-update
export async function POST(req: NextRequest) {
  const authResult = await authorize(req, ['ADMIN', 'RECRUITER']);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const body = await req.json();
    const { applicationIds, newStatus, driveId, interviewVenue, interviewSlot, remarks } = body;

    if (!applicationIds || !Array.isArray(applicationIds) || applicationIds.length === 0 || !newStatus) {
      return NextResponse.json({ error: 'applicationIds (array) and newStatus are required' }, { status: 400 });
    }

    // Verify applications and recruiter authorization if needed
    const applications = await prisma.application.findMany({
      where: { id: { in: applicationIds } },
      include: {
        drive: { include: { company: true } },
        student: { select: { id: true, userId: true, user: { select: { name: true, email: true } } } }
      }
    });

    if (applications.length === 0) {
      return NextResponse.json({ error: 'No matching applications found' }, { status: 404 });
    }

    if (authResult.role === 'RECRUITER') {
      const company = await prisma.company.findFirst({
        where: { email: authResult.email }
      });
      const unauthorized = applications.some(app => app.drive.companyId !== company?.id);
      if (unauthorized || !company) {
        return NextResponse.json({ error: 'Unauthorized to update some of these applications' }, { status: 403 });
      }
    }

    // Update in database
    await prisma.application.updateMany({
      where: { id: { in: applicationIds } },
      data: { status: newStatus }
    });

    // Send notifications and audit logs for all updated students in background
    const companyName = applications[0]?.drive.company.name || 'Campus Placement';
    const roleName = applications[0]?.drive.role || 'Placement Drive';

    let title = `Update on ${companyName} (${roleName})`;
    let message = `Your application status for ${roleName} at ${companyName} has been updated to ${newStatus.toUpperCase()}.`;
    let type = 'INFO';

    if (['shortlisted', 'test_shortlisted'].includes(newStatus.toLowerCase())) {
      title = `🎉 Shortlisted: ${companyName}`;
      message = `Congratulations! You have been shortlisted for ${companyName} (${roleName}). Please check your drive timeline for upcoming rounds.`;
      type = 'SUCCESS';
    } else if (['interview', 'interview_round_1', 'interview_round_2', 'hr_round'].includes(newStatus.toLowerCase())) {
      title = `📅 Interview Scheduled: ${companyName}`;
      message = `You are scheduled for ${newStatus.replace(/_/g, ' ').toUpperCase()} at ${companyName}. ${interviewVenue ? `Venue: ${interviewVenue}.` : ''} ${interviewSlot ? `Slot: ${interviewSlot}.` : ''}`;
      type = 'INFO';
    } else if (['offered', 'placed'].includes(newStatus.toLowerCase())) {
      title = `🏆 Offer Received: ${companyName}!`;
      message = `Outstanding achievement! You have been offered the role of ${roleName} at ${companyName}!`;
      type = 'SUCCESS';
    } else if (newStatus.toLowerCase() === 'rejected') {
      title = `Application Update: ${companyName}`;
      message = `Thank you for your participation in the ${companyName} drive. You were not selected in this round.`;
      type = 'WARNING';
    }

    // Create notifications for all students
    const validUserIds = applications.map(a => a.student.userId).filter(Boolean) as string[];
    if (validUserIds.length > 0) {
      try {
        await prisma.notification.createMany({
          data: validUserIds.map(uId => ({
            userId: uId,
            title,
            message,
            type
          }))
        });

        // Broadcast real-time message
        await Promise.allSettled(
          validUserIds.map(uId =>
            broadcastMessage({
              channel: `user-${uId}`,
              event: 'notification',
              payload: { title, message, type, createdAt: new Date() }
            })
          )
        );
      } catch (broadcastErr) {
        logger.warn('Failed to broadcast bulk notifications:', broadcastErr);
      }
    }

    // Audit Log
    const ipAddress = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || undefined;
    const userAgent = req.headers.get('user-agent') || undefined;
    await logAudit({
      action: 'UPDATE',
      entityType: 'PLACEMENT_DRIVE',
      entityId: driveId || applications[0]?.driveId || 'BULK',
      performedById: authResult.id,
      details: {
        action: 'BULK_APPLICATION_STATUS_UPDATE',
        count: applicationIds.length,
        newStatus,
        interviewVenue,
        interviewSlot,
        remarks
      },
      ipAddress,
      userAgent
    });

    return NextResponse.json({
      success: true,
      updatedCount: applicationIds.length,
      newStatus
    });

  } catch (error: any) {
    logger.error('Bulk Update Applications Error:', error);
    return NextResponse.json({ error: error.message || 'Failed to bulk update applications' }, { status: 500 });
  }
}
