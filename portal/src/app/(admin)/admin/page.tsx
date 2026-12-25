"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { ShieldAlert } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { getAdminDashboardStats, AdminDashboardData } from "@/services/dashboard.service";
import { AdminOverview } from "@/modules/analytics/components/admin-overview";
import { RecentActivity } from "@/modules/analytics/components/recent-activity";
import { CompanySection } from "@/modules/companies/components/company-section";
import {
  AdminErpModules,
  UpcomingDrivesPipeline,
  RecentStudentsSnapshot,
} from "@/modules/analytics/components/admin-erp-modules";
import { useRealtime } from "@/contexts/ably-context";
import { useAuth } from "@/contexts/auth-context";
import { LoadingGrid } from "@/components/ui/loading-states";
import { BroadcastComposerDialog } from "@/modules/analytics/components/broadcast-composer-dialog";
import {
  CustomizeDashboardDialog,
  useDashboardPreferences,
  type DashboardWidgetOption,
} from "@/components/layout/dashboard/customize-dashboard-dialog";
import { getStaffRoleMeta, hasStaffPermission } from "@/lib/staff-permissions";

export default function AdminDashboardPage() {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const { client } = useRealtime();
  const { user, isLoading: authLoading } = useAuth();

  const canBroadcast = hasStaffPermission(user, "send_broadcasts");
  const canCompanies = hasStaffPermission(user, "manage_companies");
  const canStudents = hasStaffPermission(user, "manage_students");
  const canDrives = hasStaffPermission(user, "manage_drives");
  const canAnalytics = hasStaffPermission(user, "view_analytics");
  const canTests = hasStaffPermission(user, "manage_tests");
  const canTraining = hasStaffPermission(user, "manage_training");
  const canRecruiters = hasStaffPermission(user, "manage_recruiters");

  const availableWidgets = useMemo<DashboardWidgetOption[]>(() => {
    const list: DashboardWidgetOption[] = [];
    if (canStudents || canDrives || canTests || canCompanies) {
      list.push({
        id: "overview",
        label: "Executive KPI Strip",
        description: "Quick count cards for your allowed modules.",
      });
    }
    if (canStudents || canTraining || canTests || canDrives || canRecruiters || canAnalytics) {
      list.push({
        id: "modules",
        label: "ERP Operational Modules",
        description: "Direct shortcut tiles across T&P and CDC.",
      });
    }
    if (canCompanies) {
      list.push({
        id: "companies",
        label: "Partner Companies",
        description: "Recently registered recruiting companies.",
      });
    }
    if (canDrives) {
      list.push({
        id: "drives",
        label: "Upcoming Drives",
        description: "Scheduled campus drives and applicant counts.",
      });
    }
    if (canStudents) {
      list.push({
        id: "students",
        label: "Student Registry",
        description: "Latest registered students and verification status.",
      });
    }
    if (canAnalytics) {
      list.push({
        id: "activity",
        label: "Recent Activity Feed",
        description: "Live placements, company sign-ups, and registrations.",
      });
    }
    return list;
  }, [canStudents, canDrives, canTests, canCompanies, canTraining, canRecruiters, canAnalytics]);

  const availableIds = useMemo(() => availableWidgets.map((w) => w.id), [availableWidgets]);
  const prefs = useDashboardPreferences(availableIds);

  const hasAnyWidget = availableWidgets.length > 0;
  const isRestrictedStaff = Boolean(user && user.staffRole && user.staffRole !== "SUPER_ADMIN");
  const roleMeta = getStaffRoleMeta(user?.staffRole);

  const fetchData = useCallback(async () => {
    try {
      const res = await getAdminDashboardStats();
      setData(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Listen for real-time student, drive, and training updates to refresh data instantly
  useEffect(() => {
    if (!client) return;
    const activityChannel = client.channels.get("admin-activity");
    const updatesChannel = client.channels.get("admin_updates");

    const onUpdate = () => fetchData();
    activityChannel.subscribe("student-update", onUpdate);
    updatesChannel.subscribe(onUpdate);
    return () => {
      activityChannel.unsubscribe("student-update", onUpdate);
      updatesChannel.unsubscribe(onUpdate);
    };
  }, [client, fetchData]);

  const visibleOrderedIds = prefs.order.filter((id) => prefs.isVisible(id));

  const renderWidget = (id: string) => {
    switch (id) {
      case "overview":
        return <AdminOverview key={id} overview={data?.overview} user={user} />;
      case "modules":
        return <AdminErpModules key={id} erpMetrics={data?.erpMetrics} user={user} />;
      case "companies":
        return canCompanies ? <CompanySection key={id} companies={data?.companies} /> : null;
      case "drives":
        return canDrives ? <UpcomingDrivesPipeline key={id} drives={data?.upcomingDrives} /> : null;
      case "students":
        return canStudents ? <RecentStudentsSnapshot key={id} students={data?.recentStudents} /> : null;
      case "activity":
        return canAnalytics ? <RecentActivity key={id} activities={data?.recentActivity || []} /> : null;
      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col gap-4 pb-8">
      {/* Executive ERP Header */}
      <div className="animate-fade-up stagger-1">
        <PageHeader
          title="Dashboard"
          description={
            isRestrictedStaff
              ? `Showing modules assigned to your ${roleMeta.label} role.`
              : "Orchestrate placements, CDC training cohorts, corporate partners, and student readiness."
          }
          className="mb-1"
          action={
            <div className="flex flex-wrap items-center gap-2">
              {isRestrictedStaff && (
                <Badge variant="outline" className="text-[10px] font-bold uppercase tracking-wider h-8 px-2.5">
                  {user?.staffPost || roleMeta.shortLabel}
                </Badge>
              )}
              {hasAnyWidget && (
                <CustomizeDashboardDialog
                  widgets={availableWidgets}
                  order={prefs.order}
                  hidden={prefs.hidden}
                  saving={prefs.saving}
                  onSave={prefs.save}
                  onReset={prefs.reset}
                />
              )}
              {canBroadcast && <BroadcastComposerDialog />}
            </div>
          }
        />
      </div>

      {loading || authLoading ? (
        <LoadingGrid items={4} />
      ) : !hasAnyWidget ? (
        <Card className="border-border/70 bg-card shadow-sm">
          <CardContent className="p-8 text-center space-y-2">
            <ShieldAlert className="mx-auto h-8 w-8 text-amber-600 dark:text-amber-400" />
            <h3 className="text-sm font-bold text-foreground">No Modules Assigned Yet</h3>
            <p className="text-xs text-muted-foreground max-w-md mx-auto">
              Your staff account is active, but no operational modules have been enabled yet. Contact the Main T&amp;P Head to update your permissions.
            </p>
          </CardContent>
        </Card>
      ) : visibleOrderedIds.length === 0 ? (
        <Card className="border-dashed border-border/70 bg-muted/15">
          <CardContent className="p-8 text-center space-y-2">
            <h3 className="text-sm font-bold text-foreground">All Dashboard Sections Hidden</h3>
            <p className="text-xs text-muted-foreground">
              Click <strong>Customize</strong> above to turn sections back on or reset your layout.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {visibleOrderedIds.map((id) => {
            const isFullWidth = id === "overview" || id === "modules";
            return (
              <div key={id} className={isFullWidth ? "lg:col-span-2" : "min-w-0"}>
                {renderWidget(id)}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
