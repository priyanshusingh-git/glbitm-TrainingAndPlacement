import { NextRequest, NextResponse } from 'next/server';
import { authorize } from '@/lib/auth-middleware';
import prisma from '@/lib/db';
import { logger } from '@/lib/logger';
import { logAudit } from '@/services/audit.service';
import { broadcastMessage } from '@/lib/realtime';

// PATCH /api/placements/applications/[id]
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await authorize(req, ['ADMIN', 'RECRUITER']);
  if (authResult instanceof NextResponse) return authResult;

  const { id } = await params;

  try {
    const { status, remarks, interviewVenue, interviewSlot } = await req.json();

    const existingApplication = await prisma.application.findUnique({
      where: { id },
      include: {
        drive: { include: { company: true } },
        student: { include: { user: true } }
      }
    });

    if (!existingApplication) {
      return NextResponse.json({ error: 'Application not found' }, { status: 404 });
    }

    // If recruiter, ensure drive belongs to their company
    if (authResult.role === 'RECRUITER') {
      const company = await prisma.company.findFirst({
        where: { email: authResult.email }
      });
      if (!company || company.id !== existingApplication.drive.companyId) {
        return NextResponse.json({ error: 'Unauthorized to update this application' }, { status: 403 });
      }
    }

    const updatedApplication = await prisma.application.update({
      where: { id },
      data: { status },
      include: {
        student: { select: { id: true, userId: true, user: { select: { name: true, email: true } } } },
        drive: { select: { id: true, role: true, ctc: true, company: { select: { name: true } } } }
      }
    });

    // Create In-App Notification and Real-Time Push to student
    try {
      const companyName = updatedApplication.drive.company.name;
      const roleName = updatedApplication.drive.role;
      let title = `Update on ${companyName} (${roleName})`;
      let message = `Your application status for ${roleName} at ${companyName} has been updated to ${status.toUpperCase()}.`;
      let type = 'INFO';

      if (['shortlisted', 'test_shortlisted'].includes(status.toLowerCase())) {
        title = `🎉 Shortlisted: ${companyName}`;
        message = `Congratulations! You have been shortlisted for ${companyName} (${roleName}). Please check your drive timeline for test/interview details.`;
        type = 'SUCCESS';
      } else if (['interview', 'interview_round_1', 'interview_round_2', 'hr_round'].includes(status.toLowerCase())) {
        title = `📅 Interview Scheduled: ${companyName}`;
        message = `You are scheduled for ${status.replace(/_/g, ' ').toUpperCase()} at ${companyName}. ${interviewVenue ? `Venue: ${interviewVenue}.` : ''} ${interviewSlot ? `Slot: ${interviewSlot}.` : ''}`;
        type = 'INFO';
      } else if (['offered', 'placed'].includes(status.toLowerCase())) {
        title = `🏆 Offer Received: ${companyName}!`;
        message = `Outstanding achievement! You have been offered the role of ${roleName} at ${companyName} (${updatedApplication.drive.ctc || ''}).`;
        type = 'SUCCESS';
      } else if (status.toLowerCase() === 'rejected') {
        title = `Application Update: ${companyName}`;
        message = `Thank you for your participation in the ${companyName} drive. You were not selected in this round. Keep learning and preparing for upcoming drives!`;
        type = 'WARNING';
      }

      if (updatedApplication.student.userId) {
        const notification = await prisma.notification.create({
          data: {
            userId: updatedApplication.student.userId,
            title,
            message,
            type
          }
        });

        await broadcastMessage({
          channel: `user-${updatedApplication.student.userId}`,
          event: 'notification',
          payload: notification
        });
      }
    } catch (notifErr) {
      logger.warn('Failed to dispatch real-time notification for application update:', notifErr);
    }

    // Audit Log
    const ipAddress = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || undefined;
    const userAgent = req.headers.get('user-agent') || undefined;
    await logAudit({
      action: 'UPDATE',
      entityType: 'PLACEMENT_DRIVE',
      entityId: updatedApplication.driveId,
      performedById: authResult.id,
      details: {
        action: 'APPLICATION_STATUS_UPDATE',
        applicationId: id,
        studentName: updatedApplication.student.user?.name,
        newStatus: status,
        remarks,
        interviewVenue,
        interviewSlot
      },
      ipAddress,
      userAgent
    });

    return NextResponse.json(updatedApplication);
  } catch (error) {
    logger.error('PATCH Placement Application Status Error:', error);
    return NextResponse.json({ error: 'Failed to update application status' }, { status: 500 });
  }
}
