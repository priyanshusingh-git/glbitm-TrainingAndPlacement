import { NextRequest, NextResponse } from 'next/server';
import { authorize } from '@/lib/auth-middleware';
import prisma from '@/lib/db';
import { logger } from '@/lib/logger';

// GET /api/placements/applications
export async function GET(req: NextRequest) {
  const authResult = await authorize(req, ['ADMIN', 'RECRUITER']);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { searchParams } = new URL(req.url);
    const driveId = searchParams.get('driveId');
    const status = searchParams.get('status');
    const branch = searchParams.get('branch');
    const minCgpa = searchParams.get('minCgpa') ? parseFloat(searchParams.get('minCgpa')!) : undefined;
    const search = searchParams.get('search');

    // If recruiter, ensure they only access their own company's drive
    if (authResult.role === 'RECRUITER') {
      const company = await prisma.company.findFirst({
        where: { email: authResult.email }
      });
      if (!company) {
        return NextResponse.json({ error: 'Company not found' }, { status: 404 });
      }
      if (driveId) {
        const drive = await prisma.placementDrive.findUnique({
          where: { id: driveId }
        });
        if (!drive || drive.companyId !== company.id) {
          return NextResponse.json({ error: 'Unauthorized to view this drive' }, { status: 403 });
        }
      }
    }

    const whereClause: any = {
      driveId: driveId || undefined,
      status: status && status !== 'all' ? status : undefined,
    };

    if (branch && branch !== 'all') {
      whereClause.student = { ...(whereClause.student || {}), branch };
    }

    if (minCgpa !== undefined && !isNaN(minCgpa)) {
      whereClause.student = { ...(whereClause.student || {}), cgpa: { gte: minCgpa } };
    }

    if (search) {
      whereClause.OR = [
        { student: { user: { name: { contains: search, mode: 'insensitive' } } } },
        { student: { user: { email: { contains: search, mode: 'insensitive' } } } },
        { student: { rollNo: { contains: search, mode: 'insensitive' } } },
      ];
    }

    const applications = await prisma.application.findMany({
      where: whereClause,
      include: {
        student: {
          include: {
            user: { select: { name: true, email: true } },
            semesterResults: { select: { semester: true, sgpa: true, backlogs: true } },
            projects: { select: { title: true, techStack: true, liveLink: true, githubLink: true }, take: 3 },
            codingProfiles: { select: { platform: true, username: true, profileUrl: true } }
          }
        },
        drive: {
          include: { company: { select: { id: true, name: true, industry: true } } }
        }
      },
      orderBy: { appliedAt: 'desc' }
    });

    const appIds = applications.map((a) => a.id);
    const externalLogs =
      appIds.length > 0
        ? await prisma.auditLog.findMany({
            where: {
              entityType: 'APPLICATION',
              entityId: { in: appIds },
            },
            select: { entityId: true, details: true },
          })
        : [];

    const externalMap = new Map<string, any>();
    for (const log of externalLogs) {
      if (log.entityId && (log.details as any)?.kind === 'EXTERNAL_APPLICATION') {
        externalMap.set(log.entityId, log.details);
      }
    }

    const enriched = applications.map((app) => ({
      ...app,
      externalSubmission: externalMap.get(app.id) || null,
    }));

    return NextResponse.json(enriched);
  } catch (error) {
    logger.error('GET Placement Applications Error:', error);
    return NextResponse.json({ error: 'Failed to fetch applications' }, { status: 500 });
  }
}
