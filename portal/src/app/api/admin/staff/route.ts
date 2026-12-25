import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { authorize } from '@/lib/auth-middleware';
import prisma from '@/lib/db';
import { generateStrongPassword } from '@/lib/password';
import { sendStaffWelcomeEmail } from '@/services/email.service';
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
 * GET /api/admin/staff - List all T&P / CDC staff accounts and their access levels
 */
export async function GET(req: NextRequest) {
  const authResult = await authorize(req, ['ADMIN']);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const canManage = await requireStaffManager(authResult.id, 'create');
    if (!canManage) {
      return NextResponse.json({ error: 'You do not have permission to manage staff accounts.' }, { status: 403 });
    }

    const staff = await prisma.user.findMany({
      where: {
        role: 'ADMIN',
        AND: [
          { staffRole: { not: null } },
          { staffRole: { not: 'SUPER_ADMIN' } },
        ],
      },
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
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(staff);
  } catch (error) {
    logger.error('GET Admin Staff Error:', error);
    return NextResponse.json({ error: 'Failed to fetch placement staff' }, { status: 500 });
  }
}

/**
 * POST /api/admin/staff - Create a new T&P staff account with role & permissions
 */
export async function POST(req: NextRequest) {
  const authResult = await authorize(req, ['ADMIN']);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const canManage = await requireStaffManager(authResult.id, 'create');
    if (!canManage) {
      return NextResponse.json({ error: 'You do not have permission to create staff accounts.' }, { status: 403 });
    }

    const body = await req.json();
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const staffRole = typeof body.staffRole === 'string' ? body.staffRole : 'PLACEMENT_OFFICER';
    if (staffRole === 'SUPER_ADMIN') {
      return NextResponse.json(
        { error: 'Main Administrator accounts are protected and cannot be created from Staff Management.' },
        { status: 403 }
      );
    }
    const staffPost = typeof body.staffPost === 'string' && body.staffPost.trim()
      ? body.staffPost.trim()
      : null;
    const staffDepartment = typeof body.staffDepartment === 'string' && body.staffDepartment.trim()
      ? body.staffDepartment.trim()
      : null;
    const roleMeta = getStaffRoleMeta(staffRole);
    if (roleMeta.id === 'SUPER_ADMIN') {
      return NextResponse.json(
        { error: 'Main Administrator accounts are protected and cannot be created from Staff Management.' },
        { status: 403 }
      );
    }
    const staffPermissions: string[] = Array.isArray(body.staffPermissions) && body.staffPermissions.length > 0
      ? body.staffPermissions
      : roleMeta.defaultPermissions;

    if (!name || !email) {
      return NextResponse.json({ error: 'Name and email are required' }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: 'An account with this email already exists' }, { status: 400 });
    }

    const password = generateStrongPassword(12);
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const created = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role: 'ADMIN',
        mustChangePassword: true,
        staffRole: roleMeta.id,
        staffPost,
        staffPermissions,
        staffDepartment,
      },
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

    await logAudit({
      action: 'CREATE',
      entityType: 'USER',
      entityId: created.id,
      performedById: authResult.id,
      details: { kind: 'CREATE_STAFF', name, email, staffRole: roleMeta.id, staffPost, staffDepartment },
    });

    const emailSent = await sendStaffWelcomeEmail({
      email,
      name,
      password,
      roleLabel: roleMeta.label,
      staffPost,
      department: staffDepartment,
    });
    await broadcastMessage({ channel: 'admin_updates', event: 'staff_updated', payload: { id: created.id } }).catch(() => {});

    return NextResponse.json({
      ...created,
      credentials: { email, password },
      emailSent,
      warning: !emailSent ? 'Staff created, but welcome email could not be sent.' : undefined,
    }, { status: 201 });
  } catch (error: any) {
    logger.error('POST Admin Staff Error:', error);
    return NextResponse.json({ error: error?.message || 'Failed to create staff account' }, { status: 500 });
  }
}
