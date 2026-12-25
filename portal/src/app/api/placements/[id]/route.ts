import { NextRequest, NextResponse } from 'next/server';
import { authorize, authorizeStaffAction } from '@/lib/auth-middleware';
import prisma from '@/lib/db';
import { logger } from '@/lib/logger';
import { logAudit } from '@/services/audit.service';
import { broadcastMessage } from '@/lib/realtime';
import { evaluateStudentEligibility } from '@/lib/eligibility';

// GET /api/placements/[id]
export async function GET(
 req: NextRequest,
 { params }: { params: Promise<{ id: string }> }
) {
 const authResult = await authorize(req, ['ADMIN', 'STUDENT']);
 if (authResult instanceof NextResponse) return authResult;

 const { id } = await params;

 try {
 const drive = await prisma.placementDrive.findUnique({
 where: { id },
 include: {
 company: true,
 applications: {
 include: {
 student: {
 include: {
 user: { select: { name: true, email: true } }
 }
 }
 }
 },
 _count: {
 select: { applications: true }
 }
 }
 });

 if (!drive) {
 return NextResponse.json({ error: 'Placement drive not found' }, { status: 404 });
 }

 let eligibleCount = 0;
 let eligibleStudents: Array<{
   id: string;
   name: string | null;
   rollNo: string | null;
   admissionId: string | null;
   branch: string | null;
   currentSemester: number | null;
   email: string;
   hasApplied: boolean;
 }> = [];
 if (authResult.role === 'ADMIN') {
   const appliedSet = new Set(drive.applications.map((a) => a.studentId));
   const students = await prisma.studentProfile.findMany({
     where: { user: { role: 'STUDENT' } },
     select: {
       id: true,
       name: true,
       rollNo: true,
       admissionId: true,
       branch: true,
       year: true,
       currentSemester: true,
       cgpa: true,
       class10Percentage: true,
       class12Percentage: true,
       user: { select: { name: true, email: true } },
       semesterResults: { select: { sgpa: true, backlogs: true } },
     },
     orderBy: [{ branch: 'asc' }, { rollNo: 'asc' }],
   });
   const matched = students.filter((s) => evaluateStudentEligibility(s, drive).isEligible);
   eligibleCount = matched.length;
   eligibleStudents = matched.map((s) => ({
     id: s.id,
     name: s.name || s.user?.name || 'Student',
     rollNo: s.rollNo,
     admissionId: s.admissionId,
     branch: s.branch,
     currentSemester: s.currentSemester,
     email: s.user?.email || '',
     hasApplied: appliedSet.has(s.id),
   }));
 }

 return NextResponse.json({ ...drive, eligibleCount, eligibleStudents });
 } catch (error) {
 logger.error('GET Placement Drive Error:', error);
 return NextResponse.json({ error: 'Server error' }, { status: 500 });
 }
}

// PUT /api/placements/[id]
export async function PUT(
 req: NextRequest,
 { params }: { params: Promise<{ id: string }> }
) {
 const authResult = await authorizeStaffAction(req, 'manage_drives', 'update');
 if (authResult instanceof NextResponse) return authResult;

 const { id } = await params;

 try {
 const body = await req.json();
 const {
 companyId,
 role,
 ctc,
 location,
 date,
 deadline,
 jobDescription,
 ctcBreakup,
 bondDetails,
 selectionProcess,
 attachmentUrl,
 eligibilityCriteria,
 status,
 } = body;

 const updatedDrive = await prisma.placementDrive.update({
 where: { id },
 data: {
 companyId,
 role,
 ctc,
 location,
 date: date ? new Date(date) : undefined,
 deadline: deadline ? new Date(deadline) : null,
 jobDescription,
 ctcBreakup,
 bondDetails,
 selectionProcess,
 attachmentUrl,
 eligibilityCriteria,
 status,
 },
 include: {
 company: true,
 },
 });

 // Audit Log
 const ipAddress = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || undefined;
 const userAgent = req.headers.get('user-agent') || undefined;
 await logAudit({
 action: 'UPDATE',
 entityType: 'PLACEMENT_DRIVE',
 entityId: id,
 performedById: authResult.id,
 details: { updatedFields: Object.keys(body) },
 ipAddress,
 userAgent
 });

 return NextResponse.json(updatedDrive);
 } catch (error) {
 logger.error('UPDATE Placement Drive Error:', error);
 return NextResponse.json({ error: 'Failed to update placement drive' }, { status: 500 });
 }
}

// PATCH /api/placements/[id] (For status updates)
export async function PATCH(
 req: NextRequest,
 { params }: { params: Promise<{ id: string }> }
) {
 const authResult = await authorizeStaffAction(req, 'manage_drives', 'update');
 if (authResult instanceof NextResponse) return authResult;

 const { id } = await params;

 try {
 const { status } = await req.json();

 const updatedDrive = await prisma.placementDrive.update({
 where: { id },
 data: { status }
 });

 // Audit Log
 const ipAddress = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || undefined;
 const userAgent = req.headers.get('user-agent') || undefined;
 await logAudit({
 action: 'UPDATE',
 entityType: 'PLACEMENT_DRIVE',
 entityId: id,
 performedById: authResult.id,
 details: { action: 'STATUS_CHANGE', newStatus: status },
 ipAddress,
 userAgent
 });

 await Promise.allSettled([
   broadcastMessage({
     channel: 'placements_updates',
     event: 'drive_updated',
     payload: { driveId: id, status },
   }),
   broadcastMessage({
     channel: 'admin_updates',
     event: 'drive_updated',
     payload: { driveId: id, status },
   }),
 ]);

 return NextResponse.json(updatedDrive);
 } catch (error) {
 logger.error('PATCH Placement Drive Status Error:', error);
 return NextResponse.json({ error: 'Failed to update status' }, { status: 500 });
 }
}

// DELETE /api/placements/[id]
export async function DELETE(
 req: NextRequest,
 { params }: { params: Promise<{ id: string }> }
) {
 const authResult = await authorizeStaffAction(req, 'manage_drives', 'delete');
 if (authResult instanceof NextResponse) return authResult;

 const { id } = await params;

  try {
    // Delete all associated applications first
    await prisma.application.deleteMany({
      where: { driveId: id }
    });

    await prisma.placementDrive.delete({
      where: { id }
    });

    // Audit Log
    const ipAddress = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || undefined;
    const userAgent = req.headers.get('user-agent') || undefined;
    await logAudit({
      action: 'DELETE',
      entityType: 'PLACEMENT_DRIVE',
      entityId: id,
      performedById: authResult.id,
      details: { deletedDriveId: id },
      ipAddress,
      userAgent
    });

    return NextResponse.json({ message: 'Placement drive deleted successfully' });
  } catch (error) {
    logger.error('DELETE Placement Drive Error:', error);
    return NextResponse.json({ error: 'Failed to delete placement drive' }, { status: 500 });
  }
}
