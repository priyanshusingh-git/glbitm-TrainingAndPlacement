"use client"

import { useEffect, useState } from "react"
import { api } from "@/lib/api"
import { cn } from "@/lib/utils"
import { format } from "date-fns"
import { PageHeader } from "@/components/layout/page-header"
import { Heading } from "@/components/ui/heading"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { LoadingGrid, LoadingTable } from "@/components/ui/loading-states"
import { EmptyState } from "@/components/ui/empty-state"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"
import {
  BriefcaseBusiness, Building2, Calendar, MapPin, SearchX,
  IndianRupee, Users, Clock, CheckCircle2, Award, UserCheck, Download, Search
} from "lucide-react"
import { Input } from "@/components/ui/input"
import { exportToCSV } from "@/lib/export-utils"
import { useRealtime } from "@/contexts/ably-context"

interface DashboardData {
  company: {
    id: string
    name: string
    industry?: string
    status: string
  } | null
  stats: {
    totalDrives: number
    ongoingDrives: number
    completedDrives: number
    totalShortlisted: number
  }
  activeDrives: Array<{
    id: string
    role: string
    ctc?: string
    location?: string
    date: string
    status: string
    _count: { applications: number }
  }>
  shortlistedCandidates: Array<{
    id: string
    status: string
    appliedAt: string
    student: {
      user: { name: string; email: string }
      branch: string
      rollNo: string
    }
    drive: { role: string }
  }>
}

import { DriveOperationsDrawer } from "@/modules/applications/components/drive-operations-drawer"
import { RecruiterSlotsFeedbackPanel } from "@/modules/recruiter/components/recruiter-slots-feedback-panel"
import {
  CustomizeDashboardDialog,
  useDashboardPreferences,
  type DashboardWidgetOption,
} from "@/components/layout/dashboard/customize-dashboard-dialog"

const RECRUITER_WIDGETS: DashboardWidgetOption[] = [
  { id: "stats", label: "Recruitment Metrics", description: "Total, ongoing, completed drives, and shortlisted counts." },
  { id: "drives_tabs", label: "Drives & Shortlists", description: "Active campus drives and recent shortlisted candidates." },
  { id: "slots_feedback", label: "Slots & Feedback", description: "Schedule slot requests and hiring feedback panel." },
]
const RECRUITER_WIDGET_IDS = RECRUITER_WIDGETS.map((w) => w.id)

function getInitials(name: string) {
  return name.split(" ").map(n => n[0]).join("").substring(0, 2).toUpperCase()
}

export default function RecruiterDashboardClient() {
  const { toast } = useToast()
  const { client: ablyClient } = useRealtime()
  const prefs = useDashboardPreferences(RECRUITER_WIDGET_IDS)
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [candidateSearch, setCandidateSearch] = useState("")

  // Drive Operations Drawer State
  const [activeDrive, setActiveDrive] = useState<any | null>(null)
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)

  useEffect(() => {
    fetchData()
  }, [])

  useEffect(() => {
    if (!ablyClient) return
    const updatesChannel = ablyClient.channels.get("admin_updates")
    const placementsChannel = ablyClient.channels.get("placements_updates")
    const onLiveUpdate = () => {
      void fetchData(true)
    }
    updatesChannel.subscribe(onLiveUpdate)
    placementsChannel.subscribe(onLiveUpdate)
    return () => {
      updatesChannel.unsubscribe(onLiveUpdate)
      placementsChannel.unsubscribe(onLiveUpdate)
    }
  }, [ablyClient])

  const fetchData = async (silent = false) => {
    try {
      if (!silent) setLoading(true)
      const res = await api.get("/recruiter/dashboard", { fresh: silent })
      setData(res)
    } catch (error) {
      if (!silent) {
        toast({ title: "Error", description: "Failed to load dashboard data.", variant: "destructive" })
      }
    } finally {
      if (!silent) setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <PageHeader title="Company Dashboard" className="mb-4" />
        <LoadingGrid items={4} />
      </div>
    )
  }

  if (!data?.company) {
    return (
      <div className="space-y-4">
        <PageHeader title="Recruiter Dashboard" className="mb-4" />
        <Card className="border-border/60">
          <CardContent className="flex flex-col items-center justify-center p-12 text-center">
            <div className="rounded-md bg-amber-500/10 p-4 mb-4">
              <SearchX className="h-8 w-8 text-amber-600" />
            </div>
            <Heading variant="section-title" className="mb-2">No Company Linked</Heading>
            <p className="max-w-md text-sm text-muted-foreground">
              Your account has not been linked to a specific company profile yet. 
              Please contact the placement cell admin to link your email ({data?.company !== undefined ? 'verified' : 'pending'}) to your organization.
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  const visibleOrderedIds = prefs.order.filter((id) => prefs.isVisible(id))

  return (
    <div className="space-y-4 pb-8">
      <PageHeader
        title={data.company.name}
        className="mb-4"
        action={
          <CustomizeDashboardDialog
            widgets={RECRUITER_WIDGETS}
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
        <div className="flex flex-col gap-4">
          {visibleOrderedIds.map((widgetId) => {
            if (widgetId === "stats") {
              return (
                <div key="stats" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Total Drives</p>
                      <p className="text-xl font-bold font-display tabular-nums mt-0.5">{data.stats.totalDrives}</p>
                    </div>
                    <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-brown-800/10 text-brown-800 dark:text-amber-400">
                      <BriefcaseBusiness className="h-4 w-4" />
                    </div>
                  </div>
                  <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Ongoing Drives</p>
                      <p className="text-xl font-bold font-display tabular-nums mt-0.5">{data.stats.ongoingDrives}</p>
                    </div>
                    <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-amber-500/10 text-amber-700 dark:text-amber-400">
                      <Clock className="h-4 w-4" />
                    </div>
                  </div>
                  <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Completed Drives</p>
                      <p className="text-xl font-bold font-display tabular-nums mt-0.5">{data.stats.completedDrives}</p>
                    </div>
                    <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-success/10 text-success">
                      <CheckCircle2 className="h-4 w-4" />
                    </div>
                  </div>
                  <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Shortlisted</p>
                      <p className="text-xl font-bold font-display tabular-nums mt-0.5">{data.stats.totalShortlisted}</p>
                    </div>
                    <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-brown-800/10 text-brown-800 dark:text-amber-400">
                      <UserCheck className="h-4 w-4" />
                    </div>
                  </div>
                </div>
              )
            }
            if (widgetId === "drives_tabs") {
              return (
                <Tabs key="drives_tabs" defaultValue="drives" className="space-y-4">
        <div className="border-b border-border/60 pb-2.5">
          <TabsList className="grid w-full grid-cols-2 sm:inline-flex sm:w-auto h-auto min-h-0 p-0.5 gap-1">
            <TabsTrigger value="drives" className="truncate px-3 text-xs font-semibold">Active Drives ({data.activeDrives.length})</TabsTrigger>
            <TabsTrigger value="candidates" className="truncate px-3 text-xs font-semibold">Recent Shortlists ({data.shortlistedCandidates.length})</TabsTrigger>
          </TabsList>
        </div>
        
        <TabsContent value="drives" className="space-y-4 m-0">
          {data.activeDrives.length === 0 ? (
            <EmptyState
              icon={BriefcaseBusiness}
              title="No active drives"
              description="You have no scheduled or ongoing placement drives right now."
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {data.activeDrives.map(drive => (
                <Card key={drive.id} className="border-border/70 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between">
                  <div>
                    <CardHeader className="pb-3 border-b border-border/40 bg-muted/10">
                      <div className="flex items-start justify-between gap-2">
                        <CardTitle className="text-base font-bold font-display">{drive.role}</CardTitle>
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-[10px] font-bold uppercase tracking-wider",
                            drive.status === 'ongoing'
                              ? "border-success/30 bg-success/10 text-success font-bold animate-pulse"
                              : "border-brown-800/30 bg-brown-800/10 text-brown-800"
                          )}
                        >
                          {drive.status}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3 pt-3 text-xs">
                      <div className="flex flex-col gap-2 text-muted-foreground">
                        <span className="flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-brown-800" />
                          {format(new Date(drive.date), 'dd MMM yyyy, h:mm a')}
                        </span>
                        {drive.location && (
                          <span className="flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5" />
                            {drive.location}
                          </span>
                        )}
                        {drive.ctc && (
                          <span className="flex items-center gap-1.5 font-bold text-foreground bg-amber-500/10 text-amber-800 px-2 py-0.5 rounded-sm border border-amber-500/20 w-fit">
                            <IndianRupee className="h-3.5 w-3.5" />
                            {drive.ctc}
                          </span>
                        )}
                      </div>
                      <div className="pt-2 border-t border-border/40 flex items-center justify-between">
                        <span className="text-xs font-semibold text-foreground flex items-center gap-1">
                          <Users className="h-3.5 w-3.5 text-brown-800" /> 
                          {drive._count.applications} Applicants
                        </span>
                      </div>
                    </CardContent>
                  </div>

                  <div className="p-4 pt-0">
                    <Button
                      size="sm"
                      onClick={() => {
                        setActiveDrive({
                          ...drive,
                          company: data.company
                        })
                        setIsDrawerOpen(true)
                      }}
                      className="w-full h-8.5 font-semibold text-xs bg-brown-800 hover:bg-brown-900 text-cream cursor-pointer"
                    >
                      Review &amp; Shortlist Candidates
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
        
        <TabsContent value="candidates" className="m-0">
          <Card className="border-border/70">
            <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <CardTitle className="text-base font-bold font-display">Applied Candidates</CardTitle>
                <CardDescription className="text-xs">Only students who have applied to your company&apos;s placement drives.</CardDescription>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <div className="relative w-full sm:w-56">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    placeholder="Search candidate..."
                    value={candidateSearch}
                    onChange={(e) => setCandidateSearch(e.target.value)}
                    className="pl-8 h-8 text-xs bg-card border-border/80"
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={data.shortlistedCandidates.length === 0}
                  onClick={() =>
                    exportToCSV(
                      data.shortlistedCandidates.map((app, idx) => ({
                        "S.No": idx + 1,
                        Name: app.student.user.name,
                        Email: app.student.user.email,
                        "Roll No": app.student.rollNo || "",
                        Branch: app.student.branch || "",
                        Role: app.drive.role,
                        Status: app.status.toUpperCase(),
                      })),
                      `${data.company?.name || "Company"}_Shortlisted_Candidates`,
                      [
                        { key: "S.No", label: "S.No" },
                        { key: "Name", label: "Name" },
                        { key: "Email", label: "Email" },
                        { key: "Roll No", label: "Roll No" },
                        { key: "Branch", label: "Branch" },
                        { key: "Role", label: "Role" },
                        { key: "Status", label: "Status" },
                      ]
                    )
                  }
                  className="h-8 text-xs font-semibold gap-1.5 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" /> Export XLSX
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {data.shortlistedCandidates.length === 0 ? (
                <div className="py-8 text-center text-sm text-muted-foreground italic">
                  No students have applied to your drives yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {data.shortlistedCandidates
                    .filter((app) => {
                      const q = candidateSearch.trim().toLowerCase()
                      if (!q) return true
                      return (
                        app.student.user.name?.toLowerCase().includes(q) ||
                        app.student.user.email?.toLowerCase().includes(q) ||
                        app.student.rollNo?.toLowerCase().includes(q) ||
                        app.drive.role?.toLowerCase().includes(q)
                      )
                    })
                    .map(app => (
                    <div key={app.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-3.5 rounded-md border border-border/60 hover:bg-muted/10 transition-colors">
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar className="h-10 w-10 shrink-0 border border-border/60">
                          <AvatarFallback className="bg-brown-800/10 text-brown-800 text-xs font-bold">
                            {getInitials(app.student.user.name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-foreground truncate">{app.student.user.name}</p>
                          <p className="text-xs text-muted-foreground flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                            <span className="font-semibold text-foreground/80">{app.student.branch}</span>
                            <span aria-hidden="true">•</span>
                            <span className="font-mono">{app.student.rollNo}</span>
                            <span aria-hidden="true">•</span>
                            <span className="break-all">{app.student.user.email}</span>
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-row sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-1 shrink-0">
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-[10px] font-bold tracking-wider uppercase",
                            ['PLACED', 'placed'].includes(app.status) ? "border-success bg-success/10 text-success" :
                            ['OFFERED', 'offered'].includes(app.status) ? "border-amber-500 bg-amber-500/10 text-amber-700" :
                            "border-brown-800 bg-brown-800/10 text-brown-800"
                          )}
                        >
                          {app.status}
                        </Badge>
                        <span className="text-[10px] text-muted-foreground font-medium">
                          for {app.drive.role}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
              )
            }
            if (widgetId === "slots_feedback") {
              return <RecruiterSlotsFeedbackPanel key="slots_feedback" mode="recruiter" />
            }
            return null
          })}
        </div>
      )}

      {/* Recruiter Drive Operations Workspace */}
      {activeDrive && (
        <DriveOperationsDrawer
          drive={activeDrive}
          isOpen={isDrawerOpen}
          onClose={() => {
            setIsDrawerOpen(false)
            setActiveDrive(null)
          }}
          onDriveUpdated={fetchData}
        />
      )}
    </div>
  )
}

