"use client"

import React, { useEffect, useState, useMemo } from "react"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Briefcase,
  Building2,
  MapPin,
  IndianRupee,
  Clock,
  Search,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  Trophy,
  Calendar,
  Layers,
  GraduationCap,
  AlertTriangle,
  FileText,
  ExternalLink,
  ShieldCheck,
  Bookmark,
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { api } from "@/lib/api"
import { format } from "date-fns"
import { PageHeader } from "@/components/layout/page-header"
import { EnhancedEmpty } from "@/components/ui/enhanced-empty"
import { LoadingGrid } from "@/components/ui/loading-states"
import { PlacementPipeline, Stage } from "@/modules/students/components/placement-pipeline"
import { useNotifications } from "@/contexts/notification-context"
import { useRealtime } from "@/contexts/ably-context"
import { cn } from "@/lib/utils"
import { evaluateStudentEligibility, parseEligibilityCriteria, parseExternalPortalConfig, parseOfferDetails } from "@/lib/eligibility"
import { buildStudentTimelineStages } from "@/lib/drive-stages"
import { StudentOptOutBanner } from "@/modules/students/components/student-opt-out-card"

export default function PlacementsPage() {
  const [drives, setDrives] = useState<any[]>([])
  const [studentProfile, setStudentProfile] = useState<any | null>(null)
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [activeTab, setActiveTab] = useState("all")
  const [driveChipFilter, setDriveChipFilter] = useState<"all" | "open" | "closing" | "saved">("all")
  const [savedDriveIds, setSavedDriveIds] = useState<string[]>([])
  const [applyingId, setApplyingId] = useState<string | null>(null)
  const { toast } = useToast()
  const { notifications } = useNotifications()
  const { client: ablyClient } = useRealtime()

  useEffect(() => {
    try {
      const raw = localStorage.getItem("student_saved_drives")
      if (raw) setSavedDriveIds(JSON.parse(raw))
    } catch {
      // Ignore storage error
    }
    fetchInitialData()
  }, [])

  const toggleSaveDrive = (driveId: string) => {
    setSavedDriveIds((prev) => {
      const next = prev.includes(driveId)
        ? prev.filter((id) => id !== driveId)
        : [...prev, driveId]
      try {
        localStorage.setItem("student_saved_drives", JSON.stringify(next))
      } catch {
        // Ignore storage error
      }
      return next
    })
  }

  // Auto-refresh drives when a new notification arrives
  useEffect(() => {
    if (notifications.length > 0) {
      fetchDrives(true)
    }
  }, [notifications.length])

  // Real-time drive status updates (paused, closed, reopened, new drive)
  useEffect(() => {
    if (!ablyClient) return
    const channel = ablyClient.channels.get("placements_updates")
    const onDriveChange = () => fetchDrives(true)
    channel.subscribe(onDriveChange)
    return () => {
      channel.unsubscribe(onDriveChange)
    }
  }, [ablyClient])

  const fetchInitialData = async () => {
    try {
      setLoading(true)
      const [drivesData, profileData] = await Promise.all([
        api.get("/placements"),
        api.get("/students/profile").catch(() => null),
      ])
      setDrives(Array.isArray(drivesData) ? drivesData : [])
      setStudentProfile(profileData)
    } catch (error) {
      console.error("Failed to load placement data:", error)
      toast({
        title: "Error",
        description: "Failed to load placement drives",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const fetchDrives = async (silent = false) => {
    try {
      if (!silent) setLoading(true)
      const data = await api.get("/placements", { fresh: silent })
      setDrives(Array.isArray(data) ? data : [])
    } catch (error) {
      console.error(error)
    } finally {
      if (!silent) setLoading(false)
    }
  }

  const [selectedDetailDrive, setSelectedDetailDrive] = useState<any | null>(null)
  const [confirmApplyDrive, setConfirmApplyDrive] = useState<any | null>(null)
  const [externalAppId, setExternalAppId] = useState("")
  const [externalEmail, setExternalEmail] = useState("")
  const [externalProofUrl, setExternalProofUrl] = useState("")
  const [externalCustomResponses, setExternalCustomResponses] = useState<Record<string, string>>({})
  const [externalConfirmed, setExternalConfirmed] = useState(false)

  const openConfirmModal = (drive: any) => {
    setExternalAppId("")
    setExternalEmail("")
    setExternalProofUrl("")
    setExternalCustomResponses({})
    setExternalConfirmed(false)
    setConfirmApplyDrive(drive)
  }

  const handleApply = async (
    driveId: string,
    extraPayload?: {
      externalApplicationId?: string
      externalEmail?: string
      proofUrl?: string
      customResponses?: Record<string, string>
    }
  ) => {
    try {
      setApplyingId(driveId)

      // Optimistically mark drive as applied in local state
      setDrives((prevDrives) =>
        prevDrives.map((d) =>
          d.id === driveId
            ? {
                ...d,
                applications: [
                  {
                    id: "temp-app-id",
                    driveId,
                    status: "applied",
                    appliedAt: new Date().toISOString(),
                  },
                ],
              }
            : d
        )
      )

      const createdApplication: any = await api.post("/placements/apply", { driveId, ...(extraPayload || {}) })

      // Immediately persist the real application returned by the server in local state
      const appliedRecord =
        createdApplication && createdApplication.id
          ? createdApplication
          : {
              id: "temp-app-id",
              driveId,
              status: "applied",
              appliedAt: new Date().toISOString(),
            }

      setDrives((prevDrives) =>
        prevDrives.map((d) =>
          d.id === driveId
            ? {
                ...d,
                applications: [appliedRecord],
              }
            : d
        )
      )
      setSelectedDetailDrive((prev: any) =>
        prev && prev.id === driveId ? { ...prev, applications: [appliedRecord] } : prev
      )

      toast({
        title: "Application Submitted 🎉",
        description: "Your application has been registered successfully. Check the Applied Drives tab for your live progress tracker.",
      })
      void fetchDrives(true)
    } catch (error: any) {
      toast({
        title: "Application Failed",
        description: error.message || "Failed to apply for this placement drive.",
        variant: "destructive",
      })
      fetchDrives(true)
    } finally {
      setApplyingId(null)
    }
  }

  // Calculate Eligibility for a drive
  const evaluateEligibility = (drive: any) => {
    if (!studentProfile) return { isEligible: true, reasons: [] }
    return evaluateStudentEligibility(studentProfile, drive)
  }

  const filteredDrives = useMemo(() => {
    return drives.filter(
      (d) =>
        d.company?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.role?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.location?.toLowerCase().includes(searchQuery.toLowerCase())
    )
  }, [drives, searchQuery])

  const baseActiveDrives = filteredDrives.filter(
    (d) =>
      d.status !== "completed" &&
      (evaluateEligibility(d).isEligible || (d.applications && d.applications.length > 0))
  )
  const isClosingSoon = (d: any) => {
    if (!d.deadline) return false
    const diff = new Date(d.deadline).getTime() - Date.now()
    return diff > 0 && diff <= 7 * 24 * 60 * 60 * 1000
  }
  const activeDrives = baseActiveDrives.filter((d) => {
    const isApplied = d.applications && d.applications.length > 0
    if (driveChipFilter === "open") return !isApplied && (!d.deadline || new Date(d.deadline) >= new Date())
    if (driveChipFilter === "closing") return !isApplied && isClosingSoon(d)
    if (driveChipFilter === "saved") return savedDriveIds.includes(d.id)
    return true
  })
  const closingSoonCount = baseActiveDrives.filter(
    (d) => !(d.applications && d.applications.length > 0) && isClosingSoon(d)
  ).length
  const appliedDrives = filteredDrives.filter((d) => d.applications && d.applications.length > 0)

  // Map application status to multi-round stage timeline
  const buildStagesForApplication = (status: string = "applied"): Stage[] => {
    const st = status.toLowerCase()
    const allRounds = [
      { id: "applied", label: "Applied" },
      { id: "shortlisted", label: "Online Assessment" },
      { id: "interview_round_1", label: "Tech Round 1" },
      { id: "interview_round_2", label: "Tech Round 2" },
      { id: "hr_round", label: "HR Round" },
      { id: "placed", label: "Offered / Placed" },
    ]

    const statusHierarchy: Record<string, number> = {
      applied: 0,
      shortlisted: 1,
      test_shortlisted: 1,
      interview: 2,
      interview_round_1: 2,
      interview_round_2: 3,
      hr_round: 4,
      offered: 5,
      placed: 5,
      rejected: -1,
    }

    const currentIdx = statusHierarchy[st] !== undefined ? statusHierarchy[st] : 0

    if (st === "rejected") {
      return allRounds.map((r, i) => ({
        label: r.label,
        status: i === 0 ? "completed" : i === 1 ? "rejected" : "pending",
      }))
    }

    return allRounds.map((r, i) => ({
      label: r.label,
      status: i < currentIdx ? "completed" : i === currentIdx ? "current" : "pending",
    }))
  }

  return (
    <div className="flex flex-col gap-6 pb-12 animate-fade-up stagger-1">
      <PageHeader
        title="Campus Placement Drives"
        description="Explore active campus recruitment drives, verify your cutoffs, and track your multi-round application progress in real time."
      />

      <StudentOptOutBanner profile={studentProfile} onUpdated={() => fetchInitialData()} />

      {/* Interactive KPI Telemetry Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          {
            label: "Eligible Drives",
            value: baseActiveDrives.length,
            sub: "Open to your profile",
            icon: Briefcase,
            onClick: () => {
              setActiveTab("all")
              setDriveChipFilter("all")
            },
          },
          {
            label: "My Applications",
            value: appliedDrives.length,
            sub: "Live stage tracking",
            icon: Clock,
            onClick: () => setActiveTab("applied"),
          },
          {
            label: "Closing Soon",
            value: closingSoonCount,
            sub: "Deadlines within 7 days",
            icon: AlertTriangle,
            onClick: () => {
              setActiveTab("all")
              setDriveChipFilter("closing")
            },
          },
          {
            label: "Saved Drives",
            value: savedDriveIds.length,
            sub: "Shortlisted to prep",
            icon: Bookmark,
            onClick: () => {
              setActiveTab("all")
              setDriveChipFilter("saved")
            },
          },
        ].map((kpi) => {
          const Icon = kpi.icon
          return (
            <button
              key={kpi.label}
              type="button"
              onClick={kpi.onClick}
              className="group flex items-center justify-between gap-3 rounded-md border border-border/70 bg-card px-4 py-3 text-left shadow-xs transition-all hover:border-brown-800/40 hover:bg-muted/20 cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-brown-800/20 bg-brown-800/10 text-brown-800 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-400">
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    {kpi.label}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground/80">{kpi.sub}</p>
                </div>
              </div>
              <span className="font-display text-xl font-bold tabular-nums text-foreground">
                {kpi.value}
              </span>
            </button>
          )
        })}
      </div>

      {/* Search Bar & Interactive Filter Chips */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search company, role, or location..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-10 text-xs sm:text-sm bg-card border-border/70"
          />
        </div>

        {activeTab === "all" && (
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "all", label: "All" },
                { id: "open", label: "Open to Apply" },
                { id: "closing", label: `Closing Soon (${closingSoonCount})` },
                { id: "saved", label: `Saved (${savedDriveIds.length})` },
              ] as const
            ).map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => setDriveChipFilter(chip.id)}
                className={cn(
                  "rounded-sm border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer",
                  driveChipFilter === chip.id
                    ? "border-brown-800 bg-brown-800 text-cream"
                    : "border-border/70 bg-card text-muted-foreground hover:bg-muted/40 hover:text-foreground"
                )}
              >
                {chip.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full space-y-6">
        <TabsList className="grid w-full grid-cols-2 h-auto rounded-md border border-border/70 bg-card p-1 gap-1 shadow-xs sm:inline-flex sm:w-auto">
          <TabsTrigger
            value="all"
            className="group h-auto min-h-10 rounded-sm px-2.5 py-2 sm:px-4 text-xs font-semibold text-muted-foreground data-[state=active]:bg-brown-800 data-[state=active]:text-cream flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer"
          >
            <Briefcase className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span className="truncate">Active Drives</span>
            <span className="shrink-0 rounded-full bg-muted/80 px-1.5 py-0.5 text-[10px] font-bold font-mono group-data-[state=active]:bg-amber-500/20 group-data-[state=active]:text-amber-200">
              {activeDrives.length}
            </span>
          </TabsTrigger>

          <TabsTrigger
            value="applied"
            className="group h-auto min-h-10 rounded-sm px-2.5 py-2 sm:px-4 text-xs font-semibold text-muted-foreground data-[state=active]:bg-brown-800 data-[state=active]:text-cream flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer"
          >
            <Clock className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span className="truncate">My Applications</span>
            <span className="shrink-0 rounded-full bg-muted/80 px-1.5 py-0.5 text-[10px] font-bold font-mono group-data-[state=active]:bg-amber-500/20 group-data-[state=active]:text-amber-200">
              {appliedDrives.length}
            </span>
          </TabsTrigger>
        </TabsList>

        {/* ════════════════════════════════════════════════════════════════════ */}
        {/* 💼 TAB 1: ALL ACTIVE DRIVES                                          */}
        {/* ════════════════════════════════════════════════════════════════════ */}
        <TabsContent value="all" className="space-y-6 m-0">
          {loading ? (
            <LoadingGrid items={6} />
          ) : activeDrives.length === 0 ? (
            <EnhancedEmpty
              icon={Briefcase}
              title="No Active Placement Drives"
              description="There are currently no active placement drives open for applications."
              variant="illustrated"
            />
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {activeDrives.map((drive) => {
                const isApplied = drive.applications && drive.applications.length > 0
                const appStatus = isApplied ? drive.applications[0].status : null
                const { isEligible, reasons } = evaluateEligibility(drive)
                const offer = parseOfferDetails(drive.eligibilityCriteria, drive.ctc)

                return (
                  <Card
                    key={drive.id}
                    className={cn(
                      "flex flex-col justify-between border-border/70 hover:shadow-md transition-all",
                      isApplied && "border-brown-800/40 bg-brown-800/5"
                    )}
                  >
                    <div>
                      <CardHeader className="pb-3 border-b border-border/40 bg-muted/10">
                        <div className="flex justify-between items-start gap-2">
                          <div className="flex h-11 w-11 items-center justify-center rounded-md bg-brown-800/10 border border-brown-800/20 text-brown-900 font-bold text-xs">
                            <Building2 className="h-5 w-5" />
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => toggleSaveDrive(drive.id)}
                              aria-label={savedDriveIds.includes(drive.id) ? "Remove bookmark" : "Bookmark drive"}
                              className={cn(
                                "rounded-sm border p-1.5 transition-colors cursor-pointer",
                                savedDriveIds.includes(drive.id)
                                  ? "border-amber-500/40 bg-amber-500/15 text-amber-600 dark:text-amber-400"
                                  : "border-border/60 bg-card text-muted-foreground hover:text-foreground"
                              )}
                            >
                              <Bookmark
                                className={cn(
                                  "h-3.5 w-3.5",
                                  savedDriveIds.includes(drive.id) && "fill-current"
                                )}
                              />
                            </button>
                            <div className="flex flex-col items-end gap-1">
                            {offer.offerType !== "FTE" && (
                              <Badge variant="outline" className="border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400 text-[10px] font-bold uppercase tracking-wider">
                                {offer.offerType === "INTERNSHIP_PPO" ? "Intern + PPO" : "Internship"}
                              </Badge>
                            )}
                            {isApplied ? (
                              <Badge className="bg-brown-800 text-cream font-bold text-[10px] uppercase tracking-wider">
                                Applied ({appStatus || "Submitted"})
                              </Badge>
                            ) : isEligible ? (
                              <Badge className="bg-success/10 text-success border-success/30 font-bold text-[10px] uppercase tracking-wider">
                                Eligible
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive/30 font-bold text-[10px] uppercase tracking-wider">
                                Ineligible
                              </Badge>
                            )}
                          </div>
                          </div>
                        </div>

                        <CardTitle className="text-base font-bold font-display mt-2 line-clamp-1">
                          {drive.role}
                        </CardTitle>
                        <CardDescription className="text-xs font-semibold text-foreground/80">
                          {drive.company?.name}
                        </CardDescription>
                      </CardHeader>

                      <CardContent className="space-y-3 pt-3 text-xs">
                        <div className="flex flex-wrap gap-2 text-muted-foreground">
                          {drive.ctc && (
                            <span className="flex items-center gap-1 font-bold text-foreground bg-amber-500/10 text-amber-800 px-2 py-0.5 rounded-sm border border-amber-500/20">
                              <IndianRupee className="h-3 w-3" /> {drive.ctc}
                            </span>
                          )}
                          {drive.location && (
                            <span className="flex items-center gap-1 bg-muted/30 px-2 py-0.5 rounded-sm">
                              <MapPin className="h-3 w-3" /> {drive.location}
                            </span>
                          )}
                        </div>

                        {/* Criteria & Ineligibility reasons */}
                        {!isEligible && reasons.length > 0 ? (
                          <div className="p-2.5 rounded-sm bg-destructive/10 border border-destructive/20 text-[11px] text-destructive space-y-1">
                            <div className="flex items-center gap-1 font-bold">
                              <AlertTriangle className="h-3 w-3" /> Criteria Not Met:
                            </div>
                            <ul className="list-disc pl-4 space-y-0.5">
                              {reasons.map((r, i) => (
                                <li key={i}>{r}</li>
                              ))}
                            </ul>
                          </div>
                        ) : drive.eligibilityCriteria ? (() => {
                          const parsed = parseEligibilityCriteria(drive.eligibilityCriteria)
                          const isStructured = drive.eligibilityCriteria.trim().startsWith("{")
                          return (
                            <div className="p-2 rounded-sm bg-muted/30 border border-border/50 text-[11px] text-muted-foreground line-clamp-2">
                              <span className="font-bold text-foreground">Eligibility: </span>
                              {isStructured && (parsed.minCgpa !== undefined || parsed.allowedBranches) ? (
                                <span>
                                  Min CGPA: {parsed.minCgpa ?? "N/A"}
                                  {parsed.allowedBranches?.length ? ` • ${parsed.allowedBranches.join(", ")}` : ""}
                                </span>
                              ) : (
                                drive.eligibilityCriteria
                              )}
                            </div>
                          )
                        })() : null}
                      </CardContent>
                    </div>

                    <CardFooter className="border-t border-border/40 pt-3 flex items-center justify-between gap-2 text-xs">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setSelectedDetailDrive(drive)}
                        className="h-10 sm:h-9 flex-1 sm:flex-none text-xs font-semibold gap-1 border-border/80 hover:bg-muted/50 cursor-pointer"
                      >
                        <FileText className="h-3.5 w-3.5 text-brown-800" /> Details &amp; JD
                      </Button>

                      {isApplied ? (
                        <Button size="sm" variant="outline" disabled className="h-10 sm:h-9 flex-1 sm:flex-none text-xs font-semibold bg-success/10 text-success border-success/30">
                          Applied
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          onClick={() => openConfirmModal(drive)}
                          disabled={
                            applyingId === drive.id ||
                            !isEligible ||
                            drive.status === "paused" ||
                            drive.status === "closed" ||
                            (drive.deadline ? new Date(drive.deadline) < new Date() : false)
                          }
                          className="h-10 sm:h-9 flex-1 sm:flex-none text-xs font-semibold bg-brown-800 hover:bg-brown-900 text-cream cursor-pointer"
                        >
                          {applyingId === drive.id ? (
                            <span className="flex items-center gap-1.5">
                              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Applying...
                            </span>
                          ) : drive.status === "paused" ? (
                            "Applications Paused"
                          ) : drive.status === "closed" ? (
                            "Drive Closed"
                          ) : drive.deadline && new Date(drive.deadline) < new Date() ? (
                            "Deadline Passed"
                          ) : (
                            "Apply Now"
                          )}
                        </Button>
                      )}
                    </CardFooter>
                  </Card>
                )
              })}
            </div>
          )}
        </TabsContent>

        {/* ════════════════════════════════════════════════════════════════════ */}
        {/* 🚀 TAB 2: MY APPLICATIONS & LIVE PIPELINE                            */}
        {/* ════════════════════════════════════════════════════════════════════ */}
        <TabsContent value="applied" className="space-y-6 m-0">
          {appliedDrives.length === 0 ? (
            <EnhancedEmpty
              icon={Briefcase}
              title="No Applications Submitted"
              description="You haven't applied to any placement drives yet. Browse the Active Drives tab to submit applications."
              variant="illustrated"
            />
          ) : (
            <div className="space-y-6">
              {appliedDrives.map((drive) => {
                const application = drive.applications?.[0]
                const status = application?.status || "applied"
                const stages: Stage[] = buildStudentTimelineStages(drive, status)

                let nextEvent = null
                if (["shortlisted", "test_shortlisted"].includes(status.toLowerCase())) {
                  nextEvent = {
                    label: "Next Round",
                    highlight: "Online Assessment / Coding Test",
                    venue: "Online Portal / College Lab",
                    instructions: "Prepare Data Structures, Algorithms, and Aptitude. Test link will be sent prior to the slot.",
                  }
                } else if (["interview", "interview_round_1"].includes(status.toLowerCase())) {
                  nextEvent = {
                    label: "Next Round",
                    highlight: "Technical Interview 1",
                    venue: "Lab 3 / Seminar Hall",
                    slot: "Slot 10:30 AM",
                    instructions: "Keep 2 hard copies of your verified resume, college ID card, and project demos ready.",
                  }
                } else if (status.toLowerCase() === "interview_round_2") {
                  nextEvent = {
                    label: "Next Round",
                    highlight: "Technical Interview 2 (System Design / Core)",
                    venue: "Lab 3, Panel B",
                    instructions: "Focus on OOPs, Database Management, and your major projects.",
                  }
                } else if (status.toLowerCase() === "hr_round") {
                  nextEvent = {
                    label: "Next Round",
                    highlight: "HR & Managerial Discussion",
                    venue: "Conference Room 1",
                    instructions: "Be prepared with behavioral questions, company background knowledge, and willingness to relocate.",
                  }
                }

                return (
                  <PlacementPipeline
                    key={drive.id}
                    company={drive.company?.name || "Company"}
                    role={drive.role}
                    ctc={drive.ctc}
                    currentStatus={status}
                    stages={stages}
                    nextEvent={nextEvent}
                  />
                )
              })}
              {appliedDrives.some((d) => ["offered", "placed"].includes((d.applications?.[0]?.status || "").toLowerCase())) && (
                <div className="space-y-2 pt-2">
                  {appliedDrives
                    .filter((d) => ["offered", "placed"].includes((d.applications?.[0]?.status || "").toLowerCase()))
                    .map((d) => {
                      const app = d.applications[0]
                      return (
                        <div key={`offer-${app.id}`} className="rounded-md border border-success/30 bg-success/5 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                          <div>
                            <p className="font-bold text-foreground">
                              Offer Details — {d.company?.name} ({d.role})
                            </p>
                            <p className="text-[11px] text-muted-foreground mt-0.5">
                              Type: {app.offerType || "FTE"} • Status: <strong>{app.offerStatus || "PENDING"}</strong>
                              {app.offeredCtc ? ` • CTC: ${app.offeredCtc}` : ""}
                              {app.joiningDate ? ` • Joining: ${new Date(app.joiningDate).toLocaleDateString("en-IN")}` : ""}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            {app.offerLetterUrl && (
                              <Button variant="outline" size="sm" asChild className="h-7 text-[11px]">
                                <a href={app.offerLetterUrl} target="_blank" rel="noreferrer">View Offer Letter</a>
                              </Button>
                            )}
                            {app.offerStatus !== "ACCEPTED" && (
                              <Button
                                size="sm"
                                onClick={async () => {
                                  await api.patch(`/placements/applications/${app.id}/offer`, { offerStatus: "ACCEPTED" })
                                  toast({ title: "Offer Accepted", description: `You accepted the offer from ${d.company?.name}.` })
                                  fetchDrives(true)
                                }}
                                className="h-7 text-[11px] bg-success text-white hover:bg-success/90 cursor-pointer"
                              >
                                Accept Offer
                              </Button>
                            )}
                            {app.offerStatus !== "DECLINED" && app.offerStatus !== "ACCEPTED" && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={async () => {
                                  await api.patch(`/placements/applications/${app.id}/offer`, { offerStatus: "DECLINED" })
                                  toast({ title: "Offer Declined", description: `Recorded your response for ${d.company?.name}.` })
                                  fetchDrives(true)
                                }}
                                className="h-7 text-[11px] text-destructive border-destructive/30 cursor-pointer"
                              >
                                Decline
                              </Button>
                            )}
                          </div>
                        </div>
                      )
                    })}
                </div>
              )}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* ════════════════════════════════════════════════════════════════════ */}
      {/* 📜 DRIVE DETAILS & FULL JOB DESCRIPTION MODAL                       */}
      {/* ════════════════════════════════════════════════════════════════════ */}
      {selectedDetailDrive && (
        <Dialog open={!!selectedDetailDrive} onOpenChange={() => setSelectedDetailDrive(null)}>
          <DialogContent className="w-[calc(100vw-1.5rem)] sm:max-w-[620px] max-h-[90dvh] overflow-y-auto p-0 gap-0 border-border/80">
            <DialogHeader className="p-4 sm:p-6 pb-4 border-b border-border/60 bg-muted/20 text-left">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-md bg-brown-800/10 text-brown-900 border border-brown-800/20 font-bold font-display text-lg">
                  <Building2 className="h-5 w-5 sm:h-6 sm:w-6" />
                </div>
                <div className="min-w-0">
                  <DialogTitle className="text-lg sm:text-xl font-bold font-display text-foreground">
                    {selectedDetailDrive.role}
                  </DialogTitle>
                  <DialogDescription className="text-xs font-semibold text-foreground/80 flex flex-wrap items-center gap-2 mt-0.5">
                    <span>{selectedDetailDrive.company?.name}</span>
                    {selectedDetailDrive.company?.website && (
                      <a
                        href={selectedDetailDrive.company.website.startsWith("http") ? selectedDetailDrive.company.website : `https://${selectedDetailDrive.company.website}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-amber-700 hover:underline flex items-center gap-0.5"
                      >
                        Official Website <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <div className="p-4 sm:p-6 space-y-5 text-xs">
              {/* Highlights & Metadata Rail */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 p-3 rounded-md bg-muted/20 border border-border/60">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">Package (CTC)</span>
                  <span className="text-sm font-bold font-mono text-amber-800 flex items-center gap-0.5 mt-0.5">
                    <IndianRupee className="h-3.5 w-3.5" /> {selectedDetailDrive.ctc || "N/A"}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">Location</span>
                  <span className="text-xs font-semibold text-foreground flex items-center gap-1 mt-0.5">
                    <MapPin className="h-3.5 w-3.5 text-brown-800 shrink-0" /> {selectedDetailDrive.location || "TBA"}
                  </span>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">Drive Date</span>
                  <span className="text-xs font-semibold text-foreground flex items-center gap-1 mt-0.5">
                    <Calendar className="h-3.5 w-3.5 text-brown-800 shrink-0" />
                    {selectedDetailDrive.date ? format(new Date(selectedDetailDrive.date), "dd MMM yyyy") : "TBA"}
                  </span>
                </div>
              </div>

              {/* Application Deadline alert */}
              {selectedDetailDrive.deadline && (
                <div className="p-3 rounded-md bg-amber-500/10 border border-amber-500/20 text-amber-900 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-amber-700" /> Application Deadline:
                  </span>
                  <span className="font-mono font-bold">
                    {format(new Date(selectedDetailDrive.deadline), "dd MMM yyyy, hh:mm a")}
                  </span>
                </div>
              )}

              {/* Full Job Description */}
              <div className="space-y-1.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                  <FileText className="h-4 w-4 text-brown-800" /> Job Description &amp; Responsibilities
                </h4>
                <div className="p-3.5 rounded-md bg-card border border-border/70 leading-relaxed text-foreground/90 whitespace-pre-wrap">
                  {selectedDetailDrive.jobDescription || "No detailed job description uploaded for this drive. Contact T&P cell for queries."}
                </div>
              </div>

              {/* CTC Breakdown & Bond Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">CTC Breakup</h4>
                  <div className="p-3 rounded-md bg-card border border-border/70 text-muted-foreground leading-normal whitespace-pre-wrap">
                    {selectedDetailDrive.ctcBreakup || "Not specified."}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">Bond / Service Agreement</h4>
                  <div className="p-3 rounded-md bg-card border border-border/70 text-muted-foreground leading-normal whitespace-pre-wrap">
                    {selectedDetailDrive.bondDetails || "No bond mentioned."}
                  </div>
                </div>
              </div>

              {/* Selection Process */}
              {selectedDetailDrive.selectionProcess && (
                <div className="space-y-1.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                    <Layers className="h-4 w-4 text-brown-800" /> Selection Process &amp; Rounds
                  </h4>
                  <div className="p-3 rounded-md bg-card border border-border/70 text-muted-foreground leading-normal whitespace-pre-wrap">
                    {selectedDetailDrive.selectionProcess}
                  </div>
                </div>
              )}

              {/* Eligibility Verification */}
              {selectedDetailDrive.eligibilityCriteria && (() => {
                const parsed = parseEligibilityCriteria(selectedDetailDrive.eligibilityCriteria)
                const isStructured = selectedDetailDrive.eligibilityCriteria.trim().startsWith("{")
                return (
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                      <GraduationCap className="h-4 w-4 text-brown-800" /> Eligibility Cutoff Rules
                    </h4>
                    <div className="p-3 rounded-md bg-muted/20 border border-border/70 space-y-1">
                      {isStructured && (parsed.minCgpa !== undefined || parsed.allowedBranches || parsed.maxBacklogs !== undefined) ? (
                        <div>
                          <div><span className="font-bold text-foreground">Min CGPA: </span>{parsed.minCgpa ?? "N/A"}</div>
                          <div><span className="font-bold text-foreground">Allowed Branches: </span>{parsed.allowedBranches?.join(", ") || "All"}</div>
                          <div><span className="font-bold text-foreground">Max Backlogs: </span>{parsed.maxBacklogs ?? 0}</div>
                        </div>
                      ) : (
                        <div>{selectedDetailDrive.eligibilityCriteria}</div>
                      )}
                    </div>
                  </div>
                )
              })()}

              {/* Attachment File Link */}
              {selectedDetailDrive.attachmentUrl && (
                <div className="p-3 rounded-md bg-card border border-border/70">
                  <a
                    href={selectedDetailDrive.attachmentUrl.startsWith("http") ? selectedDetailDrive.attachmentUrl : `https://${selectedDetailDrive.attachmentUrl}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between font-bold text-brown-800 hover:text-amber-700"
                  >
                    <span className="flex items-center gap-2">
                      <FileText className="h-4 w-4" /> Download Official Job Specification Document
                    </span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              )}
            </div>

            <DialogFooter className="p-4 border-t border-border/60 flex-row items-center justify-between gap-2">
              <Button variant="outline" size="sm" className="h-10 sm:h-9 flex-1 sm:flex-none" onClick={() => setSelectedDetailDrive(null)}>
                Close
              </Button>
              {selectedDetailDrive.applications && selectedDetailDrive.applications.length > 0 ? (
                <Button size="sm" variant="outline" disabled className="h-10 sm:h-9 flex-1 sm:flex-none bg-success/10 text-success border-success/30">
                  Applied
                </Button>
              ) : (
                <Button
                  size="sm"
                  onClick={() => {
                    const target = selectedDetailDrive
                    setSelectedDetailDrive(null)
                    openConfirmModal(target)
                  }}
                  disabled={
                    applyingId === selectedDetailDrive.id ||
                    !evaluateEligibility(selectedDetailDrive).isEligible ||
                    selectedDetailDrive.status === "paused" ||
                    selectedDetailDrive.status === "closed" ||
                    (selectedDetailDrive.deadline ? new Date(selectedDetailDrive.deadline) < new Date() : false)
                  }
                  className="h-10 sm:h-9 flex-1 sm:flex-none bg-brown-800 hover:bg-brown-900 text-cream"
                >
                  {selectedDetailDrive.status === "paused"
                    ? "Applications Paused"
                    : selectedDetailDrive.status === "closed"
                    ? "Drive Closed"
                    : selectedDetailDrive.deadline && new Date(selectedDetailDrive.deadline) < new Date()
                    ? "Deadline Passed"
                    : "Apply Now"}
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Confirm & Apply Modal */}
      {confirmApplyDrive && (() => {
        const extPortal = parseExternalPortalConfig(confirmApplyDrive.eligibilityCriteria)
        const missingCustomField = (extPortal.customFields || []).some(
          (f) => !externalCustomResponses[f]?.trim()
        )
        const canSubmitExternal =
          !extPortal.required ||
          (externalAppId.trim().length > 0 &&
            (!extPortal.requireEmail || externalEmail.trim().length > 0) &&
            (!extPortal.requireProofUrl || externalProofUrl.trim().length > 0) &&
            !missingCustomField &&
            externalConfirmed)

        return (
          <Dialog open={!!confirmApplyDrive} onOpenChange={(open) => !open && setConfirmApplyDrive(null)}>
            <DialogContent className="sm:max-w-lg p-0 gap-0 border-border/80 shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
              <DialogHeader className="p-6 pb-4 border-b border-border/50 bg-muted/20 shrink-0">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-sm bg-brown-800/10 text-brown-800 dark:bg-amber-400/10 dark:text-amber-400 border border-brown-800/20 dark:border-amber-400/20 shrink-0">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <DialogTitle className="text-lg font-bold font-display text-foreground">
                      Confirm Application
                    </DialogTitle>
                    <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                      {confirmApplyDrive.company?.name} — {confirmApplyDrive.role} ({confirmApplyDrive.ctc})
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>

              <div className="p-6 space-y-4 overflow-y-auto">
                <div className="rounded-sm border border-border/70 bg-muted/20 p-3.5 space-y-2 text-xs">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    Attached Profile Snapshot
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-muted-foreground">Branch:</span>{" "}
                      <span className="font-semibold text-foreground">{studentProfile?.branch || "—"}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">CGPA:</span>{" "}
                      <span className="font-mono font-semibold text-foreground">
                        {studentProfile?.cgpa?.toFixed(2) ?? "—"}
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Roll No:</span>{" "}
                      <span className="font-mono font-semibold text-foreground">
                        {studentProfile?.rollNo || studentProfile?.admissionId || "—"}
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Deadline:</span>{" "}
                      <span className="font-mono font-semibold text-foreground">
                        {confirmApplyDrive.deadline
                          ? format(new Date(confirmApplyDrive.deadline), "dd MMM yyyy")
                          : "Open"}
                      </span>
                    </div>
                  </div>
                </div>

                {studentProfile?.resumeLink ? (
                  <div className="flex items-center justify-between rounded-sm border border-success/30 bg-success/10 px-3.5 py-2.5 text-xs">
                    <span className="font-semibold text-success flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4" /> Resume Attached
                    </span>
                    <a
                      href={studentProfile.resumeLink}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono text-[11px] font-semibold text-brown-800 dark:text-amber-400 hover:underline inline-flex items-center gap-1"
                    >
                      Preview <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                ) : (
                  <div className="rounded-sm border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs space-y-1">
                    <p className="font-semibold text-destructive flex items-center gap-1.5">
                      <AlertCircle className="h-4 w-4" /> Resume Required
                    </p>
                    <p className="text-muted-foreground">
                      Add your resume link in{" "}
                      <Link href="/student/profile" className="font-semibold text-brown-800 dark:text-amber-400 underline">
                        My Profile
                      </Link>{" "}
                      before submitting this application.
                    </p>
                  </div>
                )}

                {extPortal.required && (
                  <div className="rounded-sm border border-amber-500/30 bg-amber-500/5 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-brown-800 dark:text-amber-400">
                          External Portal Registration Required
                        </p>
                        {extPortal.instructions && (
                          <p className="text-xs text-muted-foreground mt-0.5">{extPortal.instructions}</p>
                        )}
                      </div>
                      {extPortal.portalUrl && (
                        <Button size="sm" variant="outline" asChild className="h-8 text-xs cursor-pointer">
                          <a href={extPortal.portalUrl} target="_blank" rel="noreferrer">
                            Open Company Portal <ExternalLink className="ml-1.5 h-3 w-3" />
                          </a>
                        </Button>
                      )}
                    </div>

                    <div className="space-y-2.5 pt-2 border-t border-border/50">
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold uppercase tracking-wider text-foreground">
                          {extPortal.idLabel || "External Application ID"} <span className="text-destructive">*</span>
                        </label>
                        <Input
                          value={externalAppId}
                          onChange={(e) => setExternalAppId(e.target.value)}
                          placeholder={`Enter your ${extPortal.idLabel || "Application ID"}`}
                          className="h-9 bg-card font-mono text-xs"
                        />
                      </div>

                      {extPortal.requireEmail && (
                        <div className="space-y-1">
                          <label className="text-[11px] font-bold uppercase tracking-wider text-foreground">
                            Registered Portal Email <span className="text-destructive">*</span>
                          </label>
                          <Input
                            type="email"
                            value={externalEmail}
                            onChange={(e) => setExternalEmail(e.target.value)}
                            placeholder="Email used on company portal"
                            className="h-9 bg-card font-mono text-xs"
                          />
                        </div>
                      )}

                      {extPortal.requireProofUrl && (
                        <div className="space-y-1">
                          <label className="text-[11px] font-bold uppercase tracking-wider text-foreground">
                            Confirmation Proof / Screenshot Link <span className="text-destructive">*</span>
                          </label>
                          <Input
                            value={externalProofUrl}
                            onChange={(e) => setExternalProofUrl(e.target.value)}
                            placeholder="https://drive.google.com/..."
                            className="h-9 bg-card font-mono text-xs"
                          />
                        </div>
                      )}

                      {(extPortal.customFields || []).map((field) => (
                        <div key={field} className="space-y-1">
                          <label className="text-[11px] font-bold uppercase tracking-wider text-foreground">
                            {field} <span className="text-destructive">*</span>
                          </label>
                          <Input
                            value={externalCustomResponses[field] || ""}
                            onChange={(e) =>
                              setExternalCustomResponses((prev) => ({
                                ...prev,
                                [field]: e.target.value,
                              }))
                            }
                            placeholder={`Enter ${field}`}
                            className="h-9 bg-card text-xs"
                          />
                        </div>
                      ))}

                      <label className="flex items-start gap-2 pt-1 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={externalConfirmed}
                          onChange={(e) => setExternalConfirmed(e.target.checked)}
                          className="mt-0.5 h-3.5 w-3.5 rounded border-border"
                        />
                        <span className="text-muted-foreground">
                          I confirm that I have registered on the company&apos;s external portal and entered the exact ID above.
                        </span>
                      </label>
                    </div>
                  </div>
                )}
              </div>

              <DialogFooter className="p-6 pt-4 border-t border-border/50 flex items-center justify-end gap-2 shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setConfirmApplyDrive(null)}
                  disabled={applyingId === confirmApplyDrive.id}
                  className="cursor-pointer"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  disabled={
                    applyingId === confirmApplyDrive.id ||
                    !studentProfile?.resumeLink ||
                    !canSubmitExternal
                  }
                  onClick={async () => {
                    const driveId = confirmApplyDrive.id
                    await handleApply(
                      driveId,
                      extPortal.required
                        ? {
                            externalApplicationId: externalAppId.trim(),
                            externalEmail: externalEmail.trim() || undefined,
                            proofUrl: externalProofUrl.trim() || undefined,
                            customResponses: externalCustomResponses,
                          }
                        : undefined
                    )
                    setConfirmApplyDrive(null)
                  }}
                  className="min-w-[150px] font-semibold bg-brown-800 hover:bg-brown-900 text-cream cursor-pointer"
                >
                  {applyingId === confirmApplyDrive.id ? (
                    <span className="flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" /> Submitting...
                    </span>
                  ) : (
                    "Confirm & Apply"
                  )}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )
      })()}
    </div>
  )
}
