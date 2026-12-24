import { NextRequest, NextResponse } from 'next/server';
import { authorize } from '@/lib/auth-middleware';
import prisma from '@/lib/db';
import { logger } from '@/lib/logger';
import { broadcastMessage } from '@/lib/realtime';
import { evaluateStudentEligibility, parseExternalPortalConfig } from '@/lib/eligibility';
import { logAudit } from '@/services/audit.service';

export async function POST(req: NextRequest) {
  const authResult = await authorize(req, ['STUDENT']);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const body = await req.json();
    const {
      driveId,
      externalApplicationId,
      externalEmail,
      proofUrl,
      customResponses,
    } = body;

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

    if (student.isOptedOut) {
      return NextResponse.json(
        { error: 'You have formally opted out of campus placements. Contact the T&P Office to reinstate eligibility.' },
        { status: 400 }
      );
    }

    if (student.isDebarred) {
      const until = student.debarredUntil ? new Date(student.debarredUntil) : null;
      if (!until || until > new Date()) {
        return NextResponse.json(
          {
            error: student.debarReason
              ? `Placement Access Restricted: ${student.debarReason}`
              : 'You are currently debarred from applying to campus placement drives. Contact the T&P Office.',
          },
          { status: 403 }
        );
      }
    }

    if (drive.status === 'completed') {
      return NextResponse.json({ error: 'This placement drive is already completed and closed for applications.' }, { status: 400 });
    }

    if (drive.status === 'paused') {
      return NextResponse.json({ error: 'Applications for this placement drive are currently paused by the T&P Cell.' }, { status: 400 });
    }

    if (drive.status === 'closed') {
      return NextResponse.json({ error: 'This placement drive has been closed for new applications.' }, { status: 400 });
    }

    if (drive.deadline && new Date(drive.deadline) < new Date()) {
      return NextResponse.json({ error: 'The application deadline for this placement drive has passed.' }, { status: 400 });
    }

    if (!student.resumeLink || !student.resumeLink.trim()) {
      return NextResponse.json({ error: 'Please add your resume link in My Profile before applying to placement drives.' }, { status: 400 });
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
    const eligibility = evaluateStudentEligibility(student, drive);
    if (!eligibility.isEligible) {
      return NextResponse.json({
        error: `Eligibility Requirement: ${eligibility.reasons.join(' ')}`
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

    // 1.5 External Portal Validation (for companies like Capgemini, Cognizant, TCS, etc.)
    const externalPortal = parseExternalPortalConfig(drive.eligibilityCriteria);
    const trimmedExternalId =
      typeof externalApplicationId === 'string' ? externalApplicationId.trim() : '';
    const trimmedExternalEmail =
      typeof externalEmail === 'string' ? externalEmail.trim() : '';
    const trimmedProofUrl =
      typeof proofUrl === 'string' ? proofUrl.trim() : '';

    if (externalPortal.required) {
      if (!trimmedExternalId) {
        return NextResponse.json({
          error: `${externalPortal.idLabel || 'External Application ID'} is required for this company drive.`
        }, { status: 400 });
      }
      if (externalPortal.requireEmail && !trimmedExternalEmail) {
        return NextResponse.json({
          error: 'Registered company portal email is required for this drive.'
        }, { status: 400 });
      }
      if (externalPortal.requireProofUrl && !trimmedProofUrl) {
        return NextResponse.json({
          error: 'Confirmation screenshot / proof link is required for this drive.'
        }, { status: 400 });
      }
      if (externalPortal.customFields && externalPortal.customFields.length > 0) {
        for (const field of externalPortal.customFields) {
          const val = customResponses?.[field];
          if (!val || !String(val).trim()) {
            return NextResponse.json({
              error: `Please provide "${field}" required by the company.`
            }, { status: 400 });
          }
        }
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

    if (externalPortal.required) {
      await logAudit({
        action: 'CREATE',
        entityType: 'APPLICATION',
        entityId: application.id,
        performedById: authResult.id,
        details: {
          kind: 'EXTERNAL_APPLICATION',
          driveId,
          applicationId: application.id,
          idLabel: externalPortal.idLabel || 'External Application ID',
          externalApplicationId: trimmedExternalId,
          externalEmail: trimmedExternalEmail || null,
          proofUrl: trimmedProofUrl || null,
          customResponses: customResponses || {},
        },
      });
    }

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

      await Promise.allSettled([
        broadcastMessage({
          channel: 'admin-activity',
          event: 'student-update',
          payload: { studentId: student.id, action: 'DRIVE_APPLICATION', driveId },
        }),
        broadcastMessage({
          channel: 'admin_updates',
          event: 'drive_updated',
          payload: { driveId, action: 'DRIVE_APPLICATION' },
        }),
      ]);
    } catch (notifErr) {
      logger.warn('Failed to send application confirmation notification:', notifErr);
    }

    return NextResponse.json(application, { status: 201 });

  } catch (error: any) {
    logger.error("Apply Drive Error:", error);
    return NextResponse.json({ error: error.message || 'Server error' }, { status: 500 });
  }
}
