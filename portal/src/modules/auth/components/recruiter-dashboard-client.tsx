"use client"

import { useCallback, useEffect, useState } from "react"
import { api } from "@/lib/api"
import { useRealtime } from "@/contexts/ably-context"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Calendar, Users, Clock, ArrowRight, CheckCircle2, GraduationCap } from "lucide-react"
import { Button } from"@/components/ui/button"
import Link from "next/link"
import { format } from "date-fns"
import { PageHeader } from "@/components/layout/page-header"
import { Heading } from "@/components/ui/heading"
import { LoadingGrid } from "@/components/ui/loading-states"
import {
  CustomizeDashboardDialog,
  useDashboardPreferences,
  type DashboardWidgetOption,
} from "@/components/layout/dashboard/customize-dashboard-dialog"

const TRAINER_WIDGETS: DashboardWidgetOption[] = [
  { id: "stats", label: "Key Metrics Strip", description: "Assigned groups, sessions, and enrolled student counts." },
  { id: "schedule", label: "Upcoming Schedule", description: "Your next scheduled sessions with attendance shortcuts." },
  { id: "groups", label: "My Groups", description: "Cohorts you are currently assigned to train." },
]
const TRAINER_WIDGET_IDS = TRAINER_WIDGETS.map((w) => w.id)

interface DashboardData {
 assignments: any[]
 upcomingSessions: any[]
 recentSessions: any[]
}

function getSessionGroup(session: any) {
 return session?.group ?? session?.sessionGroups?.[0] ?? null
}

export default function TrainerDashboardPage() {
 const [data, setData] = useState<DashboardData | null>(null)
 const [loading, setLoading] = useState(true)
 const [error, setError] = useState("")
 const { client: ablyClient } = useRealtime()
 const prefs = useDashboardPreferences(TRAINER_WIDGET_IDS)

 const fetchData = useCallback(async (silent = false) => {
 try {
 if (!silent) {
 setLoading(true)
 setError("")
 }
 const response = await api.get("/training/dashboard/trainer", { fresh: silent })
 setData(response)
 } catch (err: any) {
 if (!silent) setError(err.message || "Failed to load dashboard")
 } finally {
 if (!silent) setLoading(false)
 }
 }, [])

 useEffect(() => {
 fetchData()
 }, [fetchData])

 useEffect(() => {
 if (!ablyClient) return
 const channel = ablyClient.channels.get("admin_updates")
 const onLiveUpdate = () => {
 void fetchData(true)
 }
 channel.subscribe(onLiveUpdate)
 return () => {
 channel.unsubscribe(onLiveUpdate)
 }
 }, [ablyClient, fetchData])

 if (loading) {
 return (
    <div className="space-y-4">
      <PageHeader title="Trainer Dashboard" className="mb-4" />
      <LoadingGrid items={4} />
    </div>
 )
 }

 if (error) {
 return (
 <div className="rounded-md border border-destructive/20 bg-destructive/5 p-6 text-center">
 <p className="text-sm text-destructive">Failed to load trainer dashboard: {error}</p>
 <Button className="mt-4" variant="outline" onClick={() => fetchData(false)}>
 Retry
 </Button>
 </div>
 )
 }

 if (!data) return null

 const totalStudents = data.assignments.reduce(
 (sum: number, a: any) => sum + (a?.group?._count?.students || 0),
 0
 )

 const visibleOrderedIds = prefs.order.filter((id) => prefs.isVisible(id))

 const renderTrainerWidget = (id: string) => {
   if (id === "stats") {
     return (
       <div key="stats" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
         <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
           <div>
             <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Assigned Groups</p>
             <p className="text-xl font-bold font-display tabular-nums mt-0.5">{data.assignments.length}</p>
           </div>
           <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-brown-800/10 text-brown-800 dark:text-amber-400">
             <Users className="h-4 w-4" />
           </div>
         </div>
         <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
           <div>
             <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Upcoming Sessions</p>
             <p className="text-xl font-bold font-display tabular-nums mt-0.5">{data.upcomingSessions.length}</p>
           </div>
           <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-amber-500/10 text-amber-700 dark:text-amber-400">
             <Calendar className="h-4 w-4" />
           </div>
         </div>
         <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
           <div>
             <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Enrolled Students</p>
             <p className="text-xl font-bold font-display tabular-nums mt-0.5">{totalStudents}</p>
           </div>
           <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-brown-800/10 text-brown-800 dark:text-amber-400">
             <GraduationCap className="h-4 w-4" />
           </div>
         </div>
         <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
           <div>
             <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Recent Sessions</p>
             <p className="text-xl font-bold font-display tabular-nums mt-0.5">{data.recentSessions?.length || 0}</p>
           </div>
           <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-success/10 text-success">
             <CheckCircle2 className="h-4 w-4" />
           </div>
         </div>
       </div>
     )
   }

   if (id === "schedule") {
     return (
       <Card key="schedule" className="border-border/50 bg-card overflow-hidden py-0 gap-0">
         <CardHeader className="border-b border-border/50 bg-muted/10 py-4">
           <CardTitle>Upcoming Schedule</CardTitle>
           <CardDescription>Your next scheduled sessions.</CardDescription>
         </CardHeader>
         <CardContent className="p-6">
           {data.upcomingSessions.length === 0 ? (
             <p className="text-sm text-muted-foreground">No upcoming sessions scheduled.</p>
           ) : (
             <div className="space-y-4">
               {data.upcomingSessions.map((session: any) => {
                 const group = getSessionGroup(session)
                 return (
                   <div key={session.id} className="premium-muted flex items-start space-x-4 rounded-md border border-border/50 p-4 transition-all duration-300 hover:bg-card-hover hover:border-primary/30">
                     <div className="min-w-0 flex-1 space-y-2">
                       <div className="flex flex-wrap items-center justify-between gap-2">
                         <p className="text-sm font-bold text-foreground leading-snug">{session.title}</p>
                         <Badge variant="outline" className="shrink-0 text-[9px] font-bold uppercase tracking-widest">{session.type}</Badge>
                       </div>
                       <div className="flex items-center text-[10px] font-bold text-primary/70 gap-2 uppercase tracking-tight">
                         <Clock className="h-3.5 w-3.5 shrink-0" />
                         {format(new Date(session.date), "PPP p")}
                       </div>
                       <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                         <div className="min-w-0 text-[11px] font-medium text-muted-foreground flex items-center gap-1">
                           <Users className="h-3 w-3 shrink-0" />
                           <span className="truncate">Group: {group ? `${group.name} (${group.branch})` : "Unassigned"}</span>
                         </div>
                         {group && (
                           <Button size="sm" variant="outline" asChild className="h-7 shrink-0 px-2.5 text-[10px] font-bold uppercase tracking-wider">
                             <Link href={`/trainer/attendance/${session.id}`}>Take Attendance</Link>
                           </Button>
                         )}
                       </div>
                     </div>
                   </div>
                 )
               })}
             </div>
           )}
           <Button variant="link" className="mt-4 px-0 text-primary font-bold uppercase tracking-widest text-[10px]" asChild>
             <Link href="/trainer/schedule">View full schedule <ArrowRight className="ml-1 h-3.5 w-3.5" /></Link>
           </Button>
         </CardContent>
       </Card>
     )
   }

   if (id === "groups") {
     return (
       <Card key="groups" className="border-border/50 bg-card overflow-hidden py-0 gap-0">
         <CardHeader className="border-b border-border/50 bg-muted/10 py-4">
           <CardTitle>My Groups</CardTitle>
           <CardDescription>Cohorts you are training.</CardDescription>
         </CardHeader>
         <CardContent className="p-6">
           {data.assignments.length === 0 ? (
             <p className="text-sm text-muted-foreground">No groups assigned yet.</p>
           ) : (
             <div className="space-y-4">
               {data.assignments.map((assignment: any) => (
                 <div key={assignment.id} className="premium-muted flex flex-wrap items-center justify-between gap-3 rounded-md border border-border/50 p-4 transition-all duration-300 hover:bg-card-hover hover:border-primary/30">
                   <div className="min-w-0">
                     <p className="font-bold text-sm text-foreground truncate">{assignment.group.name}</p>
                     <div className="flex flex-wrap items-center gap-2 mt-1">
                       <Badge variant="outline" className="text-[10px] font-bold uppercase tracking-widest">{assignment.type}</Badge>
                       <p className="text-[11px] text-muted-foreground">
                         {assignment.group.branch} {assignment.group.year}
                       </p>
                     </div>
                   </div>
                   <Badge className="shrink-0 bg-primary/10 text-primary border-primary/20 text-[10px] font-bold uppercase tracking-widest">
                     {assignment.group._count.students} Students
                   </Badge>
                 </div>
               ))}
             </div>
           )}
           <Button variant="link" className="mt-4 px-0 text-primary font-bold uppercase tracking-widest text-[10px]" asChild>
             <Link href="/trainer/groups">View all groups <ArrowRight className="ml-1 h-3.5 w-3.5" /></Link>
           </Button>
         </CardContent>
       </Card>
     )
   }

   return null
 }

 return (
 <div className="space-y-4 pb-8">
  <PageHeader
    title="Trainer Dashboard"
    className="mb-4"
    action={
      <CustomizeDashboardDialog
        widgets={TRAINER_WIDGETS}
        order={prefs.order}
        hidden={prefs.hidden}
        saving={prefs.saving}
        onSave={prefs.save}
        onReset={prefs.reset}
      />
    }
  />

  {visibleOrderedIds.length === 0 ? (
    <Card className="border-dashed border-border/70 bg-muted/15">
      <CardContent className="p-8 text-center text-xs text-muted-foreground">
        All dashboard sections are hidden. Click <strong>Customize</strong> above to turn them back on.
      </CardContent>
    </Card>
  ) : (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {visibleOrderedIds.map((id) => (
        <div key={id} className={id === "stats" ? "md:col-span-2" : "min-w-0"}>
          {renderTrainerWidget(id)}
        </div>
      ))}
    </div>
  )}
 </div>
 )
}
