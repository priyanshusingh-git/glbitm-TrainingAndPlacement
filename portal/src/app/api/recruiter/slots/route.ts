import { NextRequest, NextResponse } from 'next/server';
import { authorize } from '@/lib/auth-middleware';
import prisma from '@/lib/db';
import { logger } from '@/lib/logger';
import { broadcastMessage } from '@/lib/realtime';

/**
 * GET /api/recruiter/slots - List drive / PPT slot requests (Recruiter sees own; Admin sees all)
 */
export async function GET(req: NextRequest) {
  const authResult = await authorize(req, ['RECRUITER', 'ADMIN']);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const slots = await prisma.recruiterSlotRequest.findMany({
      where: authResult.role === 'RECRUITER' ? { userId: authResult.id } : undefined,
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json(slots);
  } catch (error) {
    logger.error('GET Slot Requests Error:', error);
    return NextResponse.json({ error: 'Failed to load slot requests' }, { status: 500 });
  }
}

/**
 * POST /api/recruiter/slots - Recruiter submits a preferred campus drive / PPT date slot
 */
export async function POST(req: NextRequest) {
  const authResult = await authorize(req, ['RECRUITER']);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const body = await req.json();
    const {
      companyName,
      roleTitle,
      proposedDate,
      alternateDate,
      mode = 'ON_CAMPUS',
      pptRequired = true,
      expectedPanels = 2,
      notes,
    } = body;

    if (!roleTitle || !proposedDate) {
      return NextResponse.json({ error: 'Role title and proposed date are required' }, { status: 400 });
    }

    const company = await prisma.company.findFirst({ where: { email: authResult.email } });
    const resolvedCompany = (typeof companyName === 'string' && companyName.trim()) || company?.name || 'Corporate Partner';

    const created = await prisma.recruiterSlotRequest.create({
      data: {
        userId: authResult.id,
        companyName: resolvedCompany,
        roleTitle: String(roleTitle).trim(),
        proposedDate: new Date(proposedDate),
        alternateDate: alternateDate ? new Date(alternateDate) : null,
        mode,
        pptRequired: Boolean(pptRequired),
        expectedPanels: Math.max(1, parseInt(String(expectedPanels), 10) || 2),
        notes: typeof notes === 'string' && notes.trim() ? notes.trim() : null,
      },
    });

    await broadcastMessage({ channel: 'admin_updates', event: 'slot_request_created', payload: { id: created.id } }).catch(() => {});

    return NextResponse.json(created, { status: 201 });
  } catch (error: any) {
    logger.error('POST Slot Request Error:', error);
    return NextResponse.json({ error: error?.message || 'Failed to submit slot request' }, { status: 500 });
  }
}
