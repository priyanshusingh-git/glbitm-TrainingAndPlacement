import { NextRequest, NextResponse } from 'next/server';
import { authorize } from '@/lib/auth-middleware';
import prisma from '@/lib/db';
import { logger } from '@/lib/logger';

const PLACED_STATUSES = ['offered', 'placed', 'OFFERED', 'PLACED'];

let adminDashboardCache: { data: any; expiresAt: number } | null = null;
const ADMIN_CACHE_TTL_MS = 45000;

export async function GET(req: NextRequest) {
 const authResult = await authorize(req, ['ADMIN']);
 if (authResult instanceof NextResponse) return authResult;

 try {
    const now = Date.now();
    if (adminDashboardCache && adminDashboardCache.expiresAt > now) {
      return NextResponse.json(adminDashboardCache.data);
    }

    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0, 0, 0, 0);

    const [
      totalStudents,
      placedStudents,
      avgScoreResult,
      activeCompanies,
      allApps,
      branchTotals,
      placedStudentsWithBranch,
      recentPlacements,
      recentCompaniesQuery,
      recentUsers,
      companies,
      totalDrives,
      upcomingDrivesCount,
      upcomingTestsCount,
      totalTrainersCount,
      trainingGroupsCount,
      totalRecruitersCount,
      unlockedProfilesCount,
      upcomingDrivesRaw,
      recentStudentsRaw,
    ] = await Promise.all([
      prisma.studentProfile.count(),
      prisma.application.count({
        where: { status: { in: PLACED_STATUSES } },
      }),
      prisma.testResult.aggregate({
        _avg: { marksObtained: true },
      }),
      prisma.company.count({
        where: { status: 'Active' },
      }),
      prisma.application.findMany({
        where: { appliedAt: { gte: sixMonthsAgo } },
        select: { appliedAt: true, status: true },
      }),
      prisma.studentProfile.groupBy({
        by: ['branch'],
        _count: { _all: true },
      }),
      prisma.application.findMany({
        where: { status: { in: PLACED_STATUSES } },
        select: { studentId: true, student: { select: { branch: true } } },
        distinct: ['studentId'],
      }),
      prisma.application.findMany({
        where: { status: { in: PLACED_STATUSES } },
        take: 3,
        orderBy: { appliedAt: 'desc' },
        include: { student: { select: { name: true } }, drive: { include: { company: true } } },
      }),
      prisma.company.findMany({
        take: 2,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.findMany({
        where: { role: 'STUDENT' },
        take: 3,
        orderBy: { createdAt: 'desc' },
        include: { studentProfile: true },
      }),
      prisma.company.findMany({
        take: 4,
        orderBy: { createdAt: 'desc' },
        include: { placementDrives: true },
      }),
      prisma.placementDrive.count(),
      prisma.placementDrive.count({
        where: { date: { gte: new Date() } },
      }),
      prisma.test.count({
        where: { date: { gte: new Date() } },
      }),
      prisma.trainerProfile.count(),
      prisma.trainingGroup.count(),
      prisma.user.count({
        where: { role: 'RECRUITER' },
      }),
      prisma.studentProfile.count({
        where: { isProfileLocked: false },
      }),
      prisma.placementDrive.findMany({
        where: { date: { gte: new Date() } },
        take: 4,
        orderBy: { date: 'asc' },
        include: {
          company: { select: { name: true, industry: true } },
          _count: { select: { applications: true } },
        },
      }),
      prisma.studentProfile.findMany({
        take: 5,
        orderBy: { user: { createdAt: 'desc' } },
        select: {
          id: true,
          name: true,
          branch: true,
          admissionId: true,
          isProfileLocked: true,
          user: { select: { email: true, createdAt: true } },
        },
      }),
    ]);

    const avgScore = Math.round(avgScoreResult._avg.marksObtained || 0);

    // 1. Dynamic Monthly Placements & Offers
    const monthlyDataMap: { [key: string]: { placed: number; offers: number } } = {};
    for (let i = 0; i < 6; i++) {
      const d = new Date();
      d.setMonth(d.getMonth() - (5 - i));
      const monthLabel = d.toLocaleString('en-US', { month: 'short' });
      monthlyDataMap[monthLabel] = { placed: 0, offers: 0 };
    }

    allApps.forEach((app) => {
      const date = new Date(app.appliedAt);
      const monthLabel = date.toLocaleString('en-US', { month: 'short' });
      if (monthlyDataMap[monthLabel]) {
        const statusLower = app.status.toLowerCase();
        if (statusLower === 'offered' || statusLower === 'placed') {
          monthlyDataMap[monthLabel].placed += 1;
          monthlyDataMap[monthLabel].offers += 1;
        } else if (statusLower === 'shortlisted') {
          monthlyDataMap[monthLabel].offers += 1;
        }
      }
    });

    const monthlyData = Object.entries(monthlyDataMap).map(([month, data]) => ({
      month,
      placed: data.placed,
      offers: data.offers,
    }));

    // 2. Dynamic Placement Rate
    const placementRate = totalStudents > 0 ? Math.round((placedStudents / totalStudents) * 100) : 0;

    // 3. Dynamic Branch/Department Distribution
    const placedByBranch: Record<string, number> = {};
    placedStudentsWithBranch.forEach((p) => {
      const branch = p.student?.branch || "Other";
      placedByBranch[branch] = (placedByBranch[branch] || 0) + 1;
    });

    const branchDistribution = branchTotals
      .map((row) => {
        const dept = row.branch || "Other";
        return {
          department: dept,
          placed: placedByBranch[dept] || 0,
          total: row._count._all,
        };
      })
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);

    // 4. Dynamic Recent Activity Feed
    const recentActivities = [
      ...recentPlacements.map((p: any) => ({
        id: `placement-${p.id}`,
        type: "placement",
        message: `${p?.student?.name || "Student"} placed at ${p?.drive?.company?.name || "a company"}`,
        time: p.appliedAt ? new Date(p.appliedAt).toISOString() : new Date().toISOString(),
        icon: "Trophy",
      })),
      ...recentCompaniesQuery.map((c: any) => ({
        id: `company-${c.id}`,
        type: "company",
        message: `${c?.name || "A company"} registered as a placement partner.`,
        time: c.createdAt ? new Date(c.createdAt).toISOString() : new Date().toISOString(),
        icon: "Building2",
      })),
      ...recentUsers.map((u: any) => ({
        id: `student-${u.id}`,
        type: "student",
        message: `${u.studentProfile?.name || u.name || u.email} registered on the platform.`,
        time: u.createdAt ? new Date(u.createdAt).toISOString() : new Date().toISOString(),
        icon: "UserPlus",
      })),
    ].sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime()).slice(0, 6);

    const companyList = companies.map((c: any) => ({
      id: c.id,
      name: c.name,
      industry: c.industry || "Technology",
      location: c.location || "Remote",
      status: c.status === 'Active' ? "upcoming" : "completed",
      driveDate: c.placementDrives?.[0]?.date ? new Date(c.placementDrives[0].date).toLocaleDateString() : "TBD",
      positions: c.placementDrives?.length || 0,
      package: c.placementDrives?.[0]?.ctc || "TBD",
    }));

    const upcomingDrives = upcomingDrivesRaw.map((d: any) => ({
      id: d.id,
      role: d.role,
      ctc: d.ctc,
      location: d.location,
      date: d.date ? new Date(d.date).toISOString() : new Date().toISOString(),
      status: d.status,
      companyName: d.company?.name || "Partner Company",
      applicantCount: d._count?.applications || 0,
    }));

    const recentStudents = recentStudentsRaw.map((s: any) => ({
      id: s.id,
      name: s.name || "Unnamed Student",
      branch: s.branch || "General",
      admissionId: s.admissionId || null,
      email: s.user?.email || "",
      isProfileLocked: Boolean(s.isProfileLocked),
    }));

    const payload = {
      overview: {
        totalStudents: totalStudents.toLocaleString(),
        placedStudents: placedStudents.toLocaleString(),
        avgScore: avgScore + "%",
        activeCompanies: activeCompanies,
        placementRate: placementRate,
      },
      erpMetrics: {
        totalStudentsCount: totalStudents,
        totalDrives,
        upcomingDrives: upcomingDrivesCount,
        upcomingTests: upcomingTestsCount,
        totalTrainers: totalTrainersCount,
        trainingGroups: trainingGroupsCount,
        totalRecruiters: totalRecruitersCount,
        unlockedProfiles: unlockedProfilesCount,
      },
      placementAnalytics: monthlyData,
      branchDistribution: branchDistribution,
      recentActivity: recentActivities,
      companies: companyList,
      upcomingDrives,
      recentStudents,
    };

    adminDashboardCache = { data: payload, expiresAt: now + ADMIN_CACHE_TTL_MS };

    return NextResponse.json(payload);

 } catch (error) {
 logger.error("Admin Dashboard Error", error);
 return NextResponse.json({ error:"Failed to fetch admin dashboard data" }, { status: 500 });
 }
}
