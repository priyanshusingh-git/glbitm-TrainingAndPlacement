"use client"

import React, { useState, useEffect, useMemo } from "react"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  PrestigeDialogHeader,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Building2,
  Users,
  Search,
  Download,
  Upload,
  Calendar,
  IndianRupee,
  MapPin,
  CheckCircle2,
  XCircle,
  Clock,
  Briefcase,
  ExternalLink,
  ChevronRight,
  Filter,
  UserCheck,
  Award,
  Sparkles,
  ArrowRight,
  Loader2,
  FileSpreadsheet,
  Layers,
  Code2,
  Phone,
  Mail,
  AlertCircle
} from "lucide-react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { api } from "@/lib/api"
import { useToast } from "@/hooks/use-toast"
import { exportToCSV } from "@/lib/export-utils"
import { cn } from "@/lib/utils"
import { format } from "date-fns"

export interface DriveOperationsDrawerProps {
  drive: {
    id: string
    role: string
    ctc?: string
    location?: string
    date?: string | Date
    eligibilityCriteria?: string
    status: string
    company: {
      id?: string
      name: string
      logo?: string
    }
  } | null
  isOpen: boolean
  onClose: () => void
  onDriveUpdated?: () => void
}

const STAGES = [
  { id: "applied", label: "Applied", color: "bg-muted/60 text-muted-foreground border-border" },
  { id: "shortlisted", label: "Test Shortlisted", color: "bg-amber-500/10 text-amber-700 border-amber-500/30" },
  { id: "interview_round_1", label: "Tech Round 1", color: "bg-amber-500/10 text-amber-800 border-amber-500/30" },
  { id: "interview_round_2", label: "Tech Round 2", color: "bg-brown-800/10 text-brown-800 border-brown-800/30" },
  { id: "hr_round", label: "HR Round", color: "bg-purple-500/10 text-purple-700 border-purple-500/30" },
  { id: "placed", label: "Placed / Offered", color: "bg-emerald-500/10 text-emerald-700 border-emerald-500/30" },
  { id: "rejected", label: "Not Selected", color: "bg-rose-500/10 text-rose-700 border-rose-500/30" },
]

export function DriveOperationsDrawer({
  drive,
  isOpen,
  onClose,
  onDriveUpdated,
}: DriveOperationsDrawerProps) {
  const { toast } = useToast()
  const [applications, setApplications] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [stageFilter, setStageFilter] = useState("all")
  const [branchFilter, setBranchFilter] = useState("all")
  const [minCgpaFilter, setMinCgpaFilter] = useState("all")
  const [selectedIds, setSelectedIds] = useState<string[]>([])

  // Modal Dialog states
  const [isBulkMoveOpen, setIsBulkMoveOpen] = useState(false)
  const [isImportShortlistOpen, setIsImportShortlistOpen] = useState(false)
  const [bulkTargetStage, setBulkTargetStage] = useState("shortlisted")
  const [bulkVenue, setBulkVenue] = useState("")
  const [bulkSlot, setBulkSlot] = useState("")
  const [bulkRemarks, setBulkRemarks] = useState("")
  const [importText, setImportText] = useState("")
  const [importTargetStage, setImportTargetStage] = useState("shortlisted")
  const [submittingBulk, setSubmittingBulk] = useState(false)

  // Candidate Inspection Sheet
  const [inspectedCandidate, setInspectedCandidate] = useState<any | null>(null)

  useEffect(() => {
    if (isOpen && drive?.id) {
      fetchApplications()
      setSelectedIds([])
    }
  }, [isOpen, drive?.id])

  const fetchApplications = async () => {
    if (!drive?.id) return
    try {
      setLoading(true)
      const data = await api.get(`/placements/applications?driveId=${drive.id}`)
      setApplications(data)
    } catch (error: any) {
      toast({
        title: "Failed to load candidates",
        description: error.message || "Could not retrieve drive applications",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  // Parse custom criteria if present
  const criteriaObj = useMemo(() => {
    if (!drive?.eligibilityCriteria) return null
    try {
      if (drive.eligibilityCriteria.startsWith("{")) {
        return JSON.parse(drive.eligibilityCriteria)
      }
    } catch (e) {}
    return null
  }, [drive?.eligibilityCriteria])

  // Conversion Funnel Metrics
  const funnelCounts = useMemo(() => {
    const counts: Record<string, number> = {
      applied: 0,
      shortlisted: 0,
      interview_round_1: 0,
      interview_round_2: 0,
      hr_round: 0,
      placed: 0,
      rejected: 0,
    }
    applications.forEach((app) => {
      const st = app.status?.toLowerCase()
      if (st === "offered") counts.placed = (counts.placed || 0) + 1
      else if (counts[st] !== undefined) counts[st]++
      else counts.applied++
    })
    return counts
  }, [applications])

  // Filtered applications
  const filteredApplications = useMemo(() => {
    return applications.filter((app) => {
      const student = app.student
      const name = student?.user?.name || ""
      const email = student?.user?.email || ""
      const roll = student?.rollNo || ""
      const branch = student?.branch || ""
      const cgpa = student?.cgpa || 0

      const matchesSearch =
        name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        roll.toLowerCase().includes(searchQuery.toLowerCase())

      const matchesStage =
        stageFilter === "all" ||
        app.status?.toLowerCase() === stageFilter.toLowerCase() ||
        (stageFilter === "placed" && ["offered", "placed"].includes(app.status?.toLowerCase()))

      const matchesBranch = branchFilter === "all" || branch.toLowerCase() === branchFilter.toLowerCase()

      let matchesCgpa = true
      if (minCgpaFilter !== "all") {
        const threshold = parseFloat(minCgpaFilter)
        matchesCgpa = cgpa >= threshold
      }

      return matchesSearch && matchesStage && matchesBranch && matchesCgpa
    })
  }, [applications, searchQuery, stageFilter, branchFilter, minCgpaFilter])

  // Distinct branches for filter
  const availableBranches = useMemo(() => {
    const branches = new Set<string>()
    applications.forEach((a) => {
      if (a.student?.branch) branches.add(a.student.branch)
    })
    return Array.from(branches)
  }, [applications])

  // Selection handlers
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(filteredApplications.map((a) => a.id))
    } else {
      setSelectedIds([])
    }
  }

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  // Single candidate status update
  const handleUpdateStatus = async (
    applicationId: string,
    newStatus: string,
    extra?: { venue?: string; slot?: string; remarks?: string }
  ) => {
    const previous = [...applications]
    setApplications((prev) =>
      prev.map((app) => (app.id === applicationId ? { ...app, status: newStatus } : app))
    )

    try {
      await api.patch(`/placements/applications/${applicationId}`, {
        status: newStatus,
        interviewVenue: extra?.venue,
        interviewSlot: extra?.slot,
        remarks: extra?.remarks,
      })
      toast({
        title: "Candidate Updated",
        description: `Status changed to ${newStatus.toUpperCase().replace(/_/g, " ")}.`,
      })
      onDriveUpdated?.()
    } catch (error: any) {
      setApplications(previous)
      toast({
        title: "Update Failed",
        description: error.message || "Failed to change candidate status",
        variant: "destructive",
      })
    }
  }

  // Bulk status update
  const handleExecuteBulkUpdate = async () => {
    if (selectedIds.length === 0) return
    try {
      setSubmittingBulk(true)
      await api.post("/placements/applications/bulk-update", {
        applicationIds: selectedIds,
        newStatus: bulkTargetStage,
        driveId: drive?.id,
        interviewVenue: bulkVenue,
        interviewSlot: bulkSlot,
        remarks: bulkRemarks,
      })

      toast({
        title: "Batch Update Complete",
        description: `Successfully moved ${selectedIds.length} candidate(s) to ${bulkTargetStage.toUpperCase().replace(/_/g, " ")}.`,
      })

      setIsBulkMoveOpen(false)
      setSelectedIds([])
      setBulkVenue("")
      setBulkSlot("")
      setBulkRemarks("")
      fetchApplications()
      onDriveUpdated?.()
    } catch (error: any) {
      toast({
        title: "Bulk Update Error",
        description: error.message || "Failed to update selected candidates",
        variant: "destructive",
      })
    } finally {
      setSubmittingBulk(false)
    }
  }

  // Bulk Shortlist via text paste / CSV identifiers
  const handleExecuteImportShortlist = async () => {
    if (!importText.trim() || !drive?.id) return

    // Split by newlines, commas, tabs, spaces
    const identifiers = importText
      .split(/[\n,\t\s]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0)

    if (identifiers.length === 0) {
      toast({ title: "No entries", description: "Please enter roll numbers or emails.", variant: "destructive" })
      return
    }

    try {
      setSubmittingBulk(true)
      const res = await api.post("/placements/applications/bulk-shortlist", {
        driveId: drive.id,
        identifiers,
        targetStatus: importTargetStage,
        interviewVenue: bulkVenue,
        interviewSlot: bulkSlot,
      })

      toast({
        title: "Shortlist Applied",
        description: `Matched & moved ${res.matchedCount} student(s) to ${importTargetStage.toUpperCase().replace(/_/g, " ")}.`,
      })

      setIsImportShortlistOpen(false)
      setImportText("")
      fetchApplications()
      onDriveUpdated?.()
    } catch (error: any) {
      toast({
        title: "Import Error",
        description: error.message || "Could not process shortlist import",
        variant: "destructive",
      })
    } finally {
      setSubmittingBulk(false)
    }
  }

  // Standard College Roster CSV Export
  const handleExportRoster = () => {
    if (applications.length === 0) return

    const exportData = applications.map((app, idx) => {
      const st = app.student
      const totalBacklogs = (st?.semesterResults || []).reduce(
        (acc: number, sem: any) => acc + (sem.backlogs || 0),
        0
      )

      return {
        "S.No": idx + 1,
        "Roll Number": st?.rollNo || "N/A",
        "Student Name": st?.user?.name || "N/A",
        "Official Email": st?.user?.email || "N/A",
        "Mobile Number": st?.mobileNo || "N/A",
        "Branch / Dept": st?.branch || "N/A",
        "B.Tech CGPA": st?.cgpa || "N/A",
        "10th Percentage": st?.class10Percentage ? `${st.class10Percentage}%` : "N/A",
        "12th / Diploma %": st?.class12Percentage ? `${st.class12Percentage}%` : "N/A",
        "Active Backlogs": totalBacklogs,
        "Current Stage": app.status?.toUpperCase() || "APPLIED",
        "Application Date": app.appliedAt ? format(new Date(app.appliedAt), "yyyy-MM-dd HH:mm") : "N/A",
      }
    })

    const safeRole = drive?.role?.replace(/[^a-zA-Z0-9]/g, "_") || "Drive"
    const safeCompany = drive?.company?.name?.replace(/[^a-zA-Z0-9]/g, "_") || "Company"
    exportToCSV(
      exportData,
      `GL_Bajaj_${safeCompany}_${safeRole}_Applicants_Master`,
      [
        { key: "S.No", label: "S.No" },
        { key: "Roll Number", label: "Roll Number" },
        { key: "Student Name", label: "Student Name" },
        { key: "Official Email", label: "Official Email" },
        { key: "Mobile Number", label: "Mobile Number" },
        { key: "Branch / Dept", label: "Branch / Dept" },
        { key: "B.Tech CGPA", label: "B.Tech CGPA" },
        { key: "10th Percentage", label: "10th Percentage" },
        { key: "12th / Diploma %", label: "12th / Diploma %" },
        { key: "Active Backlogs", label: "Active Backlogs" },
        { key: "Current Stage", label: "Current Stage" },
        { key: "Application Date", label: "Application Date" },
      ]
    )
  }

  const getStatusBadge = (status: string) => {
    const normalized = status?.toLowerCase()
    const found = STAGES.find((s) => s.id === normalized)
    if (found) {
      return (
        <Badge variant="outline" className={cn("text-[10px] font-bold uppercase tracking-wider py-0.5", found.color)}>
          {found.label}
        </Badge>
      )
    }
    return (
      <Badge variant="outline" className="text-[10px] font-bold uppercase tracking-wider">
        {status}
      </Badge>
    )
  }

  if (!drive) return null

  return (
    <>
      <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
        <SheetContent side="right" className="w-full sm:max-w-4xl lg:max-w-5xl p-0 flex flex-col h-full bg-background border-l border-border/80 shadow-2xl z-50">
          {/* Header Bar */}
          <SheetHeader className="p-6 pb-4 border-b border-border/70 bg-muted/20 flex flex-col gap-4 shrink-0 text-left">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-brown-800/10 border border-brown-800/20 text-brown-900 shadow-sm">
                  <Building2 className="h-6 w-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <SheetTitle className="text-xl font-bold font-display text-foreground">
                      {drive.role}
                    </SheetTitle>
                    <Badge variant="outline" className="font-bold text-brown-800 bg-brown-800/10 border-brown-800/30 text-xs">
                      {drive.company?.name}
                    </Badge>
                  </div>
                  <SheetDescription asChild>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground mt-1 font-medium">
                      {drive.ctc && (
                        <span className="flex items-center gap-1 text-foreground font-semibold">
                          <IndianRupee className="h-3.5 w-3.5 text-amber-600" /> {drive.ctc}
                        </span>
                      )}
                      {drive.location && (
                        <span className="flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" /> {drive.location}
                        </span>
                      )}
                      {drive.date && (
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" /> {format(new Date(drive.date), "dd MMM yyyy, hh:mm a")}
                        </span>
                      )}
                      <span className="flex items-center gap-1 font-semibold text-brown-800">
                        <Users className="h-3.5 w-3.5" /> {applications.length} Total Applicants
                      </span>
                    </div>
                  </SheetDescription>
                </div>
              </div>

              {/* Top Quick Actions */}
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleExportRoster}
                  disabled={applications.length === 0}
                  className="h-9 gap-1.5 font-semibold text-xs border-border/80 hover:bg-muted/60"
                >
                  <Download className="h-3.5 w-3.5" /> Export Roster (Excel)
                </Button>
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => setIsImportShortlistOpen(true)}
                  className="h-9 gap-1.5 font-semibold text-xs shadow-sm bg-brown-800 hover:bg-brown-900 text-cream"
                >
                  <Upload className="h-3.5 w-3.5" /> Import Shortlist
                </Button>
              </div>
            </div>

            {/* Interactive Conversion Funnel Stage Pills */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-1.5 pt-2">
              {STAGES.map((st) => {
                const count = funnelCounts[st.id] || 0
                const isActive = stageFilter === st.id
                return (
                  <button
                    key={st.id}
                    onClick={() => setStageFilter(isActive ? "all" : st.id)}
                    className={cn(
                      "flex flex-col items-start p-2 rounded-sm border transition-all text-left cursor-pointer",
                      isActive
                        ? "border-brown-800 bg-brown-800/10 ring-1 ring-brown-800 shadow-xs"
                        : "border-border/60 bg-card hover:bg-muted/40"
                    )}
                  >
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider truncate w-full">
                      {st.label}
                    </span>
                    <div className="flex items-baseline justify-between w-full mt-0.5">
                      <span className="text-sm font-bold text-foreground tabular-nums">{count}</span>
                      {applications.length > 0 && (
                        <span className="text-[9px] text-muted-foreground font-mono">
                          {Math.round((count / applications.length) * 100)}%
                        </span>
                      )}
                    </div>
                  </button>
                )
              })}
            </div>
          </SheetHeader>

          {/* Search, Filters, and Bulk Action Toolbar */}
          <div className="p-4 border-b border-border/60 bg-card flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2 flex-1 min-w-[260px] max-w-md">
              <div className="relative w-full">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  placeholder="Search student by name, roll no, or email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 h-8.5 text-xs bg-muted/20 border-border/70"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {/* Branch Filter */}
              <Select value={branchFilter} onValueChange={setBranchFilter}>
                <SelectTrigger className="h-8.5 text-xs w-[130px] border-border/70">
                  <SelectValue placeholder="Branch" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Branches</SelectItem>
                  {availableBranches.map((b) => (
                    <SelectItem key={b} value={b}>
                      {b}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* CGPA Filter */}
              <Select value={minCgpaFilter} onValueChange={setMinCgpaFilter}>
                <SelectTrigger className="h-8.5 text-xs w-[120px] border-border/70">
                  <SelectValue placeholder="Cutoff CGPA" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All CGPA</SelectItem>
                  <SelectItem value="7.0">CGPA ≥ 7.0</SelectItem>
                  <SelectItem value="7.5">CGPA ≥ 7.5</SelectItem>
                  <SelectItem value="8.0">CGPA ≥ 8.0</SelectItem>
                  <SelectItem value="8.5">CGPA ≥ 8.5</SelectItem>
                </SelectContent>
              </Select>

              {/* Bulk Action Trigger */}
              {selectedIds.length > 0 && (
                <Button
                  size="sm"
                  onClick={() => setIsBulkMoveOpen(true)}
                  className="h-8.5 text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white shadow-sm gap-1.5 animate-pulse"
                >
                  <ArrowRight className="h-3.5 w-3.5" /> Advance {selectedIds.length} Selected
                </Button>
              )}
            </div>
          </div>

          {/* Main Candidate Table */}
          <div className="flex-1 overflow-y-auto min-h-[300px] relative">
            {loading ? (
              <div className="flex flex-col items-center justify-center h-64 gap-3">
                <Loader2 className="h-8 w-8 animate-spin text-brown-800" />
                <p className="text-xs text-muted-foreground font-medium">Loading candidate applications...</p>
              </div>
            ) : filteredApplications.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-12 text-center h-full">
                <div className="rounded-full bg-muted/40 p-4 mb-3">
                  <Users className="h-8 w-8 text-muted-foreground/40" />
                </div>
                <h4 className="text-base font-bold text-foreground">No Candidates Found</h4>
                <p className="text-xs text-muted-foreground max-w-sm mt-1">
                  {applications.length === 0
                    ? "No students have applied for this drive yet."
                    : "No applicants match the current search or filters. Try adjusting your query."}
                </p>
                {applications.length > 0 && (
                  <Button
                    variant="link"
                    size="sm"
                    onClick={() => {
                      setSearchQuery("")
                      setStageFilter("all")
                      setBranchFilter("all")
                      setMinCgpaFilter("all")
                    }}
                    className="mt-2 text-xs font-semibold text-brown-800"
                  >
                    Clear all filters
                  </Button>
                )}
              </div>
            ) : (
              <Table>
                <TableHeader className="bg-muted/40 sticky top-0 z-10 border-b border-border/70">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="w-[40px] pl-4">
                      <Checkbox
                        checked={
                          filteredApplications.length > 0 &&
                          selectedIds.length === filteredApplications.length
                        }
                        onCheckedChange={handleSelectAll}
                        aria-label="Select all"
                      />
                    </TableHead>
                    <TableHead className="min-w-[220px]">Candidate Details</TableHead>
                    <TableHead className="min-w-[100px]">Academic Standing</TableHead>
                    <TableHead className="min-w-[120px]">Projects & Skills</TableHead>
                    <TableHead className="min-w-[140px]">Current Stage</TableHead>
                    <TableHead className="text-right pr-6 min-w-[130px]">Stage Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredApplications.map((app) => {
                    const st = app.student
                    const totalBacklogs = (st?.semesterResults || []).reduce(
                      (acc: number, sem: any) => acc + (sem.backlogs || 0),
                      0
                    )
                    const isSelected = selectedIds.includes(app.id)

                    return (
                      <TableRow
                        key={app.id}
                        className={cn(
                          "transition-colors hover:bg-muted/30",
                          isSelected && "bg-brown-800/5"
                        )}
                      >
                        <TableCell className="pl-4">
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={() => handleToggleSelect(app.id)}
                            aria-label={`Select ${st?.user?.name}`}
                          />
                        </TableCell>

                        {/* Candidate Identity */}
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar className="h-9 w-9 border border-border/60 shrink-0">
                              <AvatarFallback className="bg-brown-800/10 text-brown-900 font-bold text-xs">
                                {st?.user?.name
                                  ?.split(" ")
                                  .map((n: string) => n[0])
                                  .join("")
                                  .substring(0, 2)
                                  .toUpperCase() || "ST"}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex flex-col">
                              <button
                                onClick={() => setInspectedCandidate(app)}
                                className="font-bold text-sm text-foreground hover:text-brown-800 text-left transition-colors flex items-center gap-1.5 group cursor-pointer"
                              >
                                <span>{st?.user?.name || "Unnamed Student"}</span>
                                <ChevronRight className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                              </button>
                              <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                                <span className="font-mono font-semibold text-foreground/80">
                                  {st?.rollNo || "No Roll No"}
                                </span>
                                <span>•</span>
                                <span>{st?.user?.email}</span>
                              </div>
                            </div>
                          </div>
                        </TableCell>

                        {/* Academic Standing */}
                        <TableCell>
                          <div className="flex flex-col gap-1">
                            <div className="flex items-center gap-1.5">
                              <Badge variant="outline" className="font-bold text-xs bg-card">
                                CGPA: {st?.cgpa || "—"}
                              </Badge>
                              <span className="text-xs font-semibold text-muted-foreground">
                                {st?.branch || "B.Tech"}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 text-[10px]">
                              <span
                                className={cn(
                                  "font-bold uppercase tracking-wider px-1.5 py-0.2 rounded-xs border",
                                  totalBacklogs === 0
                                    ? "bg-emerald-500/10 text-emerald-700 border-emerald-500/20"
                                    : "bg-rose-500/10 text-rose-700 border-rose-500/20"
                                )}
                              >
                                {totalBacklogs === 0 ? "0 Backlogs" : `${totalBacklogs} Backlogs`}
                              </span>
                              {st?.class10Percentage && (
                                <span className="text-muted-foreground font-mono">10th: {st.class10Percentage}%</span>
                              )}
                            </div>
                          </div>
                        </TableCell>

                        {/* Projects & Profiles */}
                        <TableCell>
                          <div className="flex flex-col gap-1 text-xs">
                            <div className="flex items-center gap-1.5">
                              <span className="font-semibold text-foreground">
                                {st?.projects?.length || 0} Projects
                              </span>
                              {st?.projects?.[0]?.techStack?.[0] && (
                                <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                                  {st.projects[0].techStack[0]}
                                </Badge>
                              )}
                            </div>
                            {st?.codingProfiles?.length > 0 && (
                              <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                                <Code2 className="h-3 w-3 text-amber-600" />
                                <span className="font-mono">
                                  {st.codingProfiles.map((cp: any) => `${cp.platform}: ${cp.rating || 'Active'}`).join(', ')}
                                </span>
                              </div>
                            )}
                          </div>
                        </TableCell>

                        {/* Status Badge */}
                        <TableCell>{getStatusBadge(app.status)}</TableCell>

                        {/* Stage Action Selector */}
                        <TableCell className="text-right pr-6">
                          <Select
                            value={app.status?.toLowerCase()}
                            onValueChange={(val) => handleUpdateStatus(app.id, val)}
                          >
                            <SelectTrigger className="w-[140px] h-8 text-xs ml-auto border-border/80 bg-card font-semibold">
                              <SelectValue placeholder="Advance Stage" />
                            </SelectTrigger>
                            <SelectContent align="end">
                              {STAGES.map((s) => (
                                <SelectItem key={s.id} value={s.id} className="text-xs font-medium">
                                  {s.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            )}
          </div>

          {/* Footer Bar */}
          <div className="p-4 border-t border-border/60 bg-muted/20 flex items-center justify-between text-xs text-muted-foreground shrink-0">
            <span>
              Showing {filteredApplications.length} of {applications.length} applicants
            </span>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={onClose} className="h-8 font-semibold cursor-pointer">
                Close Workspace
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* ════════════════════════════════════════════════════════════════════════ */}
      {/* 🚀 MODAL: BULK STAGE ADVANCEMENT                                         */}
      {/* ════════════════════════════════════════════════════════════════════════ */}
      <Dialog open={isBulkMoveOpen} onOpenChange={setIsBulkMoveOpen}>
        <DialogContent className="sm:max-w-[500px] p-0 gap-0 border-border/80 shadow-xl overflow-hidden">
          <PrestigeDialogHeader
            icon={<Sparkles className="h-5 w-5" />}
            title={`Advance ${selectedIds.length} Selected Candidates`}
            description="Batch update the recruitment round and optionally configure interview timing and room venue."
          />

          <div className="p-6 space-y-5">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                Target Stage / Round <span className="text-destructive">*</span>
              </Label>
              <Select value={bulkTargetStage} onValueChange={setBulkTargetStage}>
                <SelectTrigger className="h-10 rounded-sm bg-card border-border/80 text-sm">
                  <SelectValue placeholder="Select target stage" />
                </SelectTrigger>
                <SelectContent>
                  {STAGES.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                  Interview Venue / Lab <span className="text-[11px] font-normal text-muted-foreground">Optional</span>
                </Label>
                <Input
                  placeholder="e.g. Lab 3 / Seminar Hall"
                  value={bulkVenue}
                  onChange={(e) => setBulkVenue(e.target.value)}
                  className="h-10 rounded-sm bg-card border-border/80 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                  Reporting Slot Time <span className="text-[11px] font-normal text-muted-foreground">Optional</span>
                </Label>
                <Input
                  placeholder="e.g. 10:30 AM Slot"
                  value={bulkSlot}
                  onChange={(e) => setBulkSlot(e.target.value)}
                  className="h-10 rounded-sm bg-card border-border/80 text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                Instructions / Remarks <span className="text-[11px] font-normal text-muted-foreground">Optional</span>
              </Label>
              <Input
                placeholder="e.g. Bring 2 hard copies of resume and college ID card."
                value={bulkRemarks}
                onChange={(e) => setBulkRemarks(e.target.value)}
                className="h-10 rounded-sm bg-card border-border/80 text-sm"
              />
            </div>

            <DialogFooter className="pt-4 border-t border-border/50 flex items-center justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setIsBulkMoveOpen(false)} disabled={submittingBulk}>
                Cancel
              </Button>
              <Button onClick={handleExecuteBulkUpdate} disabled={submittingBulk} className="min-w-[160px] font-semibold">
                {submittingBulk ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" /> Updating...
                  </span>
                ) : (
                  `Advance ${selectedIds.length} Students`
                )}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* ════════════════════════════════════════════════════════════════════════ */}
      {/* 📥 MODAL: SHORTLIST IMPORTER (PASTE ROLL NUMBERS / CSV)                  */}
      {/* ════════════════════════════════════════════════════════════════════════ */}
      <Dialog open={isImportShortlistOpen} onOpenChange={setIsImportShortlistOpen}>
        <DialogContent className="sm:max-w-[540px] p-0 gap-0 border-border/80 shadow-xl overflow-hidden">
          <PrestigeDialogHeader
            icon={<FileSpreadsheet className="h-5 w-5" />}
            title="Import Shortlist from Test / Recruiter"
            description="Paste candidate Roll Numbers or Official Emails received from the test platform (HackerRank, Amcat, TCS iON, Mettle) or company HR."
          />

          <div className="p-6 space-y-5">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                Paste Roll Numbers or Emails (Separated by newlines or commas) <span className="text-destructive">*</span>
              </Label>
              <textarea
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder={"210097010001\n210097010005\naarav.sharma@glbitm.ac.in\n210097010022"}
                rows={6}
                className="w-full rounded-sm border border-border/80 bg-card p-3 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-brown-800/20"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                Advance Matched Candidates To <span className="text-destructive">*</span>
              </Label>
              <Select value={importTargetStage} onValueChange={setImportTargetStage}>
                <SelectTrigger className="h-10 rounded-sm bg-card border-border/80 text-sm">
                  <SelectValue placeholder="Select target stage" />
                </SelectTrigger>
                <SelectContent>
                  {STAGES.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <DialogFooter className="pt-4 border-t border-border/50 flex items-center justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setIsImportShortlistOpen(false)} disabled={submittingBulk}>
                Cancel
              </Button>
              <Button
                onClick={handleExecuteImportShortlist}
                disabled={submittingBulk || !importText.trim()}
                className="min-w-[180px] font-semibold"
              >
                {submittingBulk ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" /> Processing...
                  </span>
                ) : (
                  "Process & Update Shortlist"
                )}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* ════════════════════════════════════════════════════════════════════════ */}
      {/* 👤 SUB-SHEET: CANDIDATE DETAILED PROFILE PREVIEW                         */}
      {/* ════════════════════════════════════════════════════════════════════════ */}
      {inspectedCandidate && (
        <Sheet open={!!inspectedCandidate} onOpenChange={(open) => !open && setInspectedCandidate(null)}>
          <SheetContent side="right" className="w-full sm:max-w-md p-6 overflow-y-auto bg-card z-50">
            <SheetHeader className="pb-4 border-b border-border/60">
              <div className="flex items-center gap-3">
                <Avatar className="h-12 w-12 border border-border/80">
                  <AvatarFallback className="bg-brown-800/10 text-brown-900 font-bold text-sm">
                    {inspectedCandidate.student?.user?.name
                      ?.split(" ")
                      .map((n: string) => n[0])
                      .join("")
                      .substring(0, 2)
                      .toUpperCase() || "ST"}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <SheetTitle className="text-lg font-bold">
                    {inspectedCandidate.student?.user?.name}
                  </SheetTitle>
                  <SheetDescription className="text-xs font-mono">
                    {inspectedCandidate.student?.rollNo || "No Roll Number"} • {inspectedCandidate.student?.branch}
                  </SheetDescription>
                </div>
              </div>
            </SheetHeader>

            <div className="space-y-5 py-4 text-xs">
              {/* Contact Information */}
              <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Contact Information
                </Label>
                <div className="space-y-1.5 bg-muted/20 p-3 rounded-md border border-border/60">
                  <div className="flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>{inspectedCandidate.student?.user?.email}</span>
                  </div>
                  {inspectedCandidate.student?.mobileNo && (
                    <div className="flex items-center gap-2">
                      <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                      <span>{inspectedCandidate.student?.mobileNo}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Academic Details */}
              <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Academic Performance
                </Label>
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-muted/20 p-3 rounded-md border border-border/60">
                    <span className="text-[10px] text-muted-foreground uppercase">B.Tech CGPA</span>
                    <p className="text-base font-bold text-foreground mt-0.5">
                      {inspectedCandidate.student?.cgpa || "—"}
                    </p>
                  </div>
                  <div className="bg-muted/20 p-3 rounded-md border border-border/60">
                    <span className="text-[10px] text-muted-foreground uppercase">Active Backlogs</span>
                    <p className="text-base font-bold text-foreground mt-0.5">
                      {(inspectedCandidate.student?.semesterResults || []).reduce(
                        (acc: number, sem: any) => acc + (sem.backlogs || 0),
                        0
                      )}
                    </p>
                  </div>
                  {inspectedCandidate.student?.class10Percentage && (
                    <div className="bg-muted/20 p-3 rounded-md border border-border/60">
                      <span className="text-[10px] text-muted-foreground uppercase">10th Percentage</span>
                      <p className="text-sm font-bold text-foreground mt-0.5">
                        {inspectedCandidate.student.class10Percentage}%
                      </p>
                    </div>
                  )}
                  {inspectedCandidate.student?.class12Percentage && (
                    <div className="bg-muted/20 p-3 rounded-md border border-border/60">
                      <span className="text-[10px] text-muted-foreground uppercase">12th Percentage</span>
                      <p className="text-sm font-bold text-foreground mt-0.5">
                        {inspectedCandidate.student.class12Percentage}%
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Projects */}
              {inspectedCandidate.student?.projects?.length > 0 && (
                <div className="space-y-2">
                  <Label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    Verified Projects
                  </Label>
                  <div className="space-y-2">
                    {inspectedCandidate.student.projects.map((proj: any, idx: number) => (
                      <div key={idx} className="bg-muted/20 p-3 rounded-md border border-border/60 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-foreground">{proj.title}</span>
                          <div className="flex items-center gap-1.5">
                            {proj.githubLink && (
                              <a href={proj.githubLink} target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-foreground">
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                          </div>
                        </div>
                        {proj.techStack?.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-1">
                            {proj.techStack.map((tech: string) => (
                              <Badge key={tech} variant="secondary" className="text-[9px] px-1 py-0">
                                {tech}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </SheetContent>
        </Sheet>
      )}
    </>
  )
}
