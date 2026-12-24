import { NextRequest, NextResponse } from 'next/server';
import { authorize } from '@/lib/auth-middleware';
import prisma from '@/lib/db';
import { logger } from '@/lib/logger';
import { broadcastMessage } from '@/lib/realtime';

/**
 * PATCH /api/recruiter/slots/[id] - Admin approves or rejects a recruiter's PPT / drive slot request
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await authorize(req, ['ADMIN']);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { id } = await params;
    const body = await req.json();
    const { status, adminRemarks } = body;

    if (!['APPROVED', 'REJECTED', 'PENDING'].includes(status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
    }

    const updated = await prisma.recruiterSlotRequest.update({
      where: { id },
      data: {
        status,
        adminRemarks: typeof adminRemarks === 'string' && adminRemarks.trim() ? adminRemarks.trim() : null,
      },
    });

    await prisma.notification.create({
      data: {
        userId: updated.userId,
        title: `Drive Slot Request ${status === 'APPROVED' ? 'Approved' : status === 'REJECTED' ? 'Declined' : 'Updated'}`,
        message: `${updated.companyName} (${updated.roleTitle}) slot request for ${updated.proposedDate.toLocaleDateString('en-IN')} is now ${status}.${updated.adminRemarks ? ` Remarks: ${updated.adminRemarks}` : ''}`,
        type: status === 'APPROVED' ? 'SUCCESS' : 'INFO',
      },
    });

    await Promise.all([
      broadcastMessage({ channel: 'admin_updates', event: 'slot_request_updated', payload: { id, status } }).catch(() => {}),
      broadcastMessage({ channel: `user-${updated.userId}`, event: 'notification', payload: { title: `Drive Slot Request ${status}` } }).catch(() => {}),
    ]);

    return NextResponse.json(updated);
  } catch (error: any) {
    logger.error('PATCH Slot Request Error:', error);
    return NextResponse.json({ error: error?.message || 'Failed to update slot request' }, { status: 500 });
  }
}
