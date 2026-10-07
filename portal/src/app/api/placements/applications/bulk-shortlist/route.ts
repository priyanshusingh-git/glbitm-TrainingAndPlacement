import { NextRequest, NextResponse } from 'next/server';
import { authorize } from '@/lib/auth-middleware';
import prisma from '@/lib/db';
import { logger } from '@/lib/logger';
import { logAudit } from '@/services/audit.service';
import { broadcastMessage } from '@/lib/realtime';

// POST /api/placements/applications/bulk-shortlist
export async function POST(req: NextRequest) {
  const authResult = await authorize(req, ['ADMIN', 'RECRUITER']);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const body = await req.json();
    const { driveId, identifiers, targetStatus, interviewVenue, interviewSlot, remarks } = body;

    if (!driveId || !identifiers || !Array.isArray(identifiers) || identifiers.length === 0 || !targetStatus) {
      return NextResponse.json({
        error: 'driveId, identifiers (array of roll numbers or emails), and targetStatus are required'
      }, { status: 400 });
    }

    const drive = await prisma.placementDrive.findUnique({
      where: { id: driveId },
      include: { company: true }
    });

    if (!drive) {
      return NextResponse.json({ error: 'Placement drive not found' }, { status: 404 });
    }

    if (authResult.role === 'RECRUITER') {
      const company = await prisma.company.findFirst({
        where: { email: authResult.email }
      });
      if (!company || company.id !== drive.companyId) {
        return NextResponse.json({ error: 'Unauthorized for this placement drive' }, { status: 403 });
      }
    }

    // Clean identifiers
    const cleanedList = identifiers
      .map((item: string) => item.trim().toLowerCase())
      .filter((item: string) => item.length > 0);

    // Find all applications for this drive
    const allApplications = await prisma.application.findMany({
      where: { driveId },
      include: {
        student: {
          include: {
            user: { select: { name: true, email: true } }
          }
        }
      }
    });

    // Match applications by roll number (case-insensitive) or email
    const matchedApplications = allApplications.filter(app => {
      const rollMatch = app.student.rollNo && cleanedList.includes(app.student.rollNo.toLowerCase());
      const emailMatch = app.student.user?.email && cleanedList.includes(app.student.user.email.toLowerCase());
      const admissionMatch = (app.student as any).admissionId && cleanedList.includes((app.student as any).admissionId.toLowerCase());
      return rollMatch || emailMatch || admissionMatch;
    });

    if (matchedApplications.length === 0) {
      return NextResponse.json({
        success: false,
        message: 'No registered applicants matched the provided roll numbers or emails.',
        matchedCount: 0,
        unmatchedCount: cleanedList.length
      }, { status: 404 });
    }

    const matchedIds = matchedApplications.map(a => a.id);

    // Update matched applications in database
    await prisma.application.updateMany({
      where: { id: { in: matchedIds } },
      data: { status: targetStatus }
    });

    // Send notifications to matched students
    const companyName = drive.company.name;
    const roleName = drive.role;

    let title = `Update on ${companyName} (${roleName})`;
    let message = `Your application status for ${roleName} at ${companyName} has been updated to ${targetStatus.toUpperCase()}.`;
    let type = 'INFO';

    if (['shortlisted', 'test_shortlisted'].includes(targetStatus.toLowerCase())) {
      title = `🎉 Shortlisted: ${companyName}`;
      message = `Congratulations! You have been shortlisted for ${companyName} (${roleName}). Please check your drive timeline for test/interview details.`;
      type = 'SUCCESS';
    } else if (['interview', 'interview_round_1', 'interview_round_2', 'hr_round'].includes(targetStatus.toLowerCase())) {
      title = `📅 Interview Scheduled: ${companyName}`;
      message = `You are scheduled for ${targetStatus.replace(/_/g, ' ').toUpperCase()} at ${companyName}. ${interviewVenue ? `Venue: ${interviewVenue}.` : ''} ${interviewSlot ? `Slot: ${interviewSlot}.` : ''}`;
      type = 'INFO';
    } else if (['offered', 'placed'].includes(targetStatus.toLowerCase())) {
      title = `🏆 Offer Received: ${companyName}!`;
      message = `Outstanding achievement! You have been offered the role of ${roleName} at ${companyName}!`;
      type = 'SUCCESS';
    }

    const validUserIds = matchedApplications.map(a => a.student.userId).filter(Boolean) as string[];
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
        logger.warn('Failed to broadcast bulk shortlist notifications:', broadcastErr);
      }
    }

    // Audit Log
    const ipAddress = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || undefined;
    const userAgent = req.headers.get('user-agent') || undefined;
    await logAudit({
      action: 'UPDATE',
      entityType: 'PLACEMENT_DRIVE',
      entityId: driveId,
      performedById: authResult.id,
      details: {
        action: 'BULK_SHORTLIST_IMPORT',
        matchedCount: matchedIds.length,
        totalProvided: cleanedList.length,
        targetStatus,
        interviewVenue,
        interviewSlot,
        remarks
      },
      ipAddress,
      userAgent
    });

    return NextResponse.json({
      success: true,
      matchedCount: matchedIds.length,
      unmatchedCount: Math.max(0, cleanedList.length - matchedIds.length),
      targetStatus,
      matchedStudents: matchedApplications.map(a => ({
        name: a.student.user?.name,
        rollNo: a.student.rollNo,
        email: a.student.user?.email
      }))
    });

  } catch (error: any) {
    logger.error('Bulk Shortlist Applications Error:', error);
    return NextResponse.json({ error: error.message || 'Failed to process bulk shortlist' }, { status: 500 });
  }
}
