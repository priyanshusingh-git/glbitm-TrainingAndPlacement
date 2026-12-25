"use client"

import { useCallback, useEffect, useState } from "react"
import { api } from "@/lib/api"
import { useRealtime } from "@/contexts/ably-context"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from"@/components/ui/card"
import { Badge } from"@/components/ui/badge"
import { Calendar, Clock, MapPin, Loader2, ArrowLeft, Video } from"lucide-react"
import { Button } from"@/components/ui/button"
import Link from"next/link"
import { format, isPast } from"date-fns"
import { cn } from"@/lib/utils"
import { Tabs, TabsContent, TabsList, TabsTrigger } from"@/components/ui/tabs"
import { useAuth } from"@/contexts/auth-context"
import { Heading } from "@/components/ui/heading"
import { PageHeader } from "@/components/layout/page-header"
import { LoadingGrid } from "@/components/ui/loading-states"

export default function TrainerSchedulePage() {
 const { user } = useAuth()
 const { client: ablyClient } = useRealtime()
 const [sessions, setSessions] = useState<any[]>([])
 const [loading, setLoading] = useState(true)
 const [error, setError] = useState("")

 const fetchSchedule = useCallback(async (silent = false) => {
 if (!user) return;
 try {
 if (!silent) {
 setLoading(true)
 setError("")
 }
 const response = await api.get("/training/dashboard/trainer", { fresh: silent })
 setSessions([...response.upcomingSessions, ...response.recentSessions])
 } catch (err: any) {
 if (!silent) setError(err.message || "Failed to load schedule")
 } finally {
 if (!silent) setLoading(false)
 }
 }, [user])

 useEffect(() => {
 fetchSchedule()
 }, [fetchSchedule])

 useEffect(() => {
 if (!ablyClient) return
 const channel = ablyClient.channels.get("admin_updates")
 const onLiveUpdate = () => {
 void fetchSchedule(true)
 }
 channel.subscribe(onLiveUpdate)
 return () => {
 channel.unsubscribe(onLiveUpdate)
 }
 }, [ablyClient, fetchSchedule])

  if (loading) {
    return (
      <div className="space-y-4">
        <PageHeader title="My Schedule" className="mb-4" />
        <LoadingGrid items={6} />
      </div>
    );
  }
 if (error) {
 return (
 <div className="rounded-md border border-destructive/20 bg-destructive/5 p-6 text-center">
 <p className="text-sm text-destructive">Failed to load schedule: {error}</p>
 <Button className="mt-4" variant="outline" onClick={() => fetchSchedule(false)}>
 Retry
 </Button>
 </div>
 )
 }

 const upcoming = sessions.filter(s => !isPast(new Date(s.date))).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
 const past = sessions.filter(s => isPast(new Date(s.date))).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

 return (
 <div className="space-y-4 pb-8">
  <PageHeader
    title="My Schedule"
    className="mb-4"
    action={
      <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs" asChild>
        <Link href="/trainer"><ArrowLeft className="h-3.5 w-3.5" /> Dashboard</Link>
      </Button>
    }
  />

 <Tabs defaultValue="upcoming" className="space-y-4">
 <div className="border-b border-border/60 pb-2.5">
 <TabsList className="h-auto min-h-0 p-0.5 gap-1">
 <TabsTrigger value="upcoming" className="px-3 text-xs font-semibold">Upcoming</TabsTrigger>
 <TabsTrigger value="past" className="px-3 text-xs font-semibold">Past</TabsTrigger>
 </TabsList>
 </div>

 <TabsContent value="upcoming" className="space-y-4">
 {upcoming.length === 0 ? (
 <p className="text-muted-foreground py-8">No upcoming sessions.</p>
 ) : (
 upcoming.map((session: any) => (
 <SessionCard key={session.id} session={session} />
 ))
 )}
 </TabsContent>

 <TabsContent value="past" className="space-y-4">
 {past.length === 0 ? (
 <p className="text-muted-foreground py-8">No past sessions.</p>
 ) : (
 past.map((session: any) => (
 <SessionCard key={session.id} session={session} isPast />
 ))
 )}
 </TabsContent>
 </Tabs>
 </div>
 )
}

function SessionCard({ session, isPast }: { session: any, isPast?: boolean }) {
 const group = session?.group ?? session?.sessionGroups?.[0] ?? null
 const canMarkAttendance = Boolean(group)

 return (
 <Card className={cn(isPast &&"opacity-75")}>
 <CardHeader className="pb-3">
    <div className="flex justify-between items-start">
      <Badge className={cn("text-[10px] font-bold uppercase tracking-widest", isPast ? "bg-muted text-muted-foreground border-muted-foreground/20" : "bg-primary/10 text-primary border-primary/20")}>{session.type}</Badge>
      <Badge variant="outline" className="text-[10px] font-bold uppercase tracking-widest border-border/60">{session.status}</Badge>
    </div>
 <CardTitle className="mt-2">{session.title}</CardTitle>
 <CardDescription>
 {group ? `${group.name} (${group.branch})` :"No group assigned"}
 </CardDescription>
 </CardHeader>
 <CardContent>
 <div className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-3">
 <div className="flex items-center gap-2">
 <Calendar className="h-4 w-4" />
 {format(new Date(session.date),"PPP")}
 </div>
 <div className="flex items-center gap-2">
 <Clock className="h-4 w-4" />
 {session.startTime ? format(new Date(session.startTime),"p") :"TBD"} ({session.duration ?? 0} min)
 </div>
 <div className="flex items-center gap-2">
 {session.mode ==="Online" ? <Video className="h-4 w-4" /> : <MapPin className="h-4 w-4" />}
 {session.mode} ({session.location || 'N/A'})
 </div>
 </div>
  <div className="mt-4 flex justify-end">
    <Button size="sm" disabled={!canMarkAttendance} asChild={canMarkAttendance} className={cn("btn-primary h-9 px-4 text-[11px] font-bold uppercase tracking-widest", !canMarkAttendance && "bg-muted text-muted-foreground/40")}>
      {canMarkAttendance ? (
        <Link href={`/trainer/attendance/${session.id}`}>
          Mark Attendance
        </Link>
      ) : (
        <span>No Group Assigned</span>
      )}
    </Button>
  </div>
 </CardContent>
 </Card>
 )
}
