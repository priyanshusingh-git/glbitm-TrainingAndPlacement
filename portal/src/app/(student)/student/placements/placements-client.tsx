"use client"

import React, { useEffect, useState, useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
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
  AlertTriangle
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { api } from "@/lib/api"
import { format } from "date-fns"
import { PageHeader } from "@/components/layout/page-header"
import { EnhancedEmpty } from "@/components/ui/enhanced-empty"
import { LoadingGrid } from "@/components/ui/loading-states"
import { PlacementPipeline, Stage } from "@/modules/students/components/placement-pipeline"
import { useNotifications } from "@/contexts/notification-context"
import { cn } from "@/lib/utils"

export default function PlacementsPage() {
  const [drives, setDrives] = useState<any[]>([])
  const [studentProfile, setStudentProfile] = useState<any | null>(null)
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [applyingId, setApplyingId] = useState<string | null>(null)
  const { toast } = useToast()
  const { notifications } = useNotifications()

  useEffect(() => {
    fetchInitialData()
  }, [])

  // Auto-refresh drives when a new notification arrives
  useEffect(() => {
    if (notifications.length > 0) {
      fetchDrives(true)
    }
  }, [notifications.length])

  const fetchInitialData = async () => {
    try {
      setLoading(true)
      const [drivesData, profileData] = await Promise.all([
        api.get("/placements"),
        api.get("/students/me/profile").catch(() => null),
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
      const data = await api.get("/placements")
      setDrives(Array.isArray(data) ? data : [])
    } catch (error) {
      console.error(error)
    } finally {
      if (!silent) setLoading(false)
    }
  }

  const handleApply = async (driveId: string) => {
    try {
      setApplyingId(driveId)
      await api.post("/placements/apply", { driveId })
      toast({
        title: "Application Submitted 🎉",
        description: "Your application has been registered successfully. Check the Applied Drives tab for your live progress tracker.",
      })
      fetchInitialData()
    } catch (error: any) {
      toast({
        title: "Application Failed",
        description: error.message || "Failed to apply for this placement drive.",
        variant: "destructive",
      })
    } finally {
      setApplyingId(null)
    }
  }

  // Calculate Eligibility for a drive
  const evaluateEligibility = (drive: any) => {
    if (!studentProfile) return { isEligible: true, reasons: [] }

    const reasons: string[] = []
    let criteria: any = {}
    if (drive.eligibilityCriteria) {
      try {
        if (drive.eligibilityCriteria.startsWith("{")) {
          criteria = JSON.parse(drive.eligibilityCriteria)
        } else {
          const match = drive.eligibilityCriteria.match(/cgpa\s*[≥>=]\s*([\d.]+)/i)
          if (match) criteria.minCgpa = parseFloat(match[1])
        }
      } catch (e) {}
    }

    const studentCgpa = studentProfile.cgpa || 0
    const studentBranch = studentProfile.branch || ""
    const totalBacklogs = (studentProfile.semesterResults || []).reduce(
      (acc: number, sem: any) => acc + (sem.backlogs || 0),
      0
    )

    if (criteria.minCgpa !== undefined && studentCgpa < criteria.minCgpa) {
      reasons.push(`Requires CGPA ≥ ${criteria.minCgpa} (Your CGPA: ${studentCgpa || "N/A"})`)
    }

    if (criteria.allowedBranches && criteria.allowedBranches.length > 0 && studentBranch) {
      const allowed = criteria.allowedBranches.some((b: string) => b.toLowerCase() === studentBranch.toLowerCase())
      if (!allowed) {
        reasons.push(`Eligible branches: ${criteria.allowedBranches.join(", ")} (Your Branch: ${studentBranch})`)
      }
    }

    if (criteria.maxBacklogs !== undefined && totalBacklogs > criteria.maxBacklogs) {
      reasons.push(`Max ${criteria.maxBacklogs} backlogs allowed (Your Active Backlogs: ${totalBacklogs})`)
    }

    return {
      isEligible: reasons.length === 0,
      reasons,
    }
  }

  const filteredDrives = useMemo(() => {
    return drives.filter(
      (d) =>
        d.company?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.role?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.location?.toLowerCase().includes(searchQuery.toLowerCase())
    )
  }, [drives, searchQuery])

  const activeDrives = filteredDrives.filter((d) => d.status !== "completed")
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

      {/* Search Bar */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search company, role, or location..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-9 text-xs bg-card border-border/70"
          />
        </div>
      </div>

      <Tabs defaultValue="all" className="w-full space-y-6">
        <TabsList className="w-full sm:w-auto h-auto justify-start rounded-md border border-border/70 bg-card p-1 flex gap-1 shadow-xs">
          <TabsTrigger
            value="all"
            className="group h-auto rounded-sm px-4 py-2 text-xs font-semibold text-muted-foreground data-[state=active]:bg-brown-800 data-[state=active]:text-cream flex items-center gap-2 cursor-pointer"
          >
            <Briefcase className="h-4 w-4" />
            <span>Active Drives</span>
            <span className="ml-1 rounded-full bg-muted/80 px-2 py-0.5 text-[10px] font-bold font-mono group-data-[state=active]:bg-amber-500/20 group-data-[state=active]:text-amber-200">
              {activeDrives.length}
            </span>
          </TabsTrigger>

          <TabsTrigger
            value="applied"
            className="group h-auto rounded-sm px-4 py-2 text-xs font-semibold text-muted-foreground data-[state=active]:bg-brown-800 data-[state=active]:text-cream flex items-center gap-2 cursor-pointer"
          >
            <Clock className="h-4 w-4" />
            <span>My Applications &amp; Pipeline</span>
            <span className="ml-1 rounded-full bg-muted/80 px-2 py-0.5 text-[10px] font-bold font-mono group-data-[state=active]:bg-amber-500/20 group-data-[state=active]:text-amber-200">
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

                          <div className="flex flex-col items-end gap-1">
                            {isApplied ? (
                              <Badge className="bg-brown-800 text-cream font-bold text-[10px] uppercase tracking-wider">
                                Applied ({appStatus || "Submitted"})
                              </Badge>
                            ) : isEligible ? (
                              <Badge className="bg-emerald-500/10 text-emerald-700 border-emerald-500/30 font-bold text-[10px] uppercase tracking-wider">
                                Eligible ✅
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="bg-rose-500/10 text-rose-700 border-rose-500/30 font-bold text-[10px] uppercase tracking-wider">
                                Ineligible ⚠️
                              </Badge>
                            )}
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
                          <div className="p-2.5 rounded-sm bg-rose-500/10 border border-rose-500/20 text-[11px] text-rose-800 space-y-1">
                            <div className="flex items-center gap-1 font-bold">
                              <AlertTriangle className="h-3 w-3" /> Criteria Not Met:
                            </div>
                            <ul className="list-disc pl-4 space-y-0.5">
                              {reasons.map((r, i) => (
                                <li key={i}>{r}</li>
                              ))}
                            </ul>
                          </div>
                        ) : drive.eligibilityCriteria ? (
                          <div className="p-2 rounded-sm bg-muted/30 border border-border/50 text-[11px] text-muted-foreground line-clamp-2">
                            <span className="font-bold text-foreground">Eligibility: </span>
                            {drive.eligibilityCriteria.startsWith("{") ? (
                              <span>
                                Min CGPA: {JSON.parse(drive.eligibilityCriteria).minCgpa || "N/A"} •{" "}
                                {(JSON.parse(drive.eligibilityCriteria).allowedBranches || []).join(", ")}
                              </span>
                            ) : (
                              drive.eligibilityCriteria
                            )}
                          </div>
                        ) : null}
                      </CardContent>
                    </div>

                    <CardFooter className="border-t border-border/40 pt-3 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <Calendar className="h-3.5 w-3.5" />
                        <span>{drive.date ? format(new Date(drive.date), "dd MMM yyyy") : "TBA"}</span>
                      </div>

                      {isApplied ? (
                        <Button size="sm" variant="outline" disabled className="h-8 text-xs font-semibold">
                          Applied ✅
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          onClick={() => handleApply(drive.id)}
                          disabled={applyingId === drive.id || !isEligible}
                          className="h-8 text-xs font-semibold bg-brown-800 hover:bg-brown-900 text-cream cursor-pointer"
                        >
                          {applyingId === drive.id ? (
                            <span className="flex items-center gap-1.5">
                              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Applying...
                            </span>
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
                const stages = buildStagesForApplication(status)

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
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
