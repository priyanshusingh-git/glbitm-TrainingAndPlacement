"use client"

import React, { useCallback, useEffect, useMemo, useState } from "react"
import { api } from "@/lib/api"
import { useRealtime } from "@/contexts/ably-context"
import { useToast } from "@/hooks/use-toast"
import { PageHeader } from "@/components/layout/page-header"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { LoadingGrid } from "@/components/ui/loading-states"
import { buildDriveStages } from "@/lib/drive-stages"
import { exportToCSV } from "@/lib/export-utils"
import {
  Briefcase,
  Users,
  Layers,
  Megaphone,
  Search,
  Download,
  Loader2,
  Send,
  CheckCircle2,
  ShieldCheck,
  MapPin,
  Calendar,
  ExternalLink,
} from "lucide-react"
import { cn } from "@/lib/utils"

export function CoordinatorDeskClient() {
  const { toast } = useToast()
  const { client: ablyClient } = useRealtime()

  const [loading, setLoading] = useState(true)
  const [coordinatorInfo, setCoordinatorInfo] = useState<{ name: string; role: string; isLead: boolean } | null>(null)
  const [drives, setDrives] = useState<any[]>([])
  const [selectedDriveId, setSelectedDriveId] = useState<string>("")

  const [detailLoading, setDetailLoading] = useState(false)
  const [driveDetail, setDriveDetail] = useState<any>(null)
  const [applications, setApplications] = useState<any[]>([])
  const [allocationsByStage, setAllocationsByStage] = useState<Record<string, any>>({})

  const [searchQuery, setSearchQuery] = useState("")
  const [stageFilter, setStageFilter] = useState("all")
  const [selectedAppIds, setSelectedAppIds] = useState<string[]>([])
  const [bulkStage, setBulkStage] = useState("")
  const [updatingStage, setUpdatingStage] = useState(false)

  const [announceTitle, setAnnounceTitle] = useState("")
  const [announceMessage, setAnnounceMessage] = useState("")
  const [sendingAnnouncement, setSendingAnnouncement] = useState(false)
  const [team, setTeam] = useState<any[]>([])
  const [teamBusyId, setTeamBusyId] = useState<string | null>(null)

  const fetchAssignedDrives = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true)
      const res = await api.get("/coordinator/drives", { fresh: silent })
      setCoordinatorInfo(res.coordinator || null)
      const list = Array.isArray(res.drives) ? res.drives : []
      setDrives(list)
      setSelectedDriveId((prev) => (prev && list.some((d: any) => d.id === prev) ? prev : list[0]?.id || ""))
      if (res.coordinator?.isLead) {
        api.get("/coordinator/team", { fresh: silent }).then((t) => setTeam(Array.isArray(t) ? t : [])).catch(() => {})
      }
    } catch (error: any) {
      if (!silent) {
        toast({
          title: "Access Restricted",
          description: error?.message || "You do not have Placement Coordinator access.",
          variant: "destructive",
        })
      }
    } finally {
      if (!silent) setLoading(false)
    }
  }, [toast])

  const fetchDriveDetail = useCallback(async (driveId: string, silent = false) => {
    if (!driveId) return
    try {
      if (!silent) setDetailLoading(true)
      const res = await api.get(`/coordinator/drives/${driveId}`, { fresh: silent })
      setDriveDetail(res.drive || null)
      setApplications(Array.isArray(res.applications) ? res.applications : [])
      setAllocationsByStage(res.allocationsByStage || {})
    } catch (error: any) {
      if (!silent) {
        toast({
          title: "Error loading drive",
          description: error?.message || "Failed to load drive operations.",
          variant: "destructive",
        })
      }
    } finally {
      if (!silent) setDetailLoading(false)
    }
  }, [toast])

  useEffect(() => {
    fetchAssignedDrives()
  }, [fetchAssignedDrives])

  useEffect(() => {
    if (selectedDriveId) {
      setSelectedAppIds([])
      void fetchDriveDetail(selectedDriveId)
    }
  }, [selectedDriveId, fetchDriveDetail])

  useEffect(() => {
    if (!ablyClient) return
    const adminChannel = ablyClient.channels.get("admin_updates")
    const placementsChannel = ablyClient.channels.get("placements_updates")
    const onLiveUpdate = () => {
      void fetchAssignedDrives(true)
      if (selectedDriveId) {
        void fetchDriveDetail(selectedDriveId, true)
      }
    }
    adminChannel.subscribe(onLiveUpdate)
    placementsChannel.subscribe(onLiveUpdate)
    return () => {
      adminChannel.unsubscribe(onLiveUpdate)
      placementsChannel.unsubscribe(onLiveUpdate)
    }
  }, [ablyClient, selectedDriveId, fetchAssignedDrives, fetchDriveDetail])

  const stages = useMemo(() => {
    if (!driveDetail) return buildDriveStages(null)
    return buildDriveStages(driveDetail.selectionProcess)
  }, [driveDetail])

  const filteredApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return applications.filter((a) => {
      const matchesStage = stageFilter === "all" || a.status === stageFilter
      const matchesSearch =
        !q ||
        (a.student?.name || "").toLowerCase().includes(q) ||
        (a.student?.rollNo || "").toLowerCase().includes(q) ||
        (a.student?.branch || "").toLowerCase().includes(q) ||
        (a.externalApplicationId || "").toLowerCase().includes(q)
      return matchesStage && matchesSearch
    })
  }, [applications, searchQuery, stageFilter])

  const handleStageMove = async (applicationIds: string[], status: string) => {
    if (!selectedDriveId || applicationIds.length === 0 || !status) return
    setUpdatingStage(true)
    try {
      const res = await api.patch(`/coordinator/drives/${selectedDriveId}`, {
        applicationIds,
        status,
      })
      toast({ title: "Pipeline Updated", description: res.message })
      setSelectedAppIds([])
      setBulkStage("")
      await fetchDriveDetail(selectedDriveId, true)
    } catch (error: any) {
      toast({
        title: "Update Failed",
        description: error?.message || "Could not update candidate stage.",
        variant: "destructive",
      })
    } finally {
      setUpdatingStage(false)
    }
  }

  const handleSendAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedDriveId || !announceTitle.trim() || !announceMessage.trim()) return
    setSendingAnnouncement(true)
    try {
      const res = await api.patch(`/coordinator/drives/${selectedDriveId}`, {
        action: "ANNOUNCE",
        title: announceTitle,
        message: announceMessage,
      })
      toast({ title: "Announcement Sent", description: res.message })
      setAnnounceTitle("")
      setAnnounceMessage("")
    } catch (error: any) {
      toast({
        title: "Failed to Send",
        description: error?.message || "Could not send drive announcement.",
        variant: "destructive",
      })
    } finally {
      setSendingAnnouncement(false)
    }
  }

  const handleCheckInToggle = async (appId: string, nextCheckedIn: boolean) => {
    if (!selectedDriveId) return
    try {
      await api.patch(`/coordinator/drives/${selectedDriveId}`, {
        action: "CHECK_IN",
        applicationId: appId,
        checkedIn: nextCheckedIn,
      })
      setApplications((prev) =>
        prev.map((a) => (a.id === appId ? { ...a, checkedIn: nextCheckedIn, isNoShow: nextCheckedIn ? false : a.isNoShow } : a))
      )
      toast({ title: nextCheckedIn ? "Checked In" : "Check-In Removed" })
    } catch (error: any) {
      toast({ title: "Error", description: error?.message || "Failed to update check-in", variant: "destructive" })
    }
  }

  const handleNoShowToggle = async (appId: string, nextNoShow: boolean) => {
    if (!selectedDriveId) return
    try {
      await api.patch(`/coordinator/drives/${selectedDriveId}`, {
        action: "NO_SHOW",
        applicationId: appId,
        isNoShow: nextNoShow,
      })
      setApplications((prev) =>
        prev.map((a) => (a.id === appId ? { ...a, isNoShow: nextNoShow, checkedIn: nextNoShow ? false : a.checkedIn } : a))
      )
      toast({ title: nextNoShow ? "Marked No-Show" : "No-Show Cleared" })
    } catch (error: any) {
      toast({ title: "Error", description: error?.message || "Failed to update no-show", variant: "destructive" })
    }
  }

  const handleExportApplicants = () => {
    if (filteredApps.length === 0) return
    const rows = filteredApps.map((a) => ({
      name: a.student?.name || "",
      rollNo: a.student?.rollNo || a.student?.admissionId || "",
      branch: a.student?.branch || "",
      email: a.student?.user?.email || "",
      externalId: a.externalApplicationId || "",
      stage: a.status,
    }))
    exportToCSV(rows, `${driveDetail?.company?.name || "drive"}-candidates`, [
      { key: "name", label: "Name" },
      { key: "rollNo", label: "Roll No" },
      { key: "branch", label: "Branch" },
      { key: "email", label: "Email" },
      { key: "externalId", label: "External App ID" },
      { key: "stage", label: "Stage" },
    ])
  }

  const allocationEntries = Object.entries(allocationsByStage)

  if (loading) {
    return (
      <div className="space-y-6 pb-10">
        <PageHeader
          title="Coordinator Desk"
          description="Coordinate campus placement drives, candidate rounds, and venue rosters."
          className="mb-6"
        />
        <LoadingGrid items={4} />
      </div>
    )
  }

  if (!coordinatorInfo) {
    return (
      <div className="space-y-6 pb-10">
        <PageHeader
          title="Coordinator Desk"
          description="Student Placement Coordinator Operations"
          className="mb-6"
        />
        <Card className="p-8 text-center">
          <p className="text-sm font-semibold text-foreground">Coordinator privileges required</p>
          <p className="text-xs text-muted-foreground mt-1">
            Ask your T&P Admin to designate you as a Placement Coordinator to access this workspace.
          </p>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-4 pb-8">
      <PageHeader
        title="Coordinator Desk"
        description={`Signed in as ${coordinatorInfo.role} — manage your assigned placement drives live.`}
        className="mb-4"
        action={
          <Badge variant="outline" className="h-8 px-3 text-xs font-bold uppercase tracking-wider border-brown-800/30 bg-brown-800/5 text-brown-800 dark:text-amber-400">
            <ShieldCheck className="mr-1.5 h-3.5 w-3.5" />
            {coordinatorInfo.role}
          </Badge>
        }
      />

      {/* Compact 4-Card KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Managed Drives</p>
            <p className="text-xl font-bold font-display tabular-nums mt-0.5">{drives.length}</p>
          </div>
          <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-brown-800/10 text-brown-800">
            <Briefcase className="h-4 w-4" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Drive Applicants</p>
            <p className="text-xl font-bold font-display tabular-nums mt-0.5">{applications.length}</p>
          </div>
          <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-amber-500/10 text-amber-600">
            <Users className="h-4 w-4" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Panel / Lab Stages</p>
            <p className="text-xl font-bold font-display tabular-nums mt-0.5">{allocationEntries.length}</p>
          </div>
          <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-brown-800/10 text-brown-800">
            <Layers className="h-4 w-4" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Placed / Offered</p>
            <p className="text-xl font-bold font-display tabular-nums mt-0.5">
              {applications.filter((a) => ["placed", "offered"].includes((a.status || "").toLowerCase())).length}
            </p>
          </div>
          <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-success/10 text-success">
            <CheckCircle2 className="h-4 w-4" />
          </div>
        </div>
      </div>

      {drives.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="text-sm font-semibold text-foreground">No placement drives assigned yet</p>
          <p className="text-xs text-muted-foreground mt-1">
            Once the T&P Admin assigns you to a company drive, it will appear here automatically.
          </p>
        </Card>
      ) : (
        <>
          {/* Drive Selector */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
            <div className="flex items-center gap-3 flex-wrap">
              <Label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground shrink-0">
                Active Drive
              </Label>
              <Select value={selectedDriveId} onValueChange={setSelectedDriveId}>
                <SelectTrigger className="w-full sm:w-[340px] h-9 text-xs bg-card">
                  <SelectValue placeholder="Select a drive" />
                </SelectTrigger>
                <SelectContent>
                  {drives.map((d) => (
                    <SelectItem key={d.id} value={d.id}>
                      {d.company?.name} — {d.role} ({d._count?.applications || 0} applicants)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {driveDetail && (
              <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" /> {driveDetail.location}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" /> {new Date(driveDetail.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                </span>
                <Badge variant="outline" className="uppercase text-[10px] font-bold">{driveDetail.status}</Badge>
              </div>
            )}
          </div>

          {detailLoading ? (
            <LoadingGrid items={2} />
          ) : (
            <Tabs defaultValue="pipeline" className="space-y-4">
              <TabsList>
                <TabsTrigger value="pipeline">Candidate Pipeline ({applications.length})</TabsTrigger>
                <TabsTrigger value="panels">Panel &amp; Lab Rosters ({allocationEntries.length})</TabsTrigger>
                <TabsTrigger value="announce">Drive Announcements</TabsTrigger>
                {coordinatorInfo.isLead && (
                  <TabsTrigger value="team">Coordinator Team ({team.length})</TabsTrigger>
                )}
              </TabsList>

              <TabsContent value="pipeline" className="space-y-4">
                <Card className="overflow-hidden py-0 gap-0">
                  <CardHeader className="border-b border-border/60 bg-muted/10 py-4">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="relative">
                          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                          <Input
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search student or roll no..."
                            className="pl-9 h-9 w-[220px] text-xs bg-card"
                          />
                        </div>
                        <Select value={stageFilter} onValueChange={setStageFilter}>
                          <SelectTrigger className="h-9 w-[170px] text-xs bg-card">
                            <SelectValue placeholder="All Stages" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All Stages</SelectItem>
                            {stages.map((s) => (
                              <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {selectedAppIds.length > 0 && (
                          <div className="flex items-center gap-2">
                            <Select value={bulkStage} onValueChange={setBulkStage}>
                              <SelectTrigger className="h-9 w-[170px] text-xs bg-card">
                                <SelectValue placeholder="Move selected to..." />
                              </SelectTrigger>
                              <SelectContent>
                                {stages.map((s) => (
                                  <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <Button
                              size="sm"
                              disabled={!bulkStage || updatingStage}
                              onClick={() => handleStageMove(selectedAppIds, bulkStage)}
                              className="h-9 text-xs cursor-pointer"
                            >
                              {updatingStage ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" /> : null}
                              Apply ({selectedAppIds.length})
                            </Button>
                          </div>
                        )}
                        <Button variant="outline" size="sm" onClick={handleExportApplicants} className="h-9 text-xs gap-1.5 cursor-pointer">
                          <Download className="h-3.5 w-3.5" /> Export XLSX
                        </Button>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="p-0 overflow-x-auto">
                    <Table>
                      <TableHeader className="bg-muted/30">
                        <TableRow>
                          <TableHead className="w-10">
                            <Checkbox
                              checked={filteredApps.length > 0 && selectedAppIds.length === filteredApps.length}
                              onCheckedChange={(checked) => {
                                setSelectedAppIds(checked ? filteredApps.map((a) => a.id) : [])
                              }}
                            />
                          </TableHead>
                          <TableHead>Student</TableHead>
                          <TableHead>Branch</TableHead>
                          <TableHead>External ID</TableHead>
                          <TableHead>Current Stage</TableHead>
                          <TableHead>Check-In</TableHead>
                          <TableHead className="text-right">Move Stage</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredApps.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={7} className="py-10 text-center text-xs text-muted-foreground">
                              No matching applicants found.
                            </TableCell>
                          </TableRow>
                        ) : (
                          filteredApps.map((app) => (
                            <TableRow key={app.id}>
                              <TableCell>
                                <Checkbox
                                  checked={selectedAppIds.includes(app.id)}
                                  onCheckedChange={(checked) => {
                                    setSelectedAppIds((prev) =>
                                      checked ? [...prev, app.id] : prev.filter((id) => id !== app.id)
                                    )
                                  }}
                                />
                              </TableCell>
                              <TableCell>
                                <div className="font-semibold text-xs text-foreground">{app.student?.name}</div>
                                <div className="text-[11px] text-muted-foreground font-mono">
                                  {app.student?.rollNo || app.student?.admissionId}
                                </div>
                              </TableCell>
                              <TableCell className="text-xs">{app.student?.branch || "N/A"}</TableCell>
                              <TableCell className="text-xs font-mono">
                                {app.externalApplicationId || <span className="text-muted-foreground">—</span>}
                                {app.externalProofUrl && (
                                  <a
                                    href={app.externalProofUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="ml-1.5 inline-flex items-center text-brown-800 dark:text-amber-400 underline"
                                  >
                                    Proof <ExternalLink className="ml-0.5 h-3 w-3" />
                                  </a>
                                )}
                              </TableCell>
                              <TableCell>
                                <Badge variant="outline" className="text-[10px] font-bold uppercase tracking-wider">
                                  {stages.find((s) => s.id === app.status)?.label || app.status}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center gap-1">
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant={app.checkedIn ? "default" : "outline"}
                                    onClick={() => handleCheckInToggle(app.id, !app.checkedIn)}
                                    className={cn(
                                      "h-7 px-2 text-[10px] font-bold cursor-pointer",
                                      app.checkedIn && "bg-success text-white hover:bg-success/90 border-success"
                                    )}
                                  >
                                    {app.checkedIn ? "Present" : "Check In"}
                                  </Button>
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant={app.isNoShow ? "destructive" : "ghost"}
                                    onClick={() => handleNoShowToggle(app.id, !app.isNoShow)}
                                    className="h-7 px-1.5 text-[10px] cursor-pointer"
                                    title="Toggle No-Show"
                                  >
                                    {app.isNoShow ? "No-Show" : "Absent"}
                                  </Button>
                                </div>
                              </TableCell>
                              <TableCell className="text-right">
                                <Select
                                  value={app.status}
                                  disabled={updatingStage}
                                  onValueChange={(nextStage) => handleStageMove([app.id], nextStage)}
                                >
                                  <SelectTrigger className="h-8 w-[160px] ml-auto text-xs">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {stages.map((s) => (
                                      <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="panels" className="space-y-4">
                {allocationEntries.length === 0 ? (
                  <Card className="p-8 text-center">
                    <p className="text-sm font-semibold text-foreground">No panels or labs allocated yet</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      When the T&P Admin runs Panel or Lab Allocation for this drive, the full student roster will appear here.
                    </p>
                  </Card>
                ) : (
                  allocationEntries.map(([stageId, alloc]) => {
                    const assignments: any[] = Array.isArray(alloc.assignments) ? alloc.assignments : []
                    return (
                      <Card key={stageId} className="overflow-hidden py-0 gap-0">
                        <CardHeader className="border-b border-border/60 bg-muted/10 py-4 flex flex-row items-center justify-between">
                          <div>
                            <CardTitle className="text-base font-bold">
                              {alloc.stageLabel || stageId} — {alloc.mode === "LABS" ? "Test Labs" : "Interview / GD Panels"}
                            </CardTitle>
                            <CardDescription className="text-xs">
                              {assignments.length} candidate(s) assigned
                            </CardDescription>
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              exportToCSV(
                                assignments.map((a) => ({
                                  name: a.name,
                                  rollNo: a.rollNo || "",
                                  branch: a.branch || "",
                                  panelName: a.panelName,
                                  seatNumber: a.seatNumber || "",
                                  venue: a.venue || "",
                                  slotTime: a.slotTime || "",
                                })),
                                `${driveDetail?.company?.name || "drive"}-${stageId}-roster`,
                                [
                                  { key: "name", label: "Name" },
                                  { key: "rollNo", label: "Roll No" },
                                  { key: "branch", label: "Branch" },
                                  { key: "panelName", label: "Panel / Lab" },
                                  { key: "seatNumber", label: "Seat" },
                                  { key: "venue", label: "Venue" },
                                  { key: "slotTime", label: "Slot" },
                                ]
                              )
                            }
                            className="h-8 text-xs gap-1.5 cursor-pointer"
                          >
                            <Download className="h-3.5 w-3.5" /> Export Roster
                          </Button>
                        </CardHeader>
                        <CardContent className="p-0 overflow-x-auto">
                          <Table>
                            <TableHeader className="bg-muted/30">
                              <TableRow>
                                <TableHead>Student</TableHead>
                                <TableHead>Branch</TableHead>
                                <TableHead>Panel / Lab</TableHead>
                                <TableHead>Venue</TableHead>
                                <TableHead>Slot / Seat</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {assignments.map((item, idx) => (
                                <TableRow key={`${item.applicationId}-${idx}`}>
                                  <TableCell>
                                    <div className="font-semibold text-xs">{item.name}</div>
                                    <div className="text-[11px] text-muted-foreground font-mono">{item.rollNo || "—"}</div>
                                  </TableCell>
                                  <TableCell className="text-xs">{item.branch || "—"}</TableCell>
                                  <TableCell>
                                    <Badge variant="outline" className="text-[10px] font-bold">{item.panelName}</Badge>
                                  </TableCell>
                                  <TableCell className="text-xs">{item.venue || "—"}</TableCell>
                                  <TableCell className="text-xs">
                                    {item.slotTime || (item.seatNumber ? `Seat #${item.seatNumber}` : "—")}
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </CardContent>
                      </Card>
                    )
                  })
                )}
              </TabsContent>

              <TabsContent value="announce">
                <Card className="overflow-hidden py-0 gap-0">
                  <CardHeader className="border-b border-border/60 bg-muted/10 py-4">
                    <CardTitle className="flex items-center gap-2 text-base font-bold">
                      <Megaphone className="h-4 w-4 text-brown-800" />
                      Send Drive Announcement
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Notify all {applications.length} applicants of {driveDetail?.company?.name} ({driveDetail?.role}) with reporting instructions or room updates.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="p-6">
                    <form onSubmit={handleSendAnnouncement} className="space-y-4 max-w-xl">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold uppercase tracking-wider">Subject / Title</Label>
                        <Input
                          value={announceTitle}
                          onChange={(e) => setAnnounceTitle(e.target.value)}
                          placeholder="e.g. Reporting Time & Auditorium Gate Update"
                          required
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold uppercase tracking-wider">Message</Label>
                        <Textarea
                          value={announceMessage}
                          onChange={(e) => setAnnounceMessage(e.target.value)}
                          placeholder="Share reporting instructions, dress code, or panel room details..."
                          rows={4}
                          required
                        />
                      </div>
                      <Button type="submit" disabled={sendingAnnouncement || applications.length === 0} className="cursor-pointer">
                        {sendingAnnouncement ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Sending...
                          </>
                        ) : (
                          <>
                            <Send className="mr-2 h-4 w-4" /> Send to {applications.length} Applicants
                          </>
                        )}
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              </TabsContent>
              {coordinatorInfo.isLead && (
                <TabsContent value="team">
                  <Card className="overflow-hidden py-0 gap-0">
                    <CardHeader className="border-b border-border/60 bg-muted/10 py-3 px-4">
                      <CardTitle className="text-base font-bold">Coordinator Team Directory</CardTitle>
                      <CardDescription className="text-xs">
                        As Lead Coordinator, you can view all coordinators across branches and assign/remove them from the currently selected drive.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="p-0 overflow-x-auto">
                      <Table>
                        <TableHeader className="bg-muted/30">
                          <TableRow>
                            <TableHead>Coordinator</TableHead>
                            <TableHead>Branch</TableHead>
                            <TableHead>Role</TableHead>
                            <TableHead>Assigned Drives</TableHead>
                            <TableHead className="text-right">Current Drive</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {team.length === 0 ? (
                            <TableRow>
                              <TableCell colSpan={5} className="py-8 text-center text-xs text-muted-foreground">
                                No other coordinators registered yet.
                              </TableCell>
                            </TableRow>
                          ) : (
                            team.map((member) => {
                              const currentAssignment = (member.coordinatorAssignments || []).find(
                                (a: any) => a.drive?.id === selectedDriveId
                              )
                              return (
                                <TableRow key={member.id}>
                                  <TableCell>
                                    <div className="font-semibold text-xs text-foreground">{member.name}</div>
                                    <div className="text-[11px] text-muted-foreground font-mono">
                                      {member.rollNo || member.admissionId} • {member.user?.email}
                                    </div>
                                  </TableCell>
                                  <TableCell className="text-xs">{member.branch || "N/A"}</TableCell>
                                  <TableCell>
                                    <Badge variant="outline" className="text-[10px] font-bold uppercase">
                                      {member.coordinatorRole || "Drive Coordinator"}
                                    </Badge>
                                  </TableCell>
                                  <TableCell>
                                    {member.coordinatorRole === "Lead Coordinator" ? (
                                      <span className="text-xs text-muted-foreground">All active drives</span>
                                    ) : (member.coordinatorAssignments || []).length === 0 ? (
                                      <span className="text-xs italic text-muted-foreground">Unassigned</span>
                                    ) : (
                                      <div className="flex flex-wrap gap-1">
                                        {member.coordinatorAssignments.map((a: any) => (
                                          <Badge key={a.id} variant="secondary" className="text-[10px]">
                                            {a.drive?.company?.name} — {a.drive?.role}
                                          </Badge>
                                        ))}
                                      </div>
                                    )}
                                  </TableCell>
                                  <TableCell className="text-right">
                                    {member.coordinatorRole === "Lead Coordinator" ? (
                                      <span className="text-[11px] text-muted-foreground">Lead Access</span>
                                    ) : currentAssignment ? (
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        disabled={teamBusyId === member.id}
                                        onClick={async () => {
                                          setTeamBusyId(member.id)
                                          try {
                                            await api.delete(`/coordinator/team?assignmentId=${currentAssignment.id}`)
                                            toast({ title: "Removed from drive" })
                                            await fetchAssignedDrives(true)
                                          } finally {
                                            setTeamBusyId(null)
                                          }
                                        }}
                                        className="h-7 text-[11px] text-destructive border-destructive/30 cursor-pointer"
                                      >
                                        {teamBusyId === member.id ? <Loader2 className="h-3 w-3 animate-spin" /> : "Remove"}
                                      </Button>
                                    ) : (
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        disabled={teamBusyId === member.id || !selectedDriveId}
                                        onClick={async () => {
                                          setTeamBusyId(member.id)
                                          try {
                                            await api.post("/coordinator/team", { studentId: member.id, driveId: selectedDriveId })
                                            toast({ title: "Assigned to current drive" })
                                            await fetchAssignedDrives(true)
                                          } finally {
                                            setTeamBusyId(null)
                                          }
                                        }}
                                        className="h-7 text-[11px] cursor-pointer"
                                      >
                                        {teamBusyId === member.id ? <Loader2 className="h-3 w-3 animate-spin" /> : "+ Assign Drive"}
                                      </Button>
                                    )}
                                  </TableCell>
                                </TableRow>
                              )
                            })
                          )}
                        </TableBody>
                      </Table>
                    </CardContent>
                  </Card>
                </TabsContent>
              )}
            </Tabs>
          )}
        </>
      )}
    </div>
  )
}
