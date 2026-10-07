import { NextRequest, NextResponse } from 'next/server';
import { authorize } from '@/lib/auth-middleware';
import prisma from '@/lib/db';
import { logger } from '@/lib/logger';
import { broadcastMessage } from '@/lib/realtime';

export async function POST(req: NextRequest) {
  const authResult = await authorize(req, ['STUDENT']);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const body = await req.json();
    const { driveId } = body;

    if (!driveId) {
      return NextResponse.json({ error: 'driveId is required' }, { status: 400 });
    }

    const [student, drive] = await Promise.all([
      prisma.studentProfile.findUnique({
        where: { userId: authResult.id },
        include: {
          user: { select: { name: true, email: true } },
          semesterResults: true,
          applications: {
            include: {
              drive: { select: { role: true, ctc: true, company: { select: { name: true } } } }
            }
          }
        }
      }),
      prisma.placementDrive.findUnique({
        where: { id: driveId },
        include: { company: true }
      })
    ]);

    if (!student) return NextResponse.json({ error: 'Student profile not found' }, { status: 404 });
    if (!drive) return NextResponse.json({ error: 'Placement drive not found' }, { status: 404 });

    if (drive.status === 'completed') {
      return NextResponse.json({ error: 'This placement drive is already completed and closed for applications.' }, { status: 400 });
    }

    // Check if already applied
    const existing = await prisma.application.findUnique({
      where: {
        driveId_studentId: {
          studentId: student.id,
          driveId
        }
      }
    });
    if (existing) return NextResponse.json({ error: 'You have already applied for this placement drive.' }, { status: 400 });

    // 1. Institutional Eligibility Checks
    // Parse criteria from eligibilityCriteria (supports JSON structure or text)
    let criteria: { minCgpa?: number; allowedBranches?: string[]; maxBacklogs?: number; minClass10?: number; minClass12?: number } = {};
    if (drive.eligibilityCriteria) {
      try {
        if (drive.eligibilityCriteria.startsWith('{')) {
          criteria = JSON.parse(drive.eligibilityCriteria);
        } else {
          // Extract heuristics from text like "CGPA >= 7.5"
          const cgpaMatch = drive.eligibilityCriteria.match(/cgpa\s*[≥>=]\s*([\d.]+)/i);
          if (cgpaMatch) criteria.minCgpa = parseFloat(cgpaMatch[1]);
        }
      } catch (e) {
        // fallback
      }
    }

    // CGPA Validation
    if (criteria.minCgpa !== undefined && (student.cgpa || 0) < criteria.minCgpa) {
      return NextResponse.json({
        error: `Eligibility Requirement: Minimum CGPA of ${criteria.minCgpa} required (Your CGPA: ${student.cgpa || 'N/A'}).`
      }, { status: 400 });
    }

    // Branch Validation
    if (criteria.allowedBranches && criteria.allowedBranches.length > 0 && student.branch) {
      const isAllowed = criteria.allowedBranches.some(b => b.toLowerCase() === student.branch?.toLowerCase());
      if (!isAllowed) {
        return NextResponse.json({
          error: `Eligibility Requirement: Drive is restricted to ${criteria.allowedBranches.join(', ')} branches (Your Branch: ${student.branch}).`
        }, { status: 400 });
      }
    }

    // Backlog Validation
    const totalBacklogs = (student.semesterResults || []).reduce((acc, sem) => acc + (sem.backlogs || 0), 0);
    if (criteria.maxBacklogs !== undefined && totalBacklogs > criteria.maxBacklogs) {
      return NextResponse.json({
        error: `Eligibility Requirement: Maximum ${criteria.maxBacklogs} active backlogs allowed (Your Active Backlogs: ${totalBacklogs}).`
      }, { status: 400 });
    }

    // Dream Tier Policy Check
    const alreadyPlacedApp = student.applications.find(a => ['placed', 'offered'].includes(a.status.toLowerCase()));
    if (alreadyPlacedApp) {
      // If student is already placed, check policy (e.g. Dream tier rule)
      const placedCtcNum = parseFloat(alreadyPlacedApp.drive?.ctc || '0');
      const currentDriveCtcNum = parseFloat(drive.ctc || '0');
      if (placedCtcNum > 0 && currentDriveCtcNum > 0 && currentDriveCtcNum <= placedCtcNum) {
        return NextResponse.json({
          error: `Placement Policy: You are already placed at ${alreadyPlacedApp.drive?.company?.name} (${alreadyPlacedApp.drive?.ctc}). You can only apply to Dream Tier drives offering a higher CTC.`
        }, { status: 400 });
      }
    }

    // Create Application
    const application = await prisma.application.create({
      data: {
        driveId,
        studentId: student.id,
        status: 'applied'
      },
      include: {
        drive: { include: { company: true } }
      }
    });

    // Send Real-Time Confirmation Notification
    try {
      const notif = await prisma.notification.create({
        data: {
          userId: authResult.id,
          title: `Application Submitted: ${drive.company.name}`,
          message: `Your application for the role of ${drive.role} at ${drive.company.name} has been successfully registered.`,
          type: 'INFO'
        }
      });

      await broadcastMessage({
        channel: `user-${authResult.id}`,
        event: 'notification',
        payload: notif
      });
    } catch (notifErr) {
      logger.warn('Failed to send application confirmation notification:', notifErr);
    }

    return NextResponse.json(application, { status: 201 });

  } catch (error: any) {
    logger.error("Apply Drive Error:", error);
    return NextResponse.json({ error: error.message || 'Server error' }, { status: 500 });
  }
}
