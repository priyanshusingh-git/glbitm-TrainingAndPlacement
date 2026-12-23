import { NextRequest, NextResponse } from 'next/server';
import { authenticate } from '@/lib/auth-middleware';
import prisma from '@/lib/db';
import { logger } from '@/lib/logger';

/**
 * GET /api/search?q=<query>
 * Role-scoped global ERP search across students, training cohorts, drives, and companies.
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

    const [students, groups, drives, companies] = await Promise.all([
      isAdmin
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

      isAdmin || isTrainer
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

      prisma.placementDrive.findMany({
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
      }),

      isAdmin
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
