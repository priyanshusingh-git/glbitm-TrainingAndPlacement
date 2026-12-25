import { NextRequest, NextResponse } from 'next/server';
import { authenticate, authorizeStaffAction } from '@/lib/auth-middleware';
import prisma from '@/lib/db';
import { broadcastMessage } from '@/lib/realtime';

export async function GET(req: NextRequest) {
  const authResult = await authenticate(req);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const groups = await prisma.trainingGroup.findMany({
      include: {
        trainers: {
          include: {
            trainer: { select: { name: true, email: true, id: true } }
          }
        },
        _count: {
          select: { students: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
    return NextResponse.json(groups);
  } catch (error) {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const authResult = await authorizeStaffAction(req, 'manage_training', 'create');
  if (authResult instanceof NextResponse) return authResult;

  try {
    const body = await req.json();
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const { branch, branches, description } = body;
    const year = body.year ? parseInt(body.year.toString(), 10) : null;

    if (!name) {
      return NextResponse.json({ error: 'Group name is required' }, { status: 400 });
    }

    const targetBranches: string[] = Array.isArray(branches)
      ? branches.filter(Boolean)
      : branch
        ? [branch]
        : [];
    if (targetBranches.length === 0) {
      return NextResponse.json({ error: 'At least one branch is required' }, { status: 400 });
    }

    // Prevent duplicate groups for the same (name, branch, year)
    const existingGroups = await prisma.trainingGroup.findMany({
      where: {
        name,
        year,
        branch: { in: targetBranches }
      },
      select: { branch: true }
    });
    const existingBranchSet = new Set(existingGroups.map((g) => g.branch));
    const newBranches = targetBranches.filter((b) => !existingBranchSet.has(b));

    if (newBranches.length === 0) {
      return NextResponse.json(
        { error: 'Training group(s) already exist for the selected branch and year' },
        { status: 409 }
      );
    }

    const groupsData = newBranches.map((b: string) => ({
      name,
      branch: b,
      year,
      description
    }));

    await prisma.trainingGroup.createMany({
      data: groupsData
    });

    // Sync with Master list
    await prisma.trainingGroupMaster.upsert({
      where: { name },
      update: {},
      create: {
        name,
        order: await prisma.trainingGroupMaster.count()
      }
    });

    const createdGroups = await prisma.trainingGroup.findMany({
      where: {
        name,
        year,
        branch: { in: newBranches }
      },
      include: {
        trainers: {
          include: {
            trainer: { select: { name: true, email: true, id: true } }
          }
        },
        _count: {
          select: { students: true }
        }
      }
    });

    for (const group of createdGroups) {
      await broadcastMessage({
        channel: 'admin_updates',
        event: 'training_group_created',
        payload: { groupId: group.id }
      });
    }

    return NextResponse.json(
      createdGroups.length === 1 && branch ? createdGroups[0] : createdGroups,
      { status: 201 }
    );
  } catch (error) {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
