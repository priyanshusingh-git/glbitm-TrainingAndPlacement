import { NextRequest, NextResponse } from 'next/server';
import { authorize } from '@/lib/auth-middleware';
import prisma from '@/lib/db';
import { logger } from '@/lib/logger';
import { broadcastMessage } from '@/lib/realtime';

/**
 * GET /api/recruiter/feedback - List post-drive feedback (Admin sees all; Recruiter sees own)
 */
export async function GET(req: NextRequest) {
  const authResult = await authorize(req, ['RECRUITER', 'ADMIN']);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const items = await prisma.driveFeedback.findMany({
      where: authResult.role === 'RECRUITER' ? { userId: authResult.id } : undefined,
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json(items);
  } catch (error) {
    logger.error('GET Drive Feedback Error:', error);
    return NextResponse.json({ error: 'Failed to load recruiter feedback' }, { status: 500 });
  }
}

/**
 * POST /api/recruiter/feedback - Submit post-drive candidate quality & CDC training feedback
 */
export async function POST(req: NextRequest) {
  const authResult = await authorize(req, ['RECRUITER']);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const body = await req.json();
    const {
      driveId,
      companyName,
      technicalScore = 4,
      communicationScore = 4,
      aptitudeScore = 4,
      overallScore = 4,
      comments,
      trainingSuggestions,
    } = body;

    const company = await prisma.company.findFirst({ where: { email: authResult.email } });
    const resolvedCompany = (typeof companyName === 'string' && companyName.trim()) || company?.name || 'Corporate Partner';

    const clamp = (v: any) => Math.min(5, Math.max(1, parseInt(String(v), 10) || 4));

    const created = await prisma.driveFeedback.create({
      data: {
        driveId: driveId || null,
        userId: authResult.id,
        companyName: resolvedCompany,
        technicalScore: clamp(technicalScore),
        communicationScore: clamp(communicationScore),
        aptitudeScore: clamp(aptitudeScore),
        overallScore: clamp(overallScore),
        comments: typeof comments === 'string' && comments.trim() ? comments.trim() : null,
        trainingSuggestions: typeof trainingSuggestions === 'string' && trainingSuggestions.trim() ? trainingSuggestions.trim() : null,
      },
    });

    await broadcastMessage({ channel: 'admin_updates', event: 'feedback_submitted', payload: { id: created.id } }).catch(() => {});

    return NextResponse.json(created, { status: 201 });
  } catch (error: any) {
    logger.error('POST Drive Feedback Error:', error);
    return NextResponse.json({ error: error?.message || 'Failed to submit feedback' }, { status: 500 });
  }
}
