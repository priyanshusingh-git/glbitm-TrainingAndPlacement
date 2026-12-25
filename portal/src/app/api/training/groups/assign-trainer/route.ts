import { NextRequest, NextResponse } from 'next/server';
import { authorizeStaffPermission } from '@/lib/auth-middleware';
import prisma from '@/lib/db';
import { broadcastMessage } from '@/lib/realtime';

export async function POST(req: NextRequest) {
  const authResult = await authorizeStaffPermission(req, 'manage_training');
  if (authResult instanceof NextResponse) return authResult;

  try {
    const body = await req.json();
    const { groupId, trainerId, type } = body;

    if (!groupId || !trainerId || !type) {
      return NextResponse.json(
        { error: 'groupId, trainerId, and type are required' },
        { status: 400 }
      );
    }

    const assignment = await prisma.trainerAssignment.upsert({
      where: {
        groupId_type: {
          groupId,
          type
        }
      },
      update: { trainerId },
      create: { groupId, trainerId, type }
    });

    await broadcastMessage({
      channel: 'admin_updates',
      event: 'training_group_updated',
      payload: { groupId }
    });

    return NextResponse.json(assignment);
  } catch (error) {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const authResult = await authorizeStaffPermission(req, 'manage_training');
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { searchParams } = new URL(req.url);
    const assignmentId = searchParams.get('id');

    if (!assignmentId) {
      return NextResponse.json({ error: 'Assignment ID required' }, { status: 400 });
    }

    const deleted = await prisma.trainerAssignment.delete({
      where: { id: assignmentId }
    });

    await broadcastMessage({
      channel: 'admin_updates',
      event: 'training_group_updated',
      payload: { groupId: deleted.groupId }
    });

    return NextResponse.json({ message: 'Assignment removed' });
  } catch (error) {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
