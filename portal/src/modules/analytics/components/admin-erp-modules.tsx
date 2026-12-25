"use client"

import Link from "next/link"
import {
  Users,
  BookOpen,
  FileText,
  Briefcase,
  UserCheck,
  ShieldCheck,
  ArrowUpRight,
  Calendar,
  IndianRupee,
  Lock,
  Unlock,
  GraduationCap,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { adminErpModules } from "@/data/dashboard"
import { getRequiredPermissionForAdminPath, hasStaffPermission } from "@/lib/staff-permissions"
import type { AdminDashboardData } from "@/services/dashboard.service"

const erpIconMap: Record<string, any> = {
  Users,
  BookOpen,
  FileText,
  Briefcase,
  UserCheck,
  ShieldCheck,
}

export function AdminErpModules({
  erpMetrics,
  user,
}: {
  erpMetrics?: AdminDashboardData["erpMetrics"]
  user?: { role?: string; staffRole?: string | null; staffPermissions?: string[] } | null
}) {
  const visibleModules = adminErpModules.filter((mod) => {
    const reqPerm = getRequiredPermissionForAdminPath(mod.href)
    return !reqPerm || !user || hasStaffPermission(user, reqPerm)
  })

  if (visibleModules.length === 0) return null

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
          ERP Operational Modules
        </span>
        <span className="hidden text-xs text-muted-foreground sm:inline">
          Direct workspace access across T&amp;P &amp; CDC
        </span>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {visibleModules.map((mod) => {
          const IconComponent = erpIconMap[mod.iconName] || Users
          const metricVal = erpMetrics?.[mod.metricKey as keyof NonNullable<AdminDashboardData["erpMetrics"]>] ?? 0

          return (
            <Link
              key={mod.id}
              href={mod.href}
              className="group flex flex-col justify-between rounded-md border border-border/60 bg-card p-3.5 shadow-sm transition-all duration-200 hover:border-brown-800/30 hover:bg-card-hover hover:shadow-md"
            >
              <div className="flex items-center justify-between gap-2">
                <div className={cn(mod.toneClass, "flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border")}>
                  <IconComponent className="h-4 w-4" />
                </div>
                <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground/50 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brown-800 dark:group-hover:text-amber-400" />
              </div>
              <div className="mt-3 space-y-0.5">
                <p className="truncate text-xs font-bold text-foreground">{mod.title}</p>
                <p className="truncate text-[11px] text-muted-foreground">{mod.subtitle}</p>
              </div>
              <div className="mt-2.5 flex items-baseline gap-1 border-t border-border/40 pt-2">
                <span className="font-mono text-xs font-bold tabular-nums text-foreground">{metricVal}</span>
                <span className="truncate text-[10px] uppercase tracking-wider text-muted-foreground">{mod.metricLabel}</span>
              </div>
            </Link>
          )
        })}
      </div>
    </div>
  )
}

export function UpcomingDrivesPipeline({ drives }: { drives?: AdminDashboardData["upcomingDrives"] }) {
  const list = drives || []

  return (
    <Card className="overflow-hidden border-border/50 bg-card py-0 gap-0">
      <CardHeader className="flex flex-row items-center justify-between border-b border-border/60 bg-muted/10 py-3.5">
        <CardTitle className="flex items-center gap-2 text-base font-bold tracking-tight">
          <div className="rounded-sm border border-border/60 bg-primary/10 p-1.5">
            <Briefcase className="h-4 w-4 text-primary" />
          </div>
          Upcoming Drives
        </CardTitle>
        <Button variant="ghost" size="sm" asChild className="h-7 px-2 text-xs font-semibold text-brown-800 dark:text-amber-400">
          <Link href="/admin/placements">View All</Link>
        </Button>
      </CardHeader>
      <CardContent className="p-4">
        {list.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-border/70 bg-muted/10 px-4 py-7 text-center">
            <Calendar className="h-7 w-7 text-muted-foreground/40 mb-2" />
            <p className="text-xs font-semibold text-foreground">No upcoming drives scheduled</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Create a placement drive to open student applications.
            </p>
            <Button size="sm" variant="outline" asChild className="mt-3 h-7 text-xs cursor-pointer">
              <Link href="/admin/placements">Schedule Drive</Link>
            </Button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {list.map((drive) => (
              <Link
                key={drive.id}
                href={`/admin/placements/${drive.id}`}
                className="group flex items-center justify-between gap-3 rounded-md border border-border/50 bg-muted/15 p-3 transition-all hover:border-brown-800/30 hover:bg-card-hover"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                    <span className="truncate text-sm font-bold text-foreground group-hover:text-brown-800 dark:group-hover:text-amber-400">
                      {drive.companyName}
                    </span>
                    <Badge variant="outline" className="h-4 shrink-0 rounded-sm px-1.5 text-[9px] font-bold uppercase tracking-wider">
                      {drive.status}
                    </Badge>
                  </div>
                  <p className="truncate text-xs text-muted-foreground">{drive.role}</p>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <IndianRupee className="h-3 w-3" />
                      {drive.ctc}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {new Date(drive.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}
                    </span>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <span className="font-mono text-sm font-bold tabular-nums text-foreground">{drive.applicantCount}</span>
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground">applicants</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export function RecentStudentsSnapshot({ students }: { students?: AdminDashboardData["recentStudents"] }) {
  const list = students || []

  return (
    <Card className="overflow-hidden border-border/50 bg-card py-0 gap-0">
      <CardHeader className="flex flex-row items-center justify-between border-b border-border/60 bg-muted/10 py-3.5">
        <CardTitle className="flex items-center gap-2 text-base font-bold tracking-tight">
          <div className="rounded-sm border border-border/60 bg-primary/10 p-1.5">
            <GraduationCap className="h-4 w-4 text-primary" />
          </div>
          Student Registry
        </CardTitle>
        <Button variant="ghost" size="sm" asChild className="h-7 px-2 text-xs font-semibold text-brown-800 dark:text-amber-400">
          <Link href="/admin/students">Open Directory</Link>
        </Button>
      </CardHeader>
      <CardContent className="p-4">
        {list.length === 0 ? (
          <div className="py-6 text-center text-xs text-muted-foreground">
            No student profiles registered yet.
          </div>
        ) : (
          <div className="divide-y divide-border/40">
            {list.map((student) => (
              <Link
                key={student.id}
                href={`/admin/students/${student.id}/profile`}
                className="group flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0 hover:opacity-90"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-foreground group-hover:text-brown-800 dark:group-hover:text-amber-400">
                    {student.name}
                  </p>
                  <p className="truncate font-mono text-[11px] text-muted-foreground">
                    {student.branch}
                    {student.admissionId ? ` · ${student.admissionId}` : ""}
                  </p>
                </div>
                <Badge
                  variant="outline"
                  className={cn(
                    "shrink-0 gap-1 rounded-sm px-1.5 py-0.5 text-[10px] font-semibold",
                    student.isProfileLocked
                      ? "border-emerald-600/20 bg-emerald-600/10 text-emerald-700 dark:text-emerald-400"
                      : "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400"
                  )}
                >
                  {student.isProfileLocked ? <Lock className="h-2.5 w-2.5" /> : <Unlock className="h-2.5 w-2.5" />}
                  {student.isProfileLocked ? "Verified" : "Open"}
                </Badge>
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
