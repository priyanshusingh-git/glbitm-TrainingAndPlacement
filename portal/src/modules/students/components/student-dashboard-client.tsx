"use client";

import { useAuth } from "@/contexts/auth-context";
import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, Briefcase, Trophy, CheckCircle, BookOpen, Building2 } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getImageUrl } from "@/lib/utils";
import { api } from "@/lib/api";
import { PlacementPipeline } from "./placement-pipeline";
import { cn } from "@/lib/utils";
import { getStudentGreeting, dashboardBanner, statCards } from "@/data/dashboard";
import { useRealtime } from "@/contexts/ably-context";
import { Heading } from "@/components/ui/heading";
import { LoadingGrid, HeroBannerSkeleton } from "@/components/ui/loading-states";

export default function StudentDashboard() {
  const router = useRouter();
  const { user } = useAuth();
  const { client: ablyClient } = useRealtime();
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState<any>(null);

  const fetchData = useCallback(async (silent = false) => {
    try {
      if (!silent && !dashboardData) setLoading(true);
      const data = await api.get("/dashboard/student");
      setDashboardData(data);
    } catch (error) {
      console.error("Failed to fetch dashboard:", error);
    } finally {
      setLoading(false);
    }
  }, [dashboardData]);

  useEffect(() => {
    fetchData();
  }, []);

  // Listen for real-time updates for this specific student
  useEffect(() => {
    if (!user?.id || !ablyClient) return;

    const channel = ablyClient.channels.get(`student-${user.id}`);
    const onUpdate = () => fetchData(true);
    
    channel.subscribe("data-update", onUpdate);
    return () => {
      channel.unsubscribe("data-update", onUpdate);
    };
  }, [user?.id, ablyClient, fetchData]);

  if (loading) {
    return (
      <div className="space-y-4">
        <HeroBannerSkeleton />
        <LoadingGrid items={4} />
      </div>
    )
  }

  const { timeOfDay, name } = getStudentGreeting(user?.name);

  // Map hero metrics securely from data + api response
  const heroMetrics = [
    {
      label: "CGPA",
      value:
        dashboardData?.overview?.cgpa && dashboardData.overview.cgpa !== "—"
          ? dashboardData.overview.cgpa
          : "—",
    },
    {
      label: "Attendance",
      value:
        dashboardData?.overview?.attendancePercentage !== null &&
        dashboardData?.overview?.attendancePercentage !== undefined &&
        dashboardData?.overview?.attendancePercentage !== "—"
          ? `${dashboardData.overview.attendancePercentage}%`
          : "—",
    },
    {
      label: "Applied",
      value:
        dashboardData?.overview?.appliedDrives !== null &&
        dashboardData?.overview?.appliedDrives !== undefined
          ? String(dashboardData.overview.appliedDrives)
          : "0",
    },
  ];

  return (
    <div className="flex flex-col gap-4 pb-8">
      {/* Compact Hero Banner */}
      <div className="relative overflow-hidden rounded-md bg-brown-900 bg-hero-gradient px-5 py-4 text-white shadow-sm">
        <div className="absolute inset-0 bg-diagonal-lines opacity-15" />

        <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <Heading variant="page-title" className="text-white text-xl sm:text-2xl font-bold">
            {timeOfDay}, <span className="italic text-amber-400">{name}!</span>
          </Heading>

          <div className="flex flex-wrap gap-2.5">
            {heroMetrics.map((metric) => (
              <div key={metric.label} className="rounded-md border border-white/10 bg-white/5 px-3.5 py-2 flex flex-col items-start min-w-[78px]">
                <span className="font-display text-lg font-bold text-amber-400 tabular-nums leading-tight">{metric.value}</span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-white/70">{metric.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Compact 4-Card KPI Strip (matches Admin ERP density) */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {statCards.map((cardConfig) => {
          const rawVal = dashboardData?.overview?.[cardConfig.id];
          let value: string = "—";
          if (rawVal !== null && rawVal !== undefined && rawVal !== "—") {
            value = cardConfig.suffix ? `${rawVal}${cardConfig.suffix}` : String(rawVal);
          }

          return (
            <StatCard
              key={cardConfig.id}
              icon={getIcon(cardConfig.tag, cardConfig.badgeColor)}
              label={cardConfig.label}
              value={value}
              badge={cardConfig.badge}
              badgeColor={cardConfig.badgeColor}
            />
          );
        })}
      </div>

      {/* Pipeline and Upcoming Section */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="xl:col-span-2 min-w-0">
          <div className="mb-2.5 flex items-center justify-between">
            <Heading variant="section-title" as="h3" className="text-sm font-bold text-foreground">Placement Pipeline</Heading>
            <Link href="/student/placements" className="text-xs font-semibold text-primary hover:underline">View Details</Link>
          </div>
          <PlacementPipeline
            company={dashboardData?.currentPipeline?.company || "No active pipeline"}
            role={dashboardData?.currentPipeline?.role || ""}
            stages={dashboardData?.currentPipeline?.stages || []}
            nextEvent={dashboardData?.currentPipeline?.nextEvent}
          />
        </div>
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <Heading variant="section-title" as="h3" className="text-sm font-bold text-foreground">Upcoming Drives</Heading>
            <Link href="/student/placements" className="text-xs font-semibold text-primary hover:underline">View All</Link>
          </div>
          <div className="rounded-md border border-border/60 bg-card p-4 shadow-xs flex flex-col gap-3">
            {dashboardData?.placements?.length > 0 ? (
              dashboardData.placements.slice(0, 3).map((drive: any) => (
                <DriveItem
                  key={drive.id}
                  name={drive.company?.name || "Company"}
                  role={drive.role}
                  package={drive.ctc}
                  date={drive.date ? new Date(drive.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "TBD"}
                />
              ))
            ) : (
              <p className="text-xs text-muted-foreground text-center py-4">No upcoming drives at the moment.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function getIcon(tag: string, badgeColor: string) {
  const colorClass = badgeColor === 'amber' ? 'text-amber-700 dark:text-amber-400' : 'text-brown-800 dark:text-amber-300';
  const iconProps = { className: cn("h-4 w-4", colorClass) };

  switch (tag) {
    case 'Trophy': return <Trophy {...iconProps} />;
    case 'Briefcase': return <Briefcase {...iconProps} />;
    case 'CheckCircle': return <CheckCircle {...iconProps} />;
    case 'BookOpen': return <BookOpen {...iconProps} />;
    default: return <Briefcase {...iconProps} />;
  }
}

function StatCard({ icon, label, value, badge, badgeColor }: { icon: React.ReactNode, label: string, value: string, badge: string, badgeColor: string }) {
  const iconBg: Record<string, string> = {
    amber: "bg-amber-500/10",
    brown: "bg-brown-800/10",
    muted: "bg-muted",
  }

  return (
    <div className="flex items-center justify-between gap-2 rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs min-w-0">
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground truncate">{label}</p>
        <p className="text-xl font-bold font-display tabular-nums text-foreground mt-0.5 truncate">{value}</p>
        <p className="text-[10px] font-medium text-muted-foreground truncate">{badge}</p>
      </div>
      <div className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-sm", iconBg[badgeColor] || iconBg.muted)}>
        {icon}
      </div>
    </div>
  )
}

function DriveItem({ name, role, package: pkg, date }: { name: string, role: string, package: string, date: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-border/50 pb-3 last:border-0 last:pb-0">
      <div className="flex min-w-0 items-center gap-2.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm bg-muted/50">
          <Building2 className="h-4 w-4 text-muted-foreground" />
        </div>
        <div className="flex min-w-0 flex-col">
          <span className="truncate text-xs font-semibold text-foreground">{name}</span>
          <span className="truncate text-[11px] text-muted-foreground">{role}</span>
        </div>
      </div>
      <div className="flex shrink-0 flex-col items-end">
        <span className="text-xs font-bold text-amber-700 dark:text-amber-400 tabular-nums">{pkg}</span>
        <span className="text-[10px] text-muted-foreground tabular-nums">{date}</span>
      </div>
    </div>
  )
}
