import { NextRequest, NextResponse } from 'next/server';
import { authenticate, authorizeStaffAction, invalidateAuthUserCache } from '@/lib/auth-middleware';
import prisma from '@/lib/db';
import { logger } from '@/lib/logger';
import { logAudit } from '@/services/audit.service';
import { broadcastMessage } from '@/lib/realtime';

export async function GET(
 req: NextRequest,
 { params }: { params: Promise<{ id: string }> }
) {
 const authResult = await authenticate(req);
 if (authResult instanceof NextResponse) return authResult;

 try {
 const { id } = await params;
 if (authResult.role !== 'ADMIN') {
 return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
 }

 const trainer = await prisma.user.findUnique({
 where: { id: id, role: 'TRAINER' },
 include: {
 trainerProfile: true
 }
 });

 if (!trainer) {
 return NextResponse.json({ error: 'Trainer not found' }, { status: 404 });
 }

 return NextResponse.json(trainer);
 } catch (error: any) {
 logger.error('GET Trainer Error:', error);
 return NextResponse.json({ error: error.message || 'Server error' }, { status: 500 });
 }
}

export async function PUT(
 req: NextRequest,
 { params }: { params: Promise<{ id: string }> }
) {
 const authResult = await authorizeStaffAction(req, 'manage_trainers', 'update');
 if (authResult instanceof NextResponse) return authResult;

 try {
 const { id } = await params;
 const body = await req.json();
 const name = typeof body.name === 'string' ? body.name.trim() : undefined;
 const email = typeof body.email === 'string' && body.email.trim() ? body.email.trim().toLowerCase() : undefined;
 const {
 trainerType,
 specialization,
 department,
 mobileNo,
 experience
 } = body;

 if (!name) {
 return NextResponse.json({ error: 'Trainer name is required' }, { status: 400 });
 }

 const existing = await prisma.user.findFirst({
 where: { id, role: 'TRAINER' },
 select: { id: true }
 });
 if (!existing) {
 return NextResponse.json({ error: 'Trainer not found' }, { status: 404 });
 }

 const updatedTrainer = await prisma.user.update({
 where: { id },
 data: {
 name,
 ...(email ? { email } : {}),
 trainerProfile: {
 upsert: {
 create: { trainerType, specialization, department, mobileNo, experience },
 update: { trainerType, specialization, department, mobileNo, experience }
 }
 }
 },
 include: {
 trainerProfile: true
 }
 });

 invalidateAuthUserCache(id);
 await broadcastMessage({ channel: 'admin_updates', event: 'trainer_updated', payload: { id } }).catch(() => {});

 // Audit Log
 const ipAddress = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || undefined;
 const userAgent = req.headers.get('user-agent') || undefined;
 await logAudit({
 action: 'UPDATE',
 entityType: 'TRAINER',
 entityId: id,
 performedById: authResult.id,
 details: { updatedFields: Object.keys(body) },
 ipAddress,
 userAgent
 });

 return NextResponse.json(updatedTrainer);
 } catch (error: any) {
 logger.error('Update Trainer Error:', error);
 return NextResponse.json({ error: error.message || 'Server error' }, { status: 500 });
 }
}

export async function DELETE(
 req: NextRequest,
 { params }: { params: Promise<{ id: string }> }
) {
 const authResult = await authorizeStaffAction(req, 'manage_trainers', 'delete');
 if (authResult instanceof NextResponse) return authResult;

 try {
 const { id } = await params;
 logger.info(`DELETE Trainer Request for ID: ${id}`);

 if (!id) {
 return NextResponse.json({ error: 'Trainer ID is required' }, { status: 400 });
 }

 const existingTrainer = await prisma.user.findFirst({
 where: { id, role: 'TRAINER' },
 select: { id: true, name: true, email: true }
 });
 if (!existingTrainer) {
 return NextResponse.json({ error: 'Trainer not found' }, { status: 404 });
 }

 // Clean up all non-cascading foreign-key references inside a transaction
 await prisma.$transaction(async (tx) => {
 // 1. Remove group trainer assignments
 await tx.trainerAssignment.deleteMany({ where: { trainerId: id } });

 // 2. Clean up training sessions conducted by this trainer
 const sessions = await tx.trainingSession.findMany({
 where: { trainerId: id },
 select: { id: true }
 });
 const sessionIds = sessions.map((s) => s.id);
 if (sessionIds.length > 0) {
 await tx.attendance.deleteMany({ where: { sessionId: { in: sessionIds } } });
 await tx.sessionResource.deleteMany({ where: { sessionId: { in: sessionIds } } });
 await tx.trainingSession.deleteMany({ where: { id: { in: sessionIds } } });
 }

 // 3. Clean up training batches instructed by this trainer
 const batches = await tx.trainingBatch.findMany({
 where: { instructorId: id },
 select: { id: true }
 });
 const batchIds = batches.map((b) => b.id);
 if (batchIds.length > 0) {
 await tx.studentProfile.updateMany({
 where: { batchId: { in: batchIds } },
 data: { batchId: null }
 });
 await tx.attendance.deleteMany({ where: { batchId: { in: batchIds } } });
 await tx.trainingBatch.deleteMany({ where: { id: { in: batchIds } } });
 }

 // 4. Clean up notifications and audit records tied to this user
 await tx.notification.deleteMany({ where: { userId: id } });
 await tx.authAuditLog.updateMany({ where: { userId: id }, data: { userId: null } });
 await tx.auditLog.deleteMany({ where: { performedById: id } });

 // 5. Finally delete the trainer user (cascades to TrainerProfile)
 await tx.user.delete({ where: { id } });
 });

 invalidateAuthUserCache(id);
 await broadcastMessage({ channel: 'admin_updates', event: 'trainer_deleted', payload: { id } }).catch(() => {});

 // 2. Audit Log
 const ipAddress = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || undefined;
 const userAgent = req.headers.get('user-agent') || undefined;
 await logAudit({
 action: 'DELETE',
 entityType: 'TRAINER',
 entityId: id,
 performedById: authResult.id,
 details: { deletedTrainerId: id },
 ipAddress,
 userAgent
 });

 return NextResponse.json({ message: 'Trainer deleted successfully' });
 } catch (error: any) {
 logger.error('Delete Trainer Error:', error);
 return NextResponse.json({ error: error.message || 'Server error' }, { status: 500 });
 }
}
