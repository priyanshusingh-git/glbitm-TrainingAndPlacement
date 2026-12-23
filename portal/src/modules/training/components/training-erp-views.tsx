"use client"

import Link from "next/link"
import {
  Users,
  Clock,
  UserPlus,
  BookOpen,
  ArrowRight,
  ArrowUpRight,
  MoreHorizontal,
  Presentation,
  Pencil,
  Trash2,
  Calendar,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  Plus,
  ClipboardCheck,
  GraduationCap,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"

interface TrainingStats {
  totalGroups: number
  totalTrainers: number
  activeSessionsToday: number
  studentsInTraining: number
}

export function TrainingKpiStrip({
  stats,
  unstaffedCount,
  onNavigateTab,
}: {
  stats: TrainingStats
  unstaffedCount: number
  onNavigateTab: (tab: string) => void
}) {
  const kpis = [
    {
      label: "Total Cohorts",
      value: stats.totalGroups,
      sub: unstaffedCount > 0 ? `${unstaffedCount} awaiting trainers` : "All cohorts staffed",
      icon: Users,
      toneClass: "tone-brown",
      action: () => onNavigateTab("groups"),
      actionLabel: "View Cohorts",
    },
    {
      label: "Sessions Today",
      value: stats.activeSessionsToday,
      sub: "Scheduled live & offline",
      icon: Clock,
      toneClass: "tone-amber",
      action: () => onNavigateTab("sessions"),
      actionLabel: "Timetable",
    },
    {
      label: "Active Trainers",
      value: stats.totalTrainers,
      sub: "Technical, Aptitude & Verbal",
      icon: UserPlus,
      toneClass: "tone-brown-light",
      href: "/admin/trainers",
      actionLabel: "Faculty",
    },
    {
      label: "Students Enrolled",
      value: stats.studentsInTraining,
      sub: "Assigned to CDC cohorts",
      icon: BookOpen,
      toneClass: "tone-success",
      href: "/admin/students",
      actionLabel: "Registry",
    },
  ]

  return (
    <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
      {kpis.map((item) => {
        const Icon = item.icon
        const content = (
          <div className="group flex items-center justify-between gap-3 rounded-md border border-border/60 bg-card px-3.5 py-2.5 shadow-xs transition-all hover:border-brown-800/30 hover:bg-card-hover">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className={cn(item.toneClass, "flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border")}>
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  {item.label}
                </p>
                <p className="truncate text-[11px] text-muted-foreground/80">{item.sub}</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="font-display text-xl font-bold tracking-tight text-foreground tabular-nums">
                {item.value}
              </span>
              <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brown-800 dark:group-hover:text-amber-400" />
            </div>
          </div>
        )

        if (item.href) {
          return (
            <Link key={item.label} href={item.href} className="block">
              {content}
            </Link>
          )
        }

        return (
          <button
            key={item.label}
            type="button"
            onClick={item.action}
            className="block w-full text-left cursor-pointer"
          >
            {content}
          </button>
        )
      })}
    </div>
  )
}

export function CohortCoverageMatrix({
  groups,
  onOpenGroup,
  onAssignTrainer,
  onViewAllGroups,
}: {
  groups: any[]
  onOpenGroup: (id: string) => void
  onAssignTrainer: (id: string) => void
  onViewAllGroups: () => void
}) {
  const prioritized = [...groups]
    .sort((a, b) => (a.trainers?.length || 0) - (b.trainers?.length || 0))
    .slice(0, 6)

  return (
    <Card className="overflow-hidden border-border/60 bg-card py-0 gap-0">
      <CardHeader className="flex flex-row items-center justify-between border-b border-border/60 bg-muted/10 pt-5 pb-3.5">
        <CardTitle className="flex items-center gap-2 text-base font-bold tracking-tight">
          <div className="rounded-sm border border-border/60 bg-primary/10 p-1.5">
            <Users className="h-4 w-4 text-primary" />
          </div>
          Cohort Staffing &amp; Readiness
        </CardTitle>
        <Button
          variant="ghost"
          size="sm"
          onClick={onViewAllGroups}
          className="h-7 px-2 text-xs font-semibold text-brown-800 dark:text-amber-400 cursor-pointer"
        >
          All Cohorts
        </Button>
      </CardHeader>
      <CardContent className="p-0">
        {prioritized.length === 0 ? (
          <div className="py-10 text-center text-xs text-muted-foreground">
            No training cohorts created yet.
          </div>
        ) : (
          <div className="divide-y divide-border/50">
            {prioritized.map((g) => {
              const trainerCount = g.trainers?.length || 0
              const studentCount = g._count?.students || 0
              const needsTrainer = trainerCount === 0

              return (
                <div
                  key={g.id}
                  className="flex flex-col gap-3 p-4 transition-colors hover:bg-muted/20 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenGroup(g.id)}
                        className="truncate text-sm font-bold text-foreground hover:text-brown-800 dark:hover:text-amber-400 cursor-pointer"
                      >
                        {g.name} · {g.branch === "ALL" ? "All Branches" : g.branch}
                      </button>
                      {g.year && (
                        <Badge variant="outline" className="h-5 rounded-sm px-1.5 font-mono text-[10px]">
                          {g.year}
                        </Badge>
                      )}
                      <Badge
                        variant="outline"
                        className={cn(
                          "h-5 gap-1 rounded-sm px-1.5 text-[10px] font-semibold",
                          needsTrainer
                            ? "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400"
                            : "border-emerald-600/20 bg-emerald-600/10 text-emerald-700 dark:text-emerald-400"
                        )}
                      >
                        {needsTrainer ? (
                          <AlertTriangle className="h-2.5 w-2.5" />
                        ) : (
                          <CheckCircle2 className="h-2.5 w-2.5" />
                        )}
                        {needsTrainer ? "Needs Trainer" : `${trainerCount} Assigned`}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {studentCount} {studentCount === 1 ? "student" : "students"} enrolled
                      {trainerCount > 0 &&
                        ` · ${g.trainers.map((t: any) => `${t.type}: ${t.trainer?.name?.split(" ")[0] || "Trainer"}`).join(", ")}`}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {needsTrainer && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onAssignTrainer(g.id)}
                        className="h-8 text-xs font-semibold cursor-pointer"
                      >
                        <UserPlus className="mr-1.5 h-3.5 w-3.5" />
                        Assign
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => onOpenGroup(g.id)}
                      className="h-8 px-2.5 text-xs font-semibold cursor-pointer"
                    >
                      Manage
                      <ArrowRight className="ml-1 h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export function SessionsOverviewCard({
  sessions,
  onScheduleSession,
  onViewAllSessions,
}: {
  sessions: any[]
  onScheduleSession: () => void
  onViewAllSessions: () => void
}) {
  const recent = (sessions || []).slice(0, 5)

  return (
    <Card className="overflow-hidden border-border/60 bg-card py-0 gap-0">
      <CardHeader className="flex flex-row items-center justify-between border-b border-border/60 bg-muted/10 pt-5 pb-3.5">
        <CardTitle className="flex items-center gap-2 text-base font-bold tracking-tight">
          <div className="rounded-sm border border-border/60 bg-primary/10 p-1.5">
            <Calendar className="h-4 w-4 text-primary" />
          </div>
          Training Schedule
        </CardTitle>
        <div className="flex items-center gap-1">
          <Button
            size="sm"
            variant="outline"
            onClick={onScheduleSession}
            className="h-7 px-2 text-xs font-semibold cursor-pointer"
          >
            <Plus className="mr-1 h-3 w-3" />
            Schedule
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={onViewAllSessions}
            className="h-7 px-2 text-xs font-semibold text-brown-800 dark:text-amber-400 cursor-pointer"
          >
            All
          </Button>
        </div>
      </CardHeader>
      <CardContent className="p-4">
        {recent.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-border/70 bg-muted/10 px-4 py-8 text-center">
            <Clock className="h-7 w-7 text-muted-foreground/40 mb-2" />
            <p className="text-xs font-semibold text-foreground">No sessions scheduled</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Schedule a technical, aptitude, or verbal session for any cohort.
            </p>
            <Button size="sm" variant="outline" onClick={onScheduleSession} className="mt-3 h-7 text-xs cursor-pointer">
              Schedule First Session
            </Button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {recent.map((s) => (
              <div
                key={s.id}
                className="flex items-start justify-between gap-3 rounded-md border border-border/50 bg-muted/15 p-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-bold text-foreground">{s.title}</span>
                    <Badge variant="outline" className="h-4 rounded-sm px-1.5 text-[9px] font-bold uppercase">
                      {s.type}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                    {s.group?.name && (
                      <span className="font-medium text-foreground/80">
                        {s.group.name} {s.group.branch ? `(${s.group.branch})` : ""}
                      </span>
                    )}
                    {s.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {s.location}
                      </span>
                    )}
                  </div>
                </div>
                <div className="shrink-0 text-right font-mono text-[11px] text-muted-foreground">
                  {s.date
                    ? new Date(s.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })
                    : "TBD"}
                  {s.duration && <p className="text-[10px]">{s.duration}m</p>}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export function CohortCard({
  group,
  showMasterName = false,
  onOpen,
  onEdit,
  onAssignTrainer,
  onEnrollStudents,
  onDelete,
}: {
  group: any
  showMasterName?: boolean
  onOpen: () => void
  onEdit: () => void
  onAssignTrainer: () => void
  onEnrollStudents: () => void
  onDelete: () => void
}) {
  const trainerCount = group.trainers?.length || 0
  const studentCount = group._count?.students || 0

  return (
    <Card className="premium-muted group relative flex flex-col overflow-hidden rounded-md border border-border/60 transition-all duration-200 hover:border-brown-800/30 hover:bg-card-hover hover:shadow-md">
      <CardHeader className="pb-3 pt-5">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-brown-800" />
              <span className="text-xs font-semibold uppercase tracking-wider text-brown-800/80 dark:text-amber-400">
                {group.branch === "ALL" ? "Universal Scope" : `${group.branch} Branch`}
                {group.year ? ` · ${group.year}` : ""}
              </span>
            </div>
            <CardTitle className="truncate font-display text-xl font-bold tracking-tight text-foreground">
              {showMasterName ? group.name : group.branch === "ALL" ? "All Branches" : group.branch}
            </CardTitle>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0 rounded-sm hover:bg-brown-800/10 cursor-pointer">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48 rounded-md border-border p-1.5 shadow-md">
              <DropdownMenuLabel className="px-2 py-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Cohort Actions
              </DropdownMenuLabel>
              <DropdownMenuItem onClick={onOpen} className="cursor-pointer rounded-sm py-2 text-xs font-semibold">
                <Presentation className="mr-2 h-3.5 w-3.5 text-brown-800" /> Command View
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onEdit} className="cursor-pointer rounded-sm py-2 text-xs font-semibold">
                <Pencil className="mr-2 h-3.5 w-3.5" /> Edit Details
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onAssignTrainer} className="cursor-pointer rounded-sm py-2 text-xs font-semibold">
                <UserPlus className="mr-2 h-3.5 w-3.5" /> Assign Trainer
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onEnrollStudents} className="cursor-pointer rounded-sm py-2 text-xs font-semibold">
                <GraduationCap className="mr-2 h-3.5 w-3.5" /> Enroll Students
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={onDelete}
                className="cursor-pointer rounded-sm py-2 text-xs font-semibold text-destructive focus:bg-destructive/10 focus:text-destructive"
              >
                <Trash2 className="mr-2 h-3.5 w-3.5" /> Delete Cohort
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="mt-2 flex items-center gap-3 text-xs font-semibold text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5" />
            {studentCount} Enrolled
          </span>
          <Badge
            variant="outline"
            className={cn(
              "h-5 rounded-sm px-1.5 text-[10px] font-semibold",
              trainerCount === 0
                ? "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400"
                : "border-emerald-600/20 bg-emerald-600/10 text-emerald-700 dark:text-emerald-400"
            )}
          >
            {trainerCount === 0 ? "Needs Trainers" : `${trainerCount} Trainers`}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="flex-1 space-y-4 pt-0">
        {group.description && (
          <p className="line-clamp-2 text-xs text-muted-foreground">{group.description}</p>
        )}

        <div className="space-y-2 border-t border-border/50 pt-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Assigned Faculty
            </span>
            <button
              type="button"
              onClick={onAssignTrainer}
              className="text-[11px] font-semibold text-brown-800 hover:underline dark:text-amber-400 cursor-pointer"
            >
              + Assign
            </button>
          </div>
          {trainerCount === 0 ? (
            <div className="flex items-center justify-center gap-2 rounded-sm border border-dashed border-border/60 bg-muted/30 py-3 text-xs text-muted-foreground">
              <UserPlus className="h-3.5 w-3.5 opacity-50" />
              <span>Awaiting Trainers</span>
            </div>
          ) : (
            <div className="space-y-1.5">
              {group.trainers.slice(0, 3).map((t: any) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between rounded-sm border border-border/50 bg-background/60 px-2.5 py-1.5 text-xs"
                >
                  <span className="font-semibold text-foreground/80">{t.type}</span>
                  <span className="truncate max-w-[130px] font-medium text-brown-800 dark:text-amber-400">
                    {t.trainer?.name || "Instructor"}
                  </span>
                </div>
              ))}
              {trainerCount > 3 && (
                <p className="text-center text-[11px] text-muted-foreground">
                  +{trainerCount - 3} more assigned
                </p>
              )}
            </div>
          )}
        </div>
      </CardContent>

      <div className="p-4 pt-0">
        <Button
          onClick={onOpen}
          className="group/cta h-9 w-full rounded-sm border border-brown-800/20 bg-brown-800/10 text-xs font-bold text-brown-900 hover:bg-brown-900 hover:text-brown-50 dark:text-amber-400 dark:hover:bg-amber-500 dark:hover:text-brown-950 transition-all cursor-pointer"
        >
          Open Cohort Workspace
          <ArrowRight className="ml-1.5 h-3.5 w-3.5 transition-transform group-hover/cta:translate-x-0.5" />
        </Button>
      </div>
    </Card>
  )
}

export function CohortErpTable({
  groups,
  onOpen,
  onEdit,
  onAssignTrainer,
  onEnrollStudents,
  onDelete,
}: {
  groups: any[]
  onOpen: (id: string) => void
  onEdit: (group: any) => void
  onAssignTrainer: (id: string) => void
  onEnrollStudents: (id: string) => void
  onDelete: (group: any) => void
}) {
  return (
    <Card className="overflow-hidden border-border/60 bg-card py-0 gap-0">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader className="bg-muted/30">
            <TableRow>
              <TableHead className="text-[11px] font-bold uppercase tracking-wider">Cohort</TableHead>
              <TableHead className="text-[11px] font-bold uppercase tracking-wider">Branch</TableHead>
              <TableHead className="text-[11px] font-bold uppercase tracking-wider">Batch</TableHead>
              <TableHead className="text-[11px] font-bold uppercase tracking-wider">Enrolled</TableHead>
              <TableHead className="text-[11px] font-bold uppercase tracking-wider">Assigned Trainers</TableHead>
              <TableHead className="text-right text-[11px] font-bold uppercase tracking-wider">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {groups.map((g) => (
              <TableRow key={g.id} className="hover:bg-muted/20">
                <TableCell className="font-semibold text-foreground">
                  <button
                    type="button"
                    onClick={() => onOpen(g.id)}
                    className="text-left hover:text-brown-800 dark:hover:text-amber-400 cursor-pointer"
                  >
                    {g.name}
                  </button>
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className="rounded-sm font-mono text-[11px]">
                    {g.branch === "ALL" ? "All Branches" : g.branch}
                  </Badge>
                </TableCell>
                <TableCell className="font-mono text-xs text-muted-foreground">
                  {g.year || "—"}
                </TableCell>
                <TableCell className="font-mono text-xs font-semibold tabular-nums">
                  {g._count?.students || 0}
                </TableCell>
                <TableCell>
                  {g.trainers?.length ? (
                    <div className="flex flex-wrap gap-1">
                      {g.trainers.map((t: any) => (
                        <Badge key={t.id} variant="secondary" className="rounded-sm text-[10px] font-medium">
                          {t.type}: {t.trainer?.name?.split(" ")[0]}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <span className="text-xs font-medium text-amber-700 dark:text-amber-400">Unassigned</span>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <div className="inline-flex items-center gap-1">
                    <Button size="sm" variant="outline" onClick={() => onOpen(g.id)} className="h-7 px-2.5 text-xs cursor-pointer">
                      Open
                    </Button>
                    <Button size="sm" variant="ghost" title="Assign Trainer" onClick={() => onAssignTrainer(g.id)} className="h-7 px-2 text-xs cursor-pointer">
                      <UserPlus className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="sm" variant="ghost" title="Enroll Students" onClick={() => onEnrollStudents(g.id)} className="h-7 px-2 text-xs cursor-pointer">
                      <GraduationCap className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="sm" variant="ghost" title="Edit Cohort" onClick={() => onEdit(g)} className="h-7 px-2 text-xs cursor-pointer">
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      title="Delete Cohort"
                      onClick={() => onDelete(g)}
                      className="h-7 px-2 text-xs text-destructive hover:text-destructive cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </Card>
  )
}

export function WeeklyTimetableGrid({
  sessions,
  weekdays,
  onMarkAttendance,
  onScheduleRegular,
}: {
  sessions: any[]
  weekdays: readonly { id: number; short: string; label: string }[]
  onMarkAttendance: (session: any) => void
  onScheduleRegular: () => void
}) {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      {weekdays.map((day) => {
        const daySessions = sessions
          .filter((s) => s.date && new Date(s.date).getDay() === day.id)
          .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())

        return (
          <Card key={day.id} className="flex flex-col overflow-hidden border-border/60 bg-card">
            <CardHeader className="flex flex-row items-center justify-between border-b border-border/50 bg-muted/25 px-3 py-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                {day.label}
              </span>
              <Badge variant="outline" className="h-5 rounded-sm px-1.5 font-mono text-[10px]">
                {daySessions.length}
              </Badge>
            </CardHeader>
            <CardContent className="flex-1 space-y-2 p-2.5">
              {daySessions.length === 0 ? (
                <div className="flex h-28 flex-col items-center justify-center rounded-sm border border-dashed border-border/50 bg-muted/10 p-3 text-center">
                  <span className="text-[11px] text-muted-foreground">No classes</span>
                  <button
                    type="button"
                    onClick={onScheduleRegular}
                    className="mt-1 text-[11px] font-semibold text-brown-800 hover:underline dark:text-amber-400 cursor-pointer"
                  >
                    + Add Slot
                  </button>
                </div>
              ) : (
                daySessions.map((s) => (
                  <div
                    key={s.id}
                    className="space-y-1.5 rounded-sm border border-border/60 bg-muted/15 p-2.5 transition-colors hover:border-brown-800/30"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <Badge variant="outline" className="h-4 rounded-sm px-1 text-[9px] font-bold uppercase">
                        {s.type}
                      </Badge>
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {s.startTime
                          ? new Date(s.startTime).toLocaleTimeString("en-IN", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : s.date
                          ? new Date(s.date).toLocaleDateString("en-IN", {
                              day: "2-digit",
                              month: "short",
                            })
                          : "TBD"}
                      </span>
                    </div>
                    <p className="line-clamp-2 text-xs font-bold leading-snug text-foreground">
                      {s.title}
                    </p>
                    <div className="space-y-0.5 text-[11px] text-muted-foreground">
                      {s.group?.name && (
                        <p className="truncate font-medium text-foreground/80">
                          {s.group.name} · {s.group.branch}
                        </p>
                      )}
                      {s.trainer?.name && <p className="truncate">{s.trainer.name}</p>}
                      {s.location && (
                        <p className="inline-flex items-center gap-1 truncate">
                          <MapPin className="h-2.5 w-2.5 shrink-0" />
                          {s.location}
                        </p>
                      )}
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => onMarkAttendance(s)}
                      className="mt-1 h-7 w-full gap-1 text-[11px] font-semibold cursor-pointer"
                    >
                      <ClipboardCheck className="h-3 w-3" />
                      Attendance
                    </Button>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
