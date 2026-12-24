import { NextRequest, NextResponse } from 'next/server';
import { authorize } from '@/lib/auth-middleware';
import prisma from '@/lib/db';
import { logger } from '@/lib/logger';
import { logAudit } from '@/services/audit.service';
import { broadcastMessage } from '@/lib/realtime';

/**
 * PATCH /api/placements/applications/[id]/offer
 * Admin/Recruiter can attach offerLetterUrl, offerType, offeredCtc, joiningDate.
 * Student can Accept or Decline their own offer (offerStatus: ACCEPTED | DECLINED).
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await authorize(req, ['ADMIN', 'RECRUITER', 'STUDENT']);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { id } = await params;
    const body = await req.json();

    const application = await prisma.application.findUnique({
      where: { id },
      include: {
        student: { select: { id: true, userId: true, name: true } },
        drive: { select: { id: true, role: true, company: { select: { name: true } } } },
      },
    });

    if (!application) {
      return NextResponse.json({ error: 'Application not found' }, { status: 404 });
    }

    if (authResult.role === 'STUDENT' && application.student.userId !== authResult.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const updateData: Record<string, any> = {};

    if (authResult.role === 'ADMIN' || authResult.role === 'RECRUITER') {
      if (body.offerLetterUrl !== undefined) {
        updateData.offerLetterUrl = typeof body.offerLetterUrl === 'string' && body.offerLetterUrl.trim()
          ? body.offerLetterUrl.trim()
          : null;
      }
      if (body.offerType !== undefined && ['FTE', 'INTERNSHIP', 'INTERNSHIP_PPO', 'PPO'].includes(body.offerType)) {
        updateData.offerType = body.offerType;
      }
      if (body.offeredCtc !== undefined) {
        updateData.offeredCtc = typeof body.offeredCtc === 'string' && body.offeredCtc.trim()
          ? body.offeredCtc.trim()
          : null;
      }
      if (body.joiningDate !== undefined) {
        updateData.joiningDate = body.joiningDate ? new Date(body.joiningDate) : null;
      }
      if (body.offerStatus && ['PENDING', 'ACCEPTED', 'DECLINED'].includes(body.offerStatus)) {
        updateData.offerStatus = body.offerStatus;
      }
      if (body.offerLetterUrl && !application.offerStatus && !body.offerStatus) {
        updateData.offerStatus = 'PENDING';
      }
    }

    if (authResult.role === 'STUDENT') {
      if (body.offerLetterUrl && typeof body.offerLetterUrl === 'string' && body.offerLetterUrl.trim()) {
        updateData.offerLetterUrl = body.offerLetterUrl.trim();
      }
      if (body.offerStatus && ['ACCEPTED', 'DECLINED'].includes(body.offerStatus)) {
        updateData.offerStatus = body.offerStatus;
        updateData.offerRespondedAt = new Date();
      }
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ error: 'No valid offer fields provided' }, { status: 400 });
    }

    const updated = await prisma.application.update({
      where: { id },
      data: updateData,
    });

    await logAudit({
      action: 'UPDATE',
      entityType: 'APPLICATION',
      entityId: id,
      performedById: authResult.id,
      details: { kind: 'OFFER_UPDATE', ...updateData },
    });

    if (authResult.role !== 'STUDENT' && updateData.offerLetterUrl) {
      await prisma.notification.create({
        data: {
          userId: application.student.userId,
          title: `Offer Letter Available — ${application.drive.company.name}`,
          message: `Your offer details for ${application.drive.role} are ready. Visit Placements → My Applications to view and accept or decline.`,
          type: 'SUCCESS',
        },
      });
      await broadcastMessage({
        channel: `user-${application.student.userId}`,
        event: 'notification',
        payload: { title: `Offer Letter Available — ${application.drive.company.name}` },
      }).catch(() => {});
    }

    await Promise.all([
      broadcastMessage({ channel: 'admin_updates', event: 'application_updated', payload: { driveId: application.drive.id } }).catch(() => {}),
      broadcastMessage({ channel: 'placements_updates', event: 'application_updated', payload: { driveId: application.drive.id } }).catch(() => {}),
    ]);

    return NextResponse.json(updated);
  } catch (error: any) {
    logger.error('PATCH Offer Error:', error);
    return NextResponse.json({ error: error?.message || 'Failed to update offer details' }, { status: 500 });
  }
}
