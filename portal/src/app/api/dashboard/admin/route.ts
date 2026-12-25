import { NextRequest, NextResponse } from 'next/server';
import { authorize } from '@/lib/auth-middleware';
import prisma from '@/lib/db';
import { logger } from '@/lib/logger';
import { hasStaffPermission } from '@/lib/staff-permissions';

const PLACED_STATUSES = ['offered', 'placed', 'OFFERED', 'PLACED'];

const adminDashboardCache = new Map<string, { data: any; expiresAt: number }>();
const ADMIN_CACHE_TTL_MS = 45000;
const MAX_CACHE_ENTRIES = 32;

export async function GET(req: NextRequest) {
 const authResult = await authorize(req, ['ADMIN']);
 if (authResult instanceof NextResponse) return authResult;

 try {
    const actor = await prisma.user.findUnique({
      where: { id: authResult.id },
      select: { role: true, staffRole: true, staffPermissions: true },
    });
    const isSuperAdmin = !actor?.staffRole || actor.staffRole === 'SUPER_ADMIN';
    const canStudents = hasStaffPermission(actor, 'manage_students');
    const canDrives = hasStaffPermission(actor, 'manage_drives');
    const canCompanies = hasStaffPermission(actor, 'manage_companies');
    const canTests = hasStaffPermission(actor, 'manage_tests');
    const canTraining = hasStaffPermission(actor, 'manage_training');
    const canRecruiters = hasStaffPermission(actor, 'manage_recruiters');
    const canAnalytics = hasStaffPermission(actor, 'view_analytics');

    // Permission-scoped cache key so every role gets instant cached reads with zero data leakage
    const cacheKey = isSuperAdmin
      ? 'SUPER_ADMIN'
      : [canStudents, canDrives, canCompanies, canTests, canTraining, canRecruiters, canAnalytics]
          .map((v) => (v ? '1' : '0'))
          .join('');

    const now = Date.now();
    const cached = adminDashboardCache.get(cacheKey);
    if (cached && cached.expiresAt > now) {
      return NextResponse.json(cached.data, {
        headers: { 'Cache-Control': 'private, max-age=15, stale-while-revalidate=45' },
      });
    }

    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0, 0, 0, 0);

    // Only execute Prisma queries for modules this staff member is permitted to view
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
      canStudents || canDrives
        ? prisma.studentProfile.count()
        : Promise.resolve(0),
      canDrives
        ? prisma.application.count({ where: { status: { in: PLACED_STATUSES } } })
        : Promise.resolve(0),
      canTests
        ? prisma.testResult.aggregate({ _avg: { marksObtained: true } })
        : Promise.resolve({ _avg: { marksObtained: null } }),
      canCompanies
        ? prisma.company.count({ where: { status: 'Active' } })
        : Promise.resolve(0),
      canAnalytics
        ? prisma.application.findMany({
            where: { appliedAt: { gte: sixMonthsAgo } },
            select: { appliedAt: true, status: true },
          })
        : Promise.resolve([]),
      canAnalytics
        ? prisma.studentProfile.groupBy({
            by: ['branch'],
            _count: { _all: true },
          })
        : Promise.resolve([]),
      canAnalytics
        ? prisma.application.findMany({
            where: { status: { in: PLACED_STATUSES } },
            select: { studentId: true, student: { select: { branch: true } } },
            distinct: ['studentId'],
          })
        : Promise.resolve([]),
      canAnalytics
        ? prisma.application.findMany({
            where: { status: { in: PLACED_STATUSES } },
            take: 3,
            orderBy: { appliedAt: 'desc' },
            select: {
              id: true,
              appliedAt: true,
              student: { select: { name: true } },
              drive: { select: { company: { select: { name: true } } } },
            },
          })
        : Promise.resolve([]),
      canAnalytics
        ? prisma.company.findMany({
            take: 2,
            orderBy: { createdAt: 'desc' },
            select: { id: true, name: true, createdAt: true },
          })
        : Promise.resolve([]),
      canAnalytics
        ? prisma.user.findMany({
            where: { role: 'STUDENT' },
            take: 3,
            orderBy: { createdAt: 'desc' },
            select: {
              id: true,
              name: true,
              email: true,
              createdAt: true,
              studentProfile: { select: { name: true } },
            },
          })
        : Promise.resolve([]),
      canCompanies
        ? prisma.company.findMany({
            take: 4,
            orderBy: { createdAt: 'desc' },
            select: {
              id: true,
              name: true,
              industry: true,
              location: true,
              status: true,
              placementDrives: {
                take: 1,
                orderBy: { date: 'desc' },
                select: { date: true, ctc: true },
              },
              _count: { select: { placementDrives: true } },
            },
          })
        : Promise.resolve([]),
      canDrives ? prisma.placementDrive.count() : Promise.resolve(0),
      canDrives
        ? prisma.placementDrive.count({ where: { date: { gte: new Date() } } })
        : Promise.resolve(0),
      canTests
        ? prisma.test.count({ where: { date: { gte: new Date() } } })
        : Promise.resolve(0),
      canTraining ? prisma.trainerProfile.count() : Promise.resolve(0),
      canTraining ? prisma.trainingGroup.count() : Promise.resolve(0),
      canRecruiters ? prisma.user.count({ where: { role: 'RECRUITER' } }) : Promise.resolve(0),
      canAnalytics
        ? prisma.studentProfile.count({ where: { isProfileLocked: false } })
        : Promise.resolve(0),
      canDrives
        ? prisma.placementDrive.findMany({
            where: { date: { gte: new Date() } },
            take: 4,
            orderBy: { date: 'asc' },
            select: {
              id: true,
              role: true,
              ctc: true,
              location: true,
              date: true,
              status: true,
              company: { select: { name: true, industry: true } },
              _count: { select: { applications: true } },
            },
          })
        : Promise.resolve([]),
      canStudents
        ? prisma.studentProfile.findMany({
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
          })
        : Promise.resolve([]),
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
      positions: c._count?.placementDrives ?? c.placementDrives?.length ?? 0,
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
        totalStudents: canStudents ? totalStudents.toLocaleString() : '0',
        placedStudents: canDrives ? placedStudents.toLocaleString() : '0',
        avgScore: canTests ? avgScore + '%' : '0%',
        activeCompanies: canCompanies ? activeCompanies : 0,
        placementRate: canDrives ? placementRate : 0,
      },
      erpMetrics: {
        totalStudentsCount: canStudents ? totalStudents : 0,
        totalDrives: canDrives ? totalDrives : 0,
        upcomingDrives: canDrives ? upcomingDrivesCount : 0,
        upcomingTests: canTests ? upcomingTestsCount : 0,
        totalTrainers: canTraining ? totalTrainersCount : 0,
        trainingGroups: canTraining ? trainingGroupsCount : 0,
        totalRecruiters: canRecruiters ? totalRecruitersCount : 0,
        unlockedProfiles: canAnalytics ? unlockedProfilesCount : 0,
      },
      placementAnalytics: canAnalytics ? monthlyData : [],
      branchDistribution: canAnalytics ? branchDistribution : [],
      recentActivity: canAnalytics ? recentActivities : [],
      companies: canCompanies ? companyList : [],
      upcomingDrives: canDrives ? upcomingDrives : [],
      recentStudents: canStudents ? recentStudents : [],
    };

    if (adminDashboardCache.size >= MAX_CACHE_ENTRIES) {
      adminDashboardCache.clear();
    }
    adminDashboardCache.set(cacheKey, { data: payload, expiresAt: now + ADMIN_CACHE_TTL_MS });

    return NextResponse.json(payload, {
      headers: { 'Cache-Control': 'private, max-age=15, stale-while-revalidate=45' },
    });

 } catch (error) {
 logger.error("Admin Dashboard Error", error);
 return NextResponse.json({ error:"Failed to fetch admin dashboard data" }, { status: 500 });
 }
}
