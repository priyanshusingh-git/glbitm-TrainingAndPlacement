"use client";

import { useState, useEffect, useCallback } from "react";
import { PageHeader } from "@/components/layout/page-header";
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
import { LoadingGrid } from "@/components/ui/loading-states";
import { BroadcastComposerDialog } from "@/modules/analytics/components/broadcast-composer-dialog";

export default function AdminDashboardPage() {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const { client } = useRealtime();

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

  return (
    <div className="flex flex-col gap-6 pb-10">
      {/* Executive ERP Header */}
      <div className="animate-fade-up stagger-1">
        <PageHeader
          title="Dashboard"
          description="Orchestrate placements, CDC training cohorts, corporate partners, and student readiness."
          className="mb-6"
          action={<BroadcastComposerDialog />}
        />
      </div>

      {loading ? (
        <LoadingGrid items={4} />
      ) : (
        <>
          {/* 1. Executive KPI Strip */}
          <div className="animate-fade-up stagger-2">
            <AdminOverview overview={data?.overview} />
          </div>

          {/* 2. ERP Module Directory */}
          <div className="animate-fade-up stagger-3">
            <AdminErpModules erpMetrics={data?.erpMetrics} />
          </div>

          {/* 3. Balanced 12-Col ERP Workspace */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 animate-fade-up stagger-4">
            <div className="space-y-6 lg:col-span-7">
              <CompanySection companies={data?.companies} />
              <RecentStudentsSnapshot students={data?.recentStudents} />
            </div>

            <div className="space-y-6 lg:col-span-5">
              <UpcomingDrivesPipeline drives={data?.upcomingDrives} />
              <RecentActivity activities={data?.recentActivity || []} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
