import { NextRequest, NextResponse } from 'next/server';
import { authorizeStaffPermission } from '@/lib/auth-middleware';
import prisma from '@/lib/db';
import { logger } from '@/lib/logger';
import { logAudit } from '@/services/audit.service';

// POST /api/placements/clean-all
export async function POST(req: NextRequest) {
  const authResult = await authorizeStaffPermission(req, 'system_settings');
  if (authResult instanceof NextResponse) return authResult;

  try {
    const deletedApps = await prisma.application.deleteMany({});
    const deletedDrives = await prisma.placementDrive.deleteMany({});

    // Audit Log
    const ipAddress = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || undefined;
    const userAgent = req.headers.get('user-agent') || undefined;
    await logAudit({
      action: 'DELETE',
      entityType: 'PLACEMENT_DRIVE',
      entityId: 'ALL',
      performedById: authResult.id,
      details: {
        action: 'CLEAN_ALL_DRIVES',
        deletedApplications: deletedApps.count,
        deletedDrives: deletedDrives.count
      },
      ipAddress,
      userAgent
    });

    return NextResponse.json({
      success: true,
      message: 'All previous placement drives and applications removed successfully.',
      deletedDrives: deletedDrives.count,
      deletedApplications: deletedApps.count
    });

  } catch (error: any) {
    logger.error('Clean All Drives Error:', error);
    return NextResponse.json({ error: error.message || 'Failed to clean drives' }, { status: 500 });
  }
}
