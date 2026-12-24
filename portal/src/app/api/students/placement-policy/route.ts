import { NextRequest, NextResponse } from 'next/server';
import { authorize } from '@/lib/auth-middleware';
import prisma from '@/lib/db';
import { logger } from '@/lib/logger';
import { logAudit } from '@/services/audit.service';
import { broadcastMessage } from '@/lib/realtime';

/**
 * GET /api/students/placement-policy - Student checks their own opt-out/debarment status; Admin can query ?studentId=...
 */
export async function GET(req: NextRequest) {
  const authResult = await authorize(req, ['STUDENT', 'ADMIN']);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { searchParams } = new URL(req.url);
    const studentId = searchParams.get('studentId');

    const student = authResult.role === 'ADMIN' && studentId
      ? await prisma.studentProfile.findUnique({
          where: { id: studentId },
          select: {
            id: true,
            isOptedOut: true,
            optOutReason: true,
            optOutDeclaredAt: true,
            isDebarred: true,
            debarReason: true,
            debarredUntil: true,
            noShowCount: true,
          },
        })
      : await prisma.studentProfile.findUnique({
          where: { userId: authResult.id },
          select: {
            id: true,
            isOptedOut: true,
            optOutReason: true,
            optOutDeclaredAt: true,
            isDebarred: true,
            debarReason: true,
            debarredUntil: true,
            noShowCount: true,
          },
        });

    if (!student) {
      return NextResponse.json({ error: 'Student profile not found' }, { status: 404 });
    }

    return NextResponse.json(student);
  } catch (error) {
    logger.error('GET Placement Policy Error:', error);
    return NextResponse.json({ error: 'Failed to load placement policy status' }, { status: 500 });
  }
}

/**
 * PATCH /api/students/placement-policy
 * Student: declare opt-out (Higher Studies, Entrepreneurship, Off-Campus, Family Business).
 * Admin: toggle opt-out, debar/clear debarment, or reset no-show count for any student.
 */
export async function PATCH(req: NextRequest) {
  const authResult = await authorize(req, ['STUDENT', 'ADMIN']);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const body = await req.json();

    if (authResult.role === 'STUDENT') {
      const { isOptedOut, optOutReason } = body;
      if (isOptedOut !== true) {
        return NextResponse.json(
          { error: 'To reinstate placement eligibility after opting out, please contact the T&P Office.' },
          { status: 400 }
        );
      }

      const student = await prisma.studentProfile.update({
        where: { userId: authResult.id },
        data: {
          isOptedOut: true,
          optOutReason: typeof optOutReason === 'string' && optOutReason.trim() ? optOutReason.trim() : 'Higher Studies',
          optOutDeclaredAt: new Date(),
        },
        select: {
          id: true,
          name: true,
          isOptedOut: true,
          optOutReason: true,
          optOutDeclaredAt: true,
          isDebarred: true,
          debarReason: true,
          debarredUntil: true,
          noShowCount: true,
        },
      });

      await logAudit({
        action: 'UPDATE',
        entityType: 'STUDENT',
        entityId: student.id,
        performedById: authResult.id,
        details: { kind: 'STUDENT_OPT_OUT', reason: student.optOutReason },
      });

      await broadcastMessage({ channel: 'admin_updates', event: 'students_updated', payload: { studentId: student.id } }).catch(() => {});

      return NextResponse.json(student);
    }

    // ADMIN policy controls
    const { studentId, isOptedOut, optOutReason, isDebarred, debarReason, debarredUntil, resetNoShow } = body;
    if (!studentId) {
      return NextResponse.json({ error: 'studentId is required' }, { status: 400 });
    }

    const data: Record<string, any> = {};
    if (typeof isOptedOut === 'boolean') {
      data.isOptedOut = isOptedOut;
      data.optOutReason = isOptedOut ? (optOutReason || 'Declared by T&P Office') : null;
      data.optOutDeclaredAt = isOptedOut ? new Date() : null;
    }
    if (typeof isDebarred === 'boolean') {
      data.isDebarred = isDebarred;
      data.debarReason = isDebarred ? (debarReason || 'Violation of T&P Policy / No-Show') : null;
      data.debarredUntil = isDebarred && debarredUntil ? new Date(debarredUntil) : null;
    }
    if (resetNoShow) {
      data.noShowCount = 0;
    }

    const updated = await prisma.studentProfile.update({
      where: { id: studentId },
      data,
      select: {
        id: true,
        userId: true,
        name: true,
        isOptedOut: true,
        optOutReason: true,
        optOutDeclaredAt: true,
        isDebarred: true,
        debarReason: true,
        debarredUntil: true,
        noShowCount: true,
      },
    });

    await logAudit({
      action: 'UPDATE',
      entityType: 'STUDENT',
      entityId: studentId,
      performedById: authResult.id,
      details: { kind: 'PLACEMENT_POLICY_UPDATE', ...data },
    });

    if (typeof isDebarred === 'boolean') {
      await prisma.notification.create({
        data: {
          userId: updated.userId,
          title: isDebarred ? 'Placement Account Temporarily Debarred' : 'Placement Eligibility Reinstated',
          message: isDebarred
            ? `Your placement applications are paused. Reason: ${updated.debarReason || 'Policy violation'}`
            : 'Your placement eligibility has been reinstated by the T&P Office.',
          type: isDebarred ? 'WARNING' : 'SUCCESS',
        },
      });
    }

    await broadcastMessage({ channel: 'admin_updates', event: 'students_updated', payload: { studentId } }).catch(() => {});

    return NextResponse.json(updated);
  } catch (error: any) {
    logger.error('PATCH Placement Policy Error:', error);
    return NextResponse.json({ error: error?.message || 'Failed to update placement policy' }, { status: 500 });
  }
}
