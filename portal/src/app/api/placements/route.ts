import { NextRequest, NextResponse } from 'next/server';
import { authorize, authorizeStaffAction } from '@/lib/auth-middleware';
import { logger } from '@/lib/logger';
import prisma from '@/lib/db';
import { getPlacementDrives, createPlacementDrive } from '@/services/placement.service';
import { evaluateStudentEligibility } from '@/lib/eligibility';

/**
 * GET /api/placements - Fetch all placement drives
 */
export async function GET(req: NextRequest) {
  const authResult = await authorize(req, ['ADMIN', 'STUDENT', 'RECRUITER', 'TRAINER']);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const cycle = new URL(req.url).searchParams.get('cycle') || undefined;
    if (authResult.role === 'STUDENT' && authResult.id) {
      const student = await prisma.studentProfile.findUnique({
        where: { userId: authResult.id },
        select: {
          id: true,
          cgpa: true,
          branch: true,
          year: true,
          class10Percentage: true,
          class12Percentage: true,
          attendancePercentage: true,
          isOptedOut: true,
          isDebarred: true,
          debarredUntil: true,
          semesterResults: {
            select: {
              sgpa: true,
              backlogs: true,
            },
          },
        },
      });

      if (!student) {
        return NextResponse.json([]);
      }

      const drives = await getPlacementDrives(student.id, cycle);
      const eligibleDrives = drives.filter(
        (drive) =>
          evaluateStudentEligibility(student, drive).isEligible ||
          ('applications' in drive && Array.isArray(drive.applications) && drive.applications.length > 0)
      );
      return NextResponse.json(eligibleDrives);
    }

    const drives = await getPlacementDrives(undefined, cycle);
    return NextResponse.json(drives);
  } catch (error) {
    logger.error("GET Placements Error:", error);
    return NextResponse.json({ error: 'Failed to fetch placement drives' }, { status: 500 });
  }
}

/**
 * POST /api/placements - Create a new placement drive
 */
export async function POST(req: NextRequest) {
 const authResult = await authorizeStaffAction(req, 'manage_drives', 'create');
 if (authResult instanceof NextResponse) return authResult;

 try {
 const body = await req.json();
 const { companyId, role, date } = body;

 if (!companyId || !role || !date) {
 return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
 }

 const drive = await createPlacementDrive(body);
 return NextResponse.json(drive, { status: 201 });

 } catch (error) {
 logger.error("POST Placement Drive Error:", error);
 return NextResponse.json({ error: 'Failed to create placement drive' }, { status: 500 });
 }
}
