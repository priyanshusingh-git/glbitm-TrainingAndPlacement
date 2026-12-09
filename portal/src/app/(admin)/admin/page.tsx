"use client";

import { useState, useEffect, useCallback } from "react";
import { PageHeader } from "@/components/layout/page-header"
import { Users, Building2, UserPlus, FileSpreadsheet, Send, Search } from "lucide-react";
import { getAdminDashboardStats, AdminDashboardData } from "@/services/dashboard.service";
import dynamic from "next/dynamic";
import { AdminOverview } from "@/modules/analytics/components/admin-overview";
const PlacementAnalytics = dynamic(
  () => import("@/modules/analytics/components/placement-analytics").then((m) => m.PlacementAnalytics),
  { ssr: false }
);
import { RecentActivity } from "@/modules/analytics/components/recent-activity";
import { StudentTable } from "@/modules/students/components/student-table";
import { CompanySection } from "@/modules/companies/components/company-section";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { adminQuickActions } from "@/data/dashboard";
import { useRealtime } from "@/contexts/ably-context";
import { LoadingGrid } from "@/components/ui/loading-states";
import Link from "next/link";

const iconMap: Record<string, any> = { UserPlus, Building2, FileSpreadsheet, Send };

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

  // Listen for real-time student updates to refresh data instantly
  useEffect(() => {
    if (!client) return;
    const channel = client.channels.get("admin-activity");

    channel.subscribe("student-update", fetchData);
    return () => {
      channel.unsubscribe("student-update", fetchData);
    };
  }, [client, fetchData]);

  return (
    <div className="flex flex-col gap-6 pb-10">
      {/* Clean Dashboard Header */}
      <div className="animate-fade-up stagger-1">
        <PageHeader
          title="Overview"
          description="Orchestrate placements, track performance, and manage operations across the platform."
        />
        {/* Quick Actions — always visible, scrollable on mobile */}
        <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1 hide-scrollbar">
          {adminQuickActions.map((action, idx) => {
            const IconComponent = iconMap[action.iconName];
            let href = "/admin";
            if (action.label === "New Student") href = "/admin/students?action=new";
            else if (action.label === "Add Company") href = "/admin/companies?action=new";
            else if (action.label === "Import Data") href = "/admin/students?action=import";
            else if (action.label === "Send Notice") href = "/admin/updates";

            return (
              <Button
                key={idx}
                asChild
                variant="outline"
                size="sm"
                className="whitespace-nowrap shrink-0 bg-card/80 border-border/60 hover:bg-card-hover hover:border-brown-800/20 transition-all shadow-sm group cursor-pointer"
              >
                <Link href={href}>
                  <div className={cn("mr-2 flex h-5 w-5 items-center justify-center rounded-sm transition-colors", action.bgClass, "group-hover:bg-brown-800/15")}>
                    <IconComponent className={cn("h-3.5 w-3.5", action.colorClass)} />
                  </div>
                  {action.label}
                </Link>
              </Button>
            );
          })}
          <Button size="sm" asChild className="whitespace-nowrap shrink-0 shadow-sm shadow-amber-500/20 cursor-pointer">
            <Link href="/admin/students">
              <Search className="mr-2 h-4 w-4" />
              Global Search
            </Link>
          </Button>
        </div>
      </div>

      {loading ? (
        <LoadingGrid items={4} />
      ) : (
        <>
          {/* Top Level Metric Cards */}
          <div className="animate-fade-up stagger-2">
            <AdminOverview overview={data?.overview} />
          </div>

          {/* Core Analytics Grid */}
          <div className="animate-fade-up stagger-3">
            <PlacementAnalytics analytics={data?.placementAnalytics} />
          </div>

          {/* Activity Timeline */}
          <div className="animate-fade-up stagger-4">
            <RecentActivity activities={data?.recentActivity || []} />
          </div>
        </>
      )}

      {/* Interactive Company Management Section (fetches in parallel) */}
      <div className="animate-fade-up stagger-5">
        <CompanySection />
      </div>

      {/* Primary Student Management Directory Table (fetches in parallel) */}
      <div className="animate-fade-up stagger-6">
        <StudentTable />
      </div>
    </div>
  );
}
