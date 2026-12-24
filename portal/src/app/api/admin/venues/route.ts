import { NextRequest, NextResponse } from 'next/server';
import { authorize, authorizeStaffPermission } from '@/lib/auth-middleware';
import prisma from '@/lib/db';
import { logger } from '@/lib/logger';
import { logAudit } from '@/services/audit.service';
import { broadcastMessage } from '@/lib/realtime';

/**
 * GET /api/admin/venues - List all campus placement & training venues
 */
export async function GET(req: NextRequest) {
  const authResult = await authorize(req, ['ADMIN', 'STUDENT', 'TRAINER']);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const venues = await prisma.campusVenue.findMany({
      orderBy: [{ type: 'asc' }, { name: 'asc' }],
    });
    return NextResponse.json(venues);
  } catch (error) {
    logger.error('GET Campus Venues Error:', error);
    return NextResponse.json({ error: 'Failed to load campus venues' }, { status: 500 });
  }
}

/**
 * POST /api/admin/venues - Create a single venue or batch-generate numbered rooms/labs
 */
export async function POST(req: NextRequest) {
  const authResult = await authorizeStaffPermission(req, 'manage_drives');
  if (authResult instanceof NextResponse) return authResult;

  try {
    const body = await req.json();
    const {
      name,
      type = 'LAB',
      building,
      floor,
      capacity = 30,
      hasComputers = false,
      hasProjector = false,
      facilities = [],
      notes,
      batchCount,
      startNumber = 1,
    } = body;

    const cleanName = typeof name === 'string' ? name.trim() : '';
    if (!cleanName) {
      return NextResponse.json({ error: 'Venue name or prefix is required' }, { status: 400 });
    }

    const parsedCapacity = Math.max(1, parseInt(String(capacity), 10) || 30);
    const count = batchCount ? Math.min(25, Math.max(1, parseInt(String(batchCount), 10) || 1)) : 1;
    const start = Math.max(1, parseInt(String(startNumber), 10) || 1);

    const itemsToCreate =
      count > 1
        ? Array.from({ length: count }, (_, idx) => ({
            name: `${cleanName} ${start + idx}`,
            type,
            building: building?.trim() || null,
            floor: floor?.trim() || null,
            capacity: parsedCapacity,
            hasComputers: Boolean(hasComputers),
            hasProjector: Boolean(hasProjector),
            facilities: Array.isArray(facilities) ? facilities : [],
            notes: notes?.trim() || null,
          }))
        : [
            {
              name: cleanName,
              type,
              building: building?.trim() || null,
              floor: floor?.trim() || null,
              capacity: parsedCapacity,
              hasComputers: Boolean(hasComputers),
              hasProjector: Boolean(hasProjector),
              facilities: Array.isArray(facilities) ? facilities : [],
              notes: notes?.trim() || null,
            },
          ];

    const existing = await prisma.campusVenue.findMany({
      where: { name: { in: itemsToCreate.map((i) => i.name) } },
      select: { name: true },
    });
    const existingSet = new Set(existing.map((e) => e.name));
    const freshItems = itemsToCreate.filter((i) => !existingSet.has(i.name));

    if (freshItems.length === 0) {
      return NextResponse.json({ error: 'Venue(s) with this name already exist' }, { status: 409 });
    }

    await prisma.campusVenue.createMany({ data: freshItems });

    await logAudit({
      action: 'CREATE',
      entityType: 'CAMPUS_VENUE',
      entityId: freshItems[0].name,
      performedById: authResult.id,
      details: { kind: 'CREATE_VENUE', count: freshItems.length, type, names: freshItems.map((v) => v.name) },
    });

    await broadcastMessage({
      channel: 'admin_updates',
      event: 'venues_updated',
      payload: { count: freshItems.length },
    }).catch(() => {});

    return NextResponse.json(
      { message: `Added ${freshItems.length} venue(s) successfully.`, count: freshItems.length },
      { status: 201 }
    );
  } catch (error: any) {
    logger.error('POST Campus Venue Error:', error);
    return NextResponse.json({ error: error?.message || 'Failed to create venue' }, { status: 500 });
  }
}
