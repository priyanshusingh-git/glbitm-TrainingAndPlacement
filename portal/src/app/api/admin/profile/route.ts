import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { authorize } from '@/lib/auth-middleware';
import { logger } from '@/lib/logger';
import { logAudit } from '@/services/audit.service';

/**
 * GET /api/admin/profile
 * Fetches the authenticated admin's profile details and recent audit activity.
 */
export async function GET(req: NextRequest) {
  const authResult = await authorize(req, ['ADMIN']);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const [admin, recentActivity, totalActions] = await Promise.all([
      prisma.user.findUnique({
        where: { id: authResult.id },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      prisma.auditLog.findMany({
        where: { performedById: authResult.id },
        orderBy: { createdAt: 'desc' },
        take: 8,
        select: {
          id: true,
          action: true,
          entityType: true,
          createdAt: true,
        },
      }),
      prisma.auditLog.count({
        where: { performedById: authResult.id },
      }),
    ]);

    if (!admin) {
      return NextResponse.json({ error: 'Admin user not found' }, { status: 404 });
    }

    return NextResponse.json({
      profile: admin,
      recentActivity,
      totalActions,
    });
  } catch (error) {
    logger.error('Get Admin Profile Error:', error);
    return NextResponse.json({ error: 'Failed to load admin profile' }, { status: 500 });
  }
}

/**
 * PUT /api/admin/profile
 * Updates the authenticated admin's display name.
 */
export async function PUT(req: NextRequest) {
  const authResult = await authorize(req, ['ADMIN']);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const body = await req.json();
    const name = typeof body.name === 'string' ? body.name.trim() : '';

    if (name.length < 2 || name.length > 80) {
      return NextResponse.json(
        { error: 'Display name must be between 2 and 80 characters' },
        { status: 400 }
      );
    }

    const updated = await prisma.user.update({
      where: { id: authResult.id },
      data: { name },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    await logAudit({
      action: 'UPDATE',
      entityType: 'USER',
      entityId: authResult.id,
      performedById: authResult.id,
      details: { updatedFields: ['name'] },
    });

    return NextResponse.json({
      profile: updated,
      message: 'Admin profile updated successfully',
    });
  } catch (error) {
    logger.error('Update Admin Profile Error:', error);
    return NextResponse.json({ error: 'Failed to update admin profile' }, { status: 500 });
  }
}
