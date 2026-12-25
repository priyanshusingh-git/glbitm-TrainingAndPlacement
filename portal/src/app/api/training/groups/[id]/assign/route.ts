import { NextRequest, NextResponse } from 'next/server';
import { authorizeStaffPermission } from '@/lib/auth-middleware';
import prisma from '@/lib/db';
import { logger } from '@/lib/logger';
import { broadcastMessage } from '@/lib/realtime';

function buildStudentIdentifierWhere(rawIds: string[]) {
  const cleaned = rawIds.map((id) => String(id).trim()).filter(Boolean);
  return {
    cleaned,
    where: {
      OR: [
        { id: { in: cleaned } },
        ...cleaned.map((val) => ({ admissionId: { equals: val, mode: 'insensitive' as const } })),
        ...cleaned.map((val) => ({ rollNo: { equals: val, mode: 'insensitive' as const } })),
      ],
    },
  };
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await authorizeStaffPermission(req, 'manage_training');
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { id: groupId } = await params;
    const { studentIds } = await req.json();

    if (!studentIds || !Array.isArray(studentIds) || studentIds.length === 0) {
      return NextResponse.json({ error: 'Invalid or empty studentIds' }, { status: 400 });
    }

    const group = await prisma.trainingGroup.findUnique({
      where: { id: groupId },
      select: { id: true },
    });
    if (!group) {
      return NextResponse.json({ error: 'Training group not found' }, { status: 404 });
    }

    const { cleaned, where } = buildStudentIdentifierWhere(studentIds);
    if (cleaned.length === 0) {
      return NextResponse.json({ error: 'No valid student identifiers provided' }, { status: 400 });
    }

    const updateCount = await prisma.studentProfile.updateMany({
      where,
      data: {
        trainingGroupId: groupId,
      },
    });

    if (updateCount.count === 0) {
      return NextResponse.json(
        { error: 'No matching students found for the provided Admission ID(s) or Roll No(s)' },
        { status: 404 }
      );
    }

    await broadcastMessage({
      channel: 'admin_updates',
      event: 'training_group_updated',
      payload: { groupId },
    });

    return NextResponse.json({
      message: `Successfully assigned ${updateCount.count} student(s).`,
      count: updateCount.count,
    });
  } catch (error: any) {
    logger.error('ASSIGN Students Error:', error);
    return NextResponse.json({ error: error.message || 'Server error' }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await authorizeStaffPermission(req, 'manage_training');
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { id: groupId } = await params;
    const { studentIds } = await req.json();

    if (!studentIds || !Array.isArray(studentIds) || studentIds.length === 0) {
      return NextResponse.json({ error: 'Invalid or empty studentIds' }, { status: 400 });
    }

    const { cleaned, where } = buildStudentIdentifierWhere(studentIds);
    if (cleaned.length === 0) {
      return NextResponse.json({ error: 'No valid student identifiers provided' }, { status: 400 });
    }

    const updateCount = await prisma.studentProfile.updateMany({
      where: {
        AND: [{ trainingGroupId: groupId }, where],
      },
      data: {
        trainingGroupId: null,
      },
    });

    await broadcastMessage({
      channel: 'admin_updates',
      event: 'training_group_updated',
      payload: { groupId },
    });

    return NextResponse.json({
      message: `Successfully unassigned ${updateCount.count} student(s).`,
      count: updateCount.count,
    });
  } catch (error: any) {
    logger.error('UNASSIGN Students Error:', error);
    return NextResponse.json({ error: error.message || 'Server error' }, { status: 500 });
  }
}
