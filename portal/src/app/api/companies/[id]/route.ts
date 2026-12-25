import { NextRequest, NextResponse } from 'next/server';
import { authorizeStaffAction, authorizeStaffPermission } from '@/lib/auth-middleware';
import prisma from '@/lib/db';
import { logger } from '@/lib/logger';
import { broadcastMessage } from '@/lib/realtime';

/**
 * GET /api/companies/[id] - Full unified Company & Recruiter Hub payload
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await authorizeStaffPermission(req, 'manage_companies');
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { id } = await params;

    const company = await prisma.company.findUnique({
      where: { id },
      include: {
        contacts: { orderBy: [{ isPrimary: 'desc' }, { createdAt: 'desc' }] },
        panels: { orderBy: [{ panelType: 'asc' }, { name: 'asc' }] },
        placementDrives: {
          orderBy: { date: 'desc' },
          include: {
            _count: { select: { applications: true } },
            applications: {
              where: { status: { in: ['placed', 'offered', 'PLACED', 'OFFERED'] } },
              select: { id: true },
            },
          },
        },
      },
    });

    if (!company) {
      return NextResponse.json({ error: 'Company not found' }, { status: 404 });
    }

    const userIds = company.contacts.map((c) => c.userId).filter((u): u is string => Boolean(u));
    const [portalUsers, slotRequests, feedback] = await Promise.all([
      userIds.length > 0
        ? prisma.user.findMany({
            where: { id: { in: userIds } },
            select: { id: true, email: true, isSuspended: true, mustChangePassword: true },
          })
        : [],
      prisma.recruiterSlotRequest.findMany({
        where: { companyName: { equals: company.name, mode: 'insensitive' } },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.driveFeedback.findMany({
        where: { companyName: { equals: company.name, mode: 'insensitive' } },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const userMap = new Map(portalUsers.map((u) => [u.id, u]));

    return NextResponse.json({
      ...company,
      contacts: company.contacts.map((c) => ({
        ...c,
        portalAccount: c.userId ? userMap.get(c.userId) || null : null,
      })),
      slotRequests,
      feedback,
    });
  } catch (error) {
    logger.error('GET Company Hub Error:', error);
    return NextResponse.json({ error: 'Failed to load company details' }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await authorizeStaffAction(req, 'manage_companies', 'update');
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { id } = await params;
    const body = await req.json();

    const data: Record<string, any> = {};
    for (const key of ['name', 'industry', 'location', 'website', 'contactPerson', 'email', 'phone', 'status', 'tier', 'notes']) {
      if (body[key] !== undefined) {
        data[key] = typeof body[key] === 'string' && body[key].trim() ? body[key].trim() : null;
      }
    }

    const updated = await prisma.company.update({ where: { id }, data });
    await broadcastMessage({ channel: 'admin_updates', event: 'companies_updated', payload: { id } }).catch(() => {});

    return NextResponse.json(updated);
  } catch (error: any) {
    logger.error('PATCH Company Error:', error);
    return NextResponse.json({ error: error?.message || 'Failed to update company' }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await authorizeStaffAction(req, 'manage_companies', 'delete');
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { id } = await params;
    const driveCount = await prisma.placementDrive.count({ where: { companyId: id } });
    if (driveCount > 0) {
      return NextResponse.json(
        { error: `Cannot delete company with ${driveCount} linked placement drive(s). Archive/set status to Inactive instead.` },
        { status: 400 }
      );
    }

    await prisma.company.delete({ where: { id } });
    await broadcastMessage({ channel: 'admin_updates', event: 'companies_updated', payload: { id } }).catch(() => {});

    return NextResponse.json({ message: 'Company deleted' });
  } catch (error: any) {
    logger.error('DELETE Company Error:', error);
    return NextResponse.json({ error: error?.message || 'Failed to delete company' }, { status: 500 });
  }
}
