import { NextRequest, NextResponse } from 'next/server';
import { authenticate } from '@/lib/auth-middleware';
import prisma from '@/lib/db';
import { logger } from '@/lib/logger';
import { hasStaffPermission } from '@/lib/staff-permissions';

/**
 * GET /api/search?q=<query>
 * Role- and staff-permission-scoped global ERP search across students, training cohorts, drives, and companies.
 */
export async function GET(req: NextRequest) {
  const authResult = await authenticate(req);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { searchParams } = new URL(req.url);
    const q = (searchParams.get('q') || '').trim();

    if (q.length < 2) {
      return NextResponse.json({
        students: [],
        groups: [],
        drives: [],
        companies: [],
      });
    }

    const role = authResult.role;
    const isAdmin = role === 'ADMIN';
    const isTrainer = role === 'TRAINER';

    const staffActor = isAdmin
      ? await prisma.user.findUnique({
          where: { id: authResult.id },
          select: { role: true, staffRole: true, staffPermissions: true },
        })
      : null;

    const canSearchStudents = isAdmin && hasStaffPermission(staffActor, 'manage_students');
    const canSearchGroups = (isAdmin && hasStaffPermission(staffActor, 'manage_training')) || isTrainer;
    const canSearchDrives = isAdmin ? hasStaffPermission(staffActor, 'manage_drives') : true;
    const canSearchCompanies = isAdmin && hasStaffPermission(staffActor, 'manage_companies');

    const [students, groups, drives, companies] = await Promise.all([
      canSearchStudents
        ? prisma.studentProfile.findMany({
            where: {
              OR: [
                { name: { contains: q, mode: 'insensitive' } },
                { admissionId: { contains: q, mode: 'insensitive' } },
                { rollNo: { contains: q, mode: 'insensitive' } },
                { branch: { contains: q, mode: 'insensitive' } },
              ],
            },
            select: {
              id: true,
              name: true,
              admissionId: true,
              rollNo: true,
              branch: true,
              currentSemester: true,
            },
            take: 5,
            orderBy: { name: 'asc' },
          })
        : Promise.resolve([]),

      canSearchGroups
        ? prisma.trainingGroup.findMany({
            where: {
              OR: [
                { name: { contains: q, mode: 'insensitive' } },
                { branch: { contains: q, mode: 'insensitive' } },
              ],
              ...(isTrainer
                ? { trainers: { some: { trainerId: authResult.id } } }
                : {}),
            },
            select: {
              id: true,
              name: true,
              branch: true,
              year: true,
              _count: { select: { students: true } },
            },
            take: 5,
            orderBy: { name: 'asc' },
          })
        : Promise.resolve([]),

      canSearchDrives
        ? prisma.placementDrive.findMany({
            where: {
              OR: [
                { role: { contains: q, mode: 'insensitive' } },
                { company: { name: { contains: q, mode: 'insensitive' } } },
                { location: { contains: q, mode: 'insensitive' } },
              ],
            },
            select: {
              id: true,
              role: true,
              status: true,
              ctc: true,
              company: { select: { name: true } },
            },
            take: 5,
            orderBy: { date: 'desc' },
          })
        : Promise.resolve([]),

      canSearchCompanies
        ? prisma.company.findMany({
            where: {
              OR: [
                { name: { contains: q, mode: 'insensitive' } },
                { industry: { contains: q, mode: 'insensitive' } },
              ],
            },
            select: {
              id: true,
              name: true,
              industry: true,
              status: true,
            },
            take: 5,
            orderBy: { name: 'asc' },
          })
        : Promise.resolve([]),
    ]);

    return NextResponse.json({
      students,
      groups,
      drives,
      companies,
    });
  } catch (error) {
    logger.error('Global Search Error:', error);
    return NextResponse.json({ error: 'Search failed' }, { status: 500 });
  }
}
