import { NextRequest, NextResponse } from 'next/server';
import { authorizeStaffPermission } from '@/lib/auth-middleware';
import prisma from '@/lib/db';
import { logger } from '@/lib/logger';

const PLACED_STATUSES = ['placed', 'offered', 'PLACED', 'OFFERED'];

function parseCtcLpa(raw?: string | null): number {
  if (!raw) return 0;
  const cleaned = raw.replace(/,/g, '').match(/[\d.]+/);
  return cleaned ? parseFloat(cleaned[0]) || 0 : 0;
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * GET /api/analytics/statutory - NAAC Criterion 5 / NBA / NIRF Statutory Placement & Training Reports
 */
export async function GET(req: NextRequest) {
  const authResult = await authorizeStaffPermission(req, 'view_analytics');
  if (authResult instanceof NextResponse) return authResult;

  try {
    const cycle = new URL(req.url).searchParams.get('cycle') || undefined;
    const [students, offers, attendances] = await Promise.all([
      prisma.studentProfile.findMany({
        select: {
          id: true,
          name: true,
          rollNo: true,
          admissionId: true,
          branch: true,
          year: true,
          cgpa: true,
          attendancePercentage: true,
          isOptedOut: true,
          optOutReason: true,
          isDebarred: true,
          noShowCount: true,
          user: { select: { email: true } },
        },
      }),
      prisma.application.findMany({
        where: {
          status: { in: PLACED_STATUSES },
          ...(cycle && cycle !== 'all' ? { drive: { placementCycle: cycle } } : {}),
        },
        include: {
          student: {
            select: {
              id: true,
              name: true,
              rollNo: true,
              admissionId: true,
              branch: true,
              year: true,
              user: { select: { email: true } },
            },
          },
          drive: {
            select: {
              id: true,
              role: true,
              ctc: true,
              date: true,
              company: { select: { name: true } },
            },
          },
        },
        orderBy: { appliedAt: 'desc' },
      }),
      prisma.attendance.groupBy({
        by: ['studentId', 'status'],
        _count: { _all: true },
      }),
    ]);

    // Branch-wise statutory summary
    const branchMap = new Map<string, {
      branch: string;
      totalStudents: number;
      optedOut: number;
      eligiblePool: number;
      placedIds: Set<string>;
      offerCount: number;
      ctcs: number[];
    }>();

    for (const s of students) {
      const b = s.branch || 'Unknown';
      if (!branchMap.has(b)) {
        branchMap.set(b, {
          branch: b,
          totalStudents: 0,
          optedOut: 0,
          eligiblePool: 0,
          placedIds: new Set(),
          offerCount: 0,
          ctcs: [],
        });
      }
      const entry = branchMap.get(b)!;
      entry.totalStudents += 1;
      if (s.isOptedOut) entry.optedOut += 1;
      else entry.eligiblePool += 1;
    }

    const offerRegister = offers.map((o) => {
      const b = o.student?.branch || 'Unknown';
      const ctcRaw = o.offeredCtc || o.drive?.ctc || '0';
      const ctcNum = parseCtcLpa(ctcRaw);
      const entry = branchMap.get(b);
      if (entry) {
        entry.placedIds.add(o.studentId);
        entry.offerCount += 1;
        if (ctcNum > 0) entry.ctcs.push(ctcNum);
      }

      return {
        applicationId: o.id,
        studentName: o.student?.name || '',
        rollNo: o.student?.rollNo || o.student?.admissionId || '',
        email: o.student?.user?.email || '',
        branch: b,
        year: o.student?.year || '',
        company: o.drive?.company?.name || '',
        role: o.drive?.role || '',
        offerType: o.offerType || 'FTE',
        ctc: ctcRaw,
        ctcLpa: ctcNum,
        offerStatus: o.offerStatus || 'PENDING',
        hasOfferLetter: Boolean(o.offerLetterUrl),
        joiningDate: o.joiningDate ? o.joiningDate.toISOString().slice(0, 10) : '',
      };
    });

    const branchSummary = Array.from(branchMap.values()).map((entry) => {
      const placedUnique = entry.placedIds.size;
      const avg = entry.ctcs.length > 0 ? entry.ctcs.reduce((a, b) => a + b, 0) / entry.ctcs.length : 0;
      const med = median(entry.ctcs);
      const high = entry.ctcs.length > 0 ? Math.max(...entry.ctcs) : 0;
      return {
        branch: entry.branch,
        totalStudents: entry.totalStudents,
        optedOut: entry.optedOut,
        eligiblePool: entry.eligiblePool,
        placedStudents: placedUnique,
        totalOffers: entry.offerCount,
        placementPercent: entry.eligiblePool > 0 ? Number(((placedUnique / entry.eligiblePool) * 100).toFixed(1)) : 0,
        avgCtc: Number(avg.toFixed(2)),
        medianCtc: Number(med.toFixed(2)),
        highestCtc: Number(high.toFixed(2)),
      };
    });

    // Aggregate training attendance per student
    const attMap = new Map<string, { present: number; total: number }>();
    for (const row of attendances) {
      if (!attMap.has(row.studentId)) attMap.set(row.studentId, { present: 0, total: 0 });
      const rec = attMap.get(row.studentId)!;
      rec.total += row._count._all;
      if (row.status.toLowerCase() === 'present' || row.status.toLowerCase() === 'late') {
        rec.present += row._count._all;
      }
    }

    const trainingReadiness = students.map((s) => {
      const rec = attMap.get(s.id);
      const pct = rec && rec.total > 0 ? Number(((rec.present / rec.total) * 100).toFixed(1)) : Number((s.attendancePercentage || 0).toFixed(1));
      return {
        name: s.name || '',
        rollNo: s.rollNo || s.admissionId || '',
        branch: s.branch || '',
        cgpa: s.cgpa ?? 0,
        attendancePercent: pct,
        sessionsAttended: rec?.present || 0,
        sessionsTotal: rec?.total || 0,
        status: s.isOptedOut ? 'Opted Out' : s.isDebarred ? 'Debarred' : pct < 75 ? 'Below 75%' : 'Ready',
        noShowCount: s.noShowCount || 0,
      };
    });

    const allCtcs = offerRegister.map((o) => o.ctcLpa).filter((c) => c > 0);
    const totalEligible = students.filter((s) => !s.isOptedOut).length;
    const totalUniquePlaced = new Set(offerRegister.map((o) => o.rollNo || o.email)).size;

    return NextResponse.json({
      overview: {
        totalStudents: students.length,
        optedOutStudents: students.filter((s) => s.isOptedOut).length,
        eligiblePool: totalEligible,
        debarredStudents: students.filter((s) => s.isDebarred).length,
        uniquePlaced: totalUniquePlaced,
        totalOffers: offerRegister.length,
        medianCtc: Number(median(allCtcs).toFixed(2)),
        highestCtc: allCtcs.length > 0 ? Number(Math.max(...allCtcs).toFixed(2)) : 0,
        avgCtc: allCtcs.length > 0 ? Number((allCtcs.reduce((a, b) => a + b, 0) / allCtcs.length).toFixed(2)) : 0,
        placementPercent: totalEligible > 0 ? Number(((totalUniquePlaced / totalEligible) * 100).toFixed(1)) : 0,
      },
      branchSummary,
      offerRegister,
      trainingReadiness,
    });
  } catch (error) {
    logger.error('GET Statutory Analytics Error:', error);
    return NextResponse.json({ error: 'Failed to generate statutory reports' }, { status: 500 });
  }
}
