import { NextRequest, NextResponse } from 'next/server';
import { authorizeStaffPermission } from '@/lib/auth-middleware';
import prisma from '@/lib/db';
import { logger } from '@/lib/logger';
import { logAudit } from '@/services/audit.service';
import { broadcastMessage } from '@/lib/realtime';

/**
 * PATCH /api/admin/venues/[id] - Update a campus venue
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await authorizeStaffPermission(req, 'manage_drives');
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { id } = await params;
    const body = await req.json();

    const data: Record<string, any> = {};
    if (typeof body.name === 'string' && body.name.trim()) data.name = body.name.trim();
    if (typeof body.type === 'string') data.type = body.type;
    if (body.building !== undefined) data.building = typeof body.building === 'string' && body.building.trim() ? body.building.trim() : null;
    if (body.floor !== undefined) data.floor = typeof body.floor === 'string' && body.floor.trim() ? body.floor.trim() : null;
    if (body.capacity !== undefined) data.capacity = Math.max(1, parseInt(String(body.capacity), 10) || 30);
    if (typeof body.hasComputers === 'boolean') data.hasComputers = body.hasComputers;
    if (typeof body.hasProjector === 'boolean') data.hasProjector = body.hasProjector;
    if (Array.isArray(body.facilities)) data.facilities = body.facilities;
    if (typeof body.isActive === 'boolean') data.isActive = body.isActive;
    if (body.notes !== undefined) data.notes = typeof body.notes === 'string' && body.notes.trim() ? body.notes.trim() : null;

    const updated = await prisma.campusVenue.update({
      where: { id },
      data,
    });

    await logAudit({
      action: 'UPDATE',
      entityType: 'CAMPUS_VENUE',
      entityId: id,
      performedById: authResult.id,
      details: { kind: 'UPDATE_VENUE', updatedFields: Object.keys(data) },
    });

    await broadcastMessage({
      channel: 'admin_updates',
      event: 'venues_updated',
      payload: { id },
    }).catch(() => {});

    return NextResponse.json(updated);
  } catch (error: any) {
    logger.error('PATCH Campus Venue Error:', error);
    return NextResponse.json({ error: error?.message || 'Failed to update venue' }, { status: 500 });
  }
}

/**
 * DELETE /api/admin/venues/[id] - Delete a campus venue
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await authorizeStaffPermission(req, 'manage_drives');
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { id } = await params;
    const deleted = await prisma.campusVenue.delete({ where: { id } });

    await logAudit({
      action: 'DELETE',
      entityType: 'CAMPUS_VENUE',
      entityId: id,
      performedById: authResult.id,
      details: { kind: 'DELETE_VENUE', name: deleted.name },
    });

    await broadcastMessage({
      channel: 'admin_updates',
      event: 'venues_updated',
      payload: { id },
    }).catch(() => {});

    return NextResponse.json({ message: 'Venue deleted' });
  } catch (error: any) {
    logger.error('DELETE Campus Venue Error:', error);
    return NextResponse.json({ error: error?.message || 'Failed to delete venue' }, { status: 500 });
  }
}
