import { NextRequest, NextResponse } from 'next/server';
import { authorizeStaffPermission } from '@/lib/auth-middleware';
import prisma from '@/lib/db';
import { logger } from '@/lib/logger';
import { broadcastMessage } from '@/lib/realtime';

/**
 * POST /api/companies/[id]/panels - Add a reusable interview panel / evaluator for a company
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await authorizeStaffPermission(req, 'manage_companies');
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { id: companyId } = await params;
    const body = await req.json();
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const interviewer = typeof body.interviewer === 'string' ? body.interviewer.trim() : '';
    const panelType = typeof body.panelType === 'string' ? body.panelType : 'TECHNICAL';

    if (!name || !interviewer) {
      return NextResponse.json({ error: 'Panel name and interviewer name(s) are required' }, { status: 400 });
    }

    const panel = await prisma.companyPanel.create({
      data: {
        companyId,
        name,
        panelType,
        interviewer,
        email: typeof body.email === 'string' && body.email.trim() ? body.email.trim() : null,
        phone: typeof body.phone === 'string' && body.phone.trim() ? body.phone.trim() : null,
        meetingLink: typeof body.meetingLink === 'string' && body.meetingLink.trim() ? body.meetingLink.trim() : null,
      },
    });

    await broadcastMessage({ channel: 'admin_updates', event: 'companies_updated', payload: { companyId } }).catch(() => {});

    return NextResponse.json(panel, { status: 201 });
  } catch (error: any) {
    logger.error('POST Company Panel Error:', error);
    return NextResponse.json({ error: error?.message || 'Failed to add interview panel' }, { status: 500 });
  }
}

/**
 * DELETE /api/companies/[id]/panels?panelId=...
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await authorizeStaffPermission(req, 'manage_companies');
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { id: companyId } = await params;
    const panelId = new URL(req.url).searchParams.get('panelId');
    if (!panelId) {
      return NextResponse.json({ error: 'panelId is required' }, { status: 400 });
    }

    await prisma.companyPanel.delete({ where: { id: panelId } });
    await broadcastMessage({ channel: 'admin_updates', event: 'companies_updated', payload: { companyId } }).catch(() => {});

    return NextResponse.json({ message: 'Panel removed' });
  } catch (error: any) {
    logger.error('DELETE Company Panel Error:', error);
    return NextResponse.json({ error: error?.message || 'Failed to remove panel' }, { status: 500 });
  }
}
