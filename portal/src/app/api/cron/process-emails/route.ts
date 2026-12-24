import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { logger } from '@/lib/logger';
import { processEmailQueueItem } from '@/services/qstash.service';

export const maxDuration = 300;

const MAX_EMAILS_PER_RUN = 50;
const MAX_RETRIES = 3;

/**
 * GET /api/cron/process-emails
 * Resumes PENDING or retryable FAILED EmailQueue entries (e.g., after temporary SMTP/QStash limits).
 */
export async function GET(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.get('authorization');

  if (process.env.NODE_ENV === 'production') {
    if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
  } else if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const staleThreshold = new Date(Date.now() - 10 * 60 * 1000); // 10 minutes
    const pendingJobs = await prisma.emailQueue.findMany({
      where: {
        OR: [
          { status: 'PENDING', createdAt: { lt: staleThreshold } },
          { status: 'FAILED', retries: { lt: MAX_RETRIES } },
        ],
      },
      orderBy: { createdAt: 'asc' },
      take: MAX_EMAILS_PER_RUN,
      select: { id: true },
    });

    if (pendingJobs.length === 0) {
      return NextResponse.json({ processed: 0, succeeded: 0, failed: 0 });
    }

    let succeeded = 0;
    let failed = 0;

    for (const job of pendingJobs) {
      try {
        await processEmailQueueItem(job.id);
        succeeded++;
      } catch (err: any) {
        failed++;
        logger.error(`Cron email retry failed for ${job.id}:`, err?.message || err);
      }
      // Small delay between sends to stay gentle on SMTP burst limits
      await new Promise((res) => setTimeout(res, 500));
    }

    return NextResponse.json({
      processed: pendingJobs.length,
      succeeded,
      failed,
    });
  } catch (error: any) {
    logger.error('Cron process-emails error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
