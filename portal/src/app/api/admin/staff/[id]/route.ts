import { NextRequest, NextResponse } from 'next/server';
import { authorize, invalidateAuthUserCache } from '@/lib/auth-middleware';
import { invalidateServerStaffMetaCache } from '@/lib/server-auth';
import prisma from '@/lib/db';
import { logAudit } from '@/services/audit.service';
import { logger } from '@/lib/logger';
import { broadcastMessage } from '@/lib/realtime';
import { getStaffRoleMeta, hasStaffActionPermission, hasStaffPermission } from '@/lib/staff-permissions';

async function requireStaffManager(userId: string, action?: 'create' | 'update' | 'delete') {
  const actor = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true, staffRole: true, staffPermissions: true },
  });
  return action
    ? hasStaffActionPermission(actor, 'manage_staff', action)
    : hasStaffPermission(actor, 'manage_staff');
}

/**
 * PATCH /api/admin/staff/[id] - Update staff role, granular permissions, department, or suspension
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await authorize(req, ['ADMIN']);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const canManage = await requireStaffManager(authResult.id, 'update');
    if (!canManage) {
      return NextResponse.json({ error: 'You do not have permission to update staff accounts.' }, { status: 403 });
    }

    const { id } = await params;
    const body = await req.json();

    const target = await prisma.user.findFirst({
      where: { id, role: 'ADMIN' },
      select: { id: true, staffRole: true },
    });
    if (!target) {
      return NextResponse.json({ error: 'Staff member not found' }, { status: 404 });
    }
    if (!target.staffRole || target.staffRole === 'SUPER_ADMIN') {
      return NextResponse.json(
        { error: 'The Main Administrator account is protected and cannot be modified, restricted, or suspended.' },
        { status: 403 }
      );
    }

    const updateData: Record<string, any> = {};
    if (typeof body.name === 'string' && body.name.trim()) {
      updateData.name = body.name.trim();
    }
    if (typeof body.staffRole === 'string') {
      const roleMeta = getStaffRoleMeta(body.staffRole);
      if (roleMeta.id === 'SUPER_ADMIN') {
        return NextResponse.json(
          { error: 'Staff profiles cannot be promoted to Main Administrator through Staff Management.' },
          { status: 403 }
        );
      }
      updateData.staffRole = roleMeta.id;
    }
    if (Array.isArray(body.staffPermissions)) {
      updateData.staffPermissions = body.staffPermissions;
    }
    if (body.staffPost !== undefined) {
      updateData.staffPost = typeof body.staffPost === 'string' && body.staffPost.trim()
        ? body.staffPost.trim()
        : null;
    }
    if (body.staffDepartment !== undefined) {
      updateData.staffDepartment = typeof body.staffDepartment === 'string' && body.staffDepartment.trim()
        ? body.staffDepartment.trim()
        : null;
    }
    if (typeof body.isSuspended === 'boolean') {
      if (id === authResult.id && body.isSuspended) {
        return NextResponse.json({ error: 'You cannot suspend your own account.' }, { status: 400 });
      }
      updateData.isSuspended = body.isSuspended;
      updateData.suspendedAt = body.isSuspended ? new Date() : null;
      updateData.suspendedReason = body.isSuspended ? 'Suspended by T&P Head' : null;
    }

    const updated = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        staffRole: true,
        staffPost: true,
        staffPermissions: true,
        staffDepartment: true,
        isSuspended: true,
        createdAt: true,
      },
    });

    invalidateAuthUserCache(id);
    invalidateServerStaffMetaCache(id);

    await logAudit({
      action: 'UPDATE',
      entityType: 'USER',
      entityId: id,
      performedById: authResult.id,
      details: { kind: 'UPDATE_STAFF', updatedFields: Object.keys(updateData) },
    });

    await broadcastMessage({ channel: 'admin_updates', event: 'staff_updated', payload: { id } }).catch(() => {});

    return NextResponse.json(updated);
  } catch (error: any) {
    logger.error('PATCH Admin Staff Error:', error);
    return NextResponse.json({ error: error?.message || 'Failed to update staff account' }, { status: 500 });
  }
}

/**
 * DELETE /api/admin/staff/[id] - Delete a staff account safely
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await authorize(req, ['ADMIN']);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const canManage = await requireStaffManager(authResult.id, 'delete');
    if (!canManage) {
      return NextResponse.json({ error: 'You do not have permission to delete staff accounts.' }, { status: 403 });
    }

    const { id } = await params;
    if (id === authResult.id) {
      return NextResponse.json({ error: 'You cannot delete your own active account.' }, { status: 400 });
    }

    const target = await prisma.user.findFirst({
      where: { id, role: 'ADMIN' },
      select: { id: true, staffRole: true, name: true },
    });
    if (!target) {
      return NextResponse.json({ error: 'Staff member not found' }, { status: 404 });
    }

    if (!target.staffRole || target.staffRole === 'SUPER_ADMIN') {
      return NextResponse.json(
        { error: 'The Main Administrator account is protected and cannot be deleted from Staff Management.' },
        { status: 403 }
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.notification.deleteMany({ where: { userId: id } });
      await tx.authAuditLog.updateMany({ where: { userId: id }, data: { userId: null } });
      await tx.auditLog.deleteMany({ where: { performedById: id } });
      await tx.user.delete({ where: { id } });
    });

    invalidateAuthUserCache(id);
    invalidateServerStaffMetaCache(id);

    await logAudit({
      action: 'DELETE',
      entityType: 'USER',
      entityId: id,
      performedById: authResult.id,
      details: { kind: 'DELETE_STAFF', deletedName: target.name },
    });

    await broadcastMessage({ channel: 'admin_updates', event: 'staff_updated', payload: { id } }).catch(() => {});

    return NextResponse.json({ message: 'Staff account deleted' });
  } catch (error: any) {
    logger.error('DELETE Admin Staff Error:', error);
    return NextResponse.json({ error: error?.message || 'Failed to delete staff account' }, { status: 500 });
  }
}
