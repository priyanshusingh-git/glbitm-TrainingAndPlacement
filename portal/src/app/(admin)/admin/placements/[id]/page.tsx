"use client"

import React, { useEffect, useState, useMemo } from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import {
  ArrowLeft,
  Building2,
  Calendar,
  IndianRupee,
  MapPin,
  Briefcase,
  Users,
  Clock,
  Download,
  Upload,
  Plus,
  Search,
  Filter,
  Layers,
  FileText,
  Edit,
  Trash2,
  ExternalLink,
  GraduationCap,
  Sparkles,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Loader2,
  Check,
  ChevronRight,
  UserCheck,
  Award,
  Phone,
  Mail,
  Code2
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Heading } from "@/components/ui/heading"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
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
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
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
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { useToast } from "@/hooks/use-toast"
import { api } from "@/lib/api"
import { exportToCSV } from "@/lib/export-utils"
import { format } from "date-fns"
import { cn } from "@/lib/utils"

const STAGES = [
  { id: "applied", label: "Applied", color: "bg-muted/60 text-muted-foreground border-border" },
  { id: "shortlisted", label: "Test Shortlisted", color: "bg-amber-500/10 text-amber-700 border-amber-500/30" },
  { id: "interview_round_1", label: "Tech Round 1", color: "bg-amber-500/10 text-amber-800 border-amber-500/30" },
  { id: "interview_round_2", label: "Tech Round 2", color: "bg-brown-800/10 text-brown-800 border-brown-800/30" },
  { id: "hr_round", label: "HR Round", color: "bg-purple-500/10 text-purple-700 border-purple-500/30" },
  { id: "placed", label: "Placed / Offered", color: "bg-emerald-500/10 text-emerald-700 border-emerald-500/30" },
  { id: "rejected", label: "Not Selected", color: "bg-rose-500/10 text-rose-700 border-rose-500/30" },
]

export default function AdminDrivePipelinePage() {
  const params = useParams()
  const router = useRouter()
  const driveId = params?.id as string

  const [drive, setDrive] = useState<any | null>(null)
  const [applications, setApplications] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [stageFilter, setStageFilter] = useState("all")
  const [branchFilter, setBranchFilter] = useState("all")
  const [minCgpaFilter, setMinCgpaFilter] = useState("all")
  const [selectedIds, setSelectedIds] = useState<string[]>([])

  // Modal Dialog states
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [submittingEdit, setSubmittingEdit] = useState(false)
  const [isBulkMoveOpen, setIsBulkMoveOpen] = useState(false)
  const [isImportShortlistOpen, setIsImportShortlistOpen] = useState(false)
  const [bulkTargetStage, setBulkTargetStage] = useState("shortlisted")
  const [bulkVenue, setBulkVenue] = useState("")
  const [bulkSlot, setBulkSlot] = useState("")
  const [bulkRemarks, setBulkRemarks] = useState("")
  const [importText, setImportText] = useState("")
  const [importTargetStage, setImportTargetStage] = useState("shortlisted")
  const [submittingBulk, setSubmittingBulk] = useState(false)

  // Student Profile Inspection Sheet
  const [inspectedCandidate, setInspectedCandidate] = useState<any | null>(null)

  const { toast } = useToast()

  // Edit Drive Form State
  const [editForm, setEditForm] = useState({
    role: "",
    ctc: "",
    location: "",
    date: "",
    deadline: "",
    jobDescription: "",
    ctcBreakup: "",
    bondDetails: "",
    selectionProcess: "",
    attachmentUrl: "",
    minCgpa: "7.0",
    maxBacklogs: "0",
    status: "scheduled"
  })

  useEffect(() => {
    if (driveId) {
      fetchDriveAndApplications()
    }
  }, [driveId])

  const fetchDriveAndApplications = async () => {
    try {
      setLoading(true)
      const [driveData, appsData] = await Promise.all([
        api.get(`/placements/${driveId}`),
        api.get(`/placements/applications?driveId=${driveId}`),
      ])
      setDrive(driveData)
      setApplications(Array.isArray(appsData) ? appsData : [])

      let criteria: any = {}
      if (driveData.eligibilityCriteria) {
        try {
          if (driveData.eligibilityCriteria.startsWith("{")) {
            criteria = JSON.parse(driveData.eligibilityCriteria)
          }
        } catch (e) {}
      }

      setEditForm({
        role: driveData.role || "",
        ctc: driveData.ctc || "",
        location: driveData.location || "",
        date: driveData.date ? format(new Date(driveData.date), "yyyy-MM-dd'T'HH:mm") : "",
        deadline: driveData.deadline ? format(new Date(driveData.deadline), "yyyy-MM-dd'T'HH:mm") : "",
        jobDescription: driveData.jobDescription || "",
        ctcBreakup: driveData.ctcBreakup || "",
        bondDetails: driveData.bondDetails || "",
        selectionProcess: driveData.selectionProcess || "",
        attachmentUrl: driveData.attachmentUrl || "",
        minCgpa: criteria.minCgpa ? String(criteria.minCgpa) : "7.0",
        maxBacklogs: criteria.maxBacklogs ? String(criteria.maxBacklogs) : "0",
        status: driveData.status || "scheduled"
      })
    } catch (error: any) {
      console.error("Failed to fetch drive details:", error)
      toast({
        title: "Error loading pipeline",
        description: "Failed to load candidate applications for this drive.",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  const handleUpdateCandidateStatus = async (appId: string, newStatus: string) => {
    try {
      await api.patch(`/placements/applications/${appId}`, { status: newStatus })
      setApplications((prev) =>
        prev.map((app) => (app.id === appId ? { ...app, status: newStatus } : app))
      )
      toast({
        title: "Status Updated",
        description: `Candidate status updated to ${newStatus.replace("_", " ").toUpperCase()}.`,
      })
    } catch (error: any) {
      toast({
        title: "Update Failed",
        description: error.message || "Failed to update candidate status.",
        variant: "destructive",
      })
    }
  }

  const handleExecuteBulkMove = async () => {
    if (selectedIds.length === 0) return
    try {
      setSubmittingBulk(true)
      await api.patch("/placements/applications/bulk-update", {
        applicationIds: selectedIds,
        status: bulkTargetStage,
        venue: bulkVenue,
        slot: bulkSlot,
        remarks: bulkRemarks,
      })

      toast({
        title: "Bulk Advance Successful 🎉",
        description: `Updated ${selectedIds.length} candidate(s) to ${bulkTargetStage.replace("_", " ").toUpperCase()}.`,
      })

      setSelectedIds([])
      setIsBulkMoveOpen(false)
      setBulkVenue("")
      setBulkSlot("")
      setBulkRemarks("")
      fetchDriveAndApplications()
    } catch (error: any) {
      toast({
        title: "Bulk Action Failed",
        description: error.message || "Failed to perform bulk transition.",
        variant: "destructive",
      })
    } finally {
      setSubmittingBulk(false)
    }
  }

  const handleExecuteImportShortlist = async () => {
    if (!importText.trim()) return
    const identifiers = importText
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter(Boolean)

    if (identifiers.length === 0) return

    try {
      setSubmittingBulk(true)
      const res = await api.post("/placements/applications/bulk-shortlist", {
        driveId,
        identifiers,
        status: importTargetStage,
      })

      toast({
        title: "Import Shortlist Completed",
        description: `Matched & updated ${res.updatedCount || 0} candidate(s).`,
      })

      setIsImportShortlistOpen(false)
      setImportText("")
      fetchDriveAndApplications()
    } catch (error: any) {
      toast({
        title: "Import Shortlist Failed",
        description: error.message || "Failed to match candidate roll numbers.",
        variant: "destructive",
      })
    } finally {
      setSubmittingBulk(false)
    }
  }

  const handleUpdateDrive = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setSubmittingEdit(true)
      const eligibilityCriteria = JSON.stringify({
        minCgpa: parseFloat(editForm.minCgpa) || 7.0,
        maxBacklogs: parseInt(editForm.maxBacklogs, 10) || 0,
      })

      await api.put(`/placements/${driveId}`, {
        companyId: drive.companyId,
        role: editForm.role,
        ctc: editForm.ctc,
        location: editForm.location,
        date: editForm.date,
        deadline: editForm.deadline || null,
        jobDescription: editForm.jobDescription,
        ctcBreakup: editForm.ctcBreakup,
        bondDetails: editForm.bondDetails,
        selectionProcess: editForm.selectionProcess,
        attachmentUrl: editForm.attachmentUrl,
        eligibilityCriteria,
        status: editForm.status
      })

      toast({
        title: "Drive Details Updated",
        description: "Placement drive specifications updated successfully."
      })
      setEditDialogOpen(false)
      fetchDriveAndApplications()
    } catch (error: any) {
      toast({
        title: "Update Failed",
        description: error.message || "Failed to update drive",
        variant: "destructive"
      })
    } finally {
      setSubmittingEdit(false)
    }
  }

  const handleDeleteDrive = async () => {
    if (!confirm("Are you sure you want to delete this placement drive? All candidate applications for this drive will be permanently removed.")) {
      return
    }
    try {
      await api.delete(`/placements/${driveId}`)
      toast({ title: "Drive Deleted", description: "Placement drive removed." })
      router.push("/admin/placements")
    } catch (error: any) {
      toast({ title: "Delete Failed", description: error.message || "Failed to delete drive", variant: "destructive" })
    }
  }

  // Filtered Candidate List
  const filteredApplications = useMemo(() => {
    return applications.filter((app) => {
      const student = app.student || {}
      const user = student.user || {}

      const matchesSearch =
        user.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        student.rollNo?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        student.admissionId?.toLowerCase().includes(searchQuery.toLowerCase())

      const matchesStage = stageFilter === "all" || app.status === stageFilter
      const matchesBranch = branchFilter === "all" || student.branch === branchFilter

      let matchesCgpa = true
      if (minCgpaFilter !== "all") {
        const minVal = parseFloat(minCgpaFilter)
        matchesCgpa = (student.cgpa || 0) >= minVal
      }

      return matchesSearch && matchesStage && matchesBranch && matchesCgpa
    })
  }, [applications, searchQuery, stageFilter, branchFilter, minCgpaFilter])

  // Select all logic
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(filteredApplications.map((a) => a.id))
    } else {
      setSelectedIds([])
    }
  }

  const handleSelectRow = (id: string, checked: boolean) => {
    if (checked) {
      setSelectedIds((prev) => [...prev, id])
    } else {
      setSelectedIds((prev) => prev.filter((i) => i !== id))
    }
  }

  const handleExportCSV = () => {
    if (filteredApplications.length === 0) return
    const exportData = filteredApplications.map((app, i) => ({
      "S.No": i + 1,
      Name: app.student?.user?.name || "N/A",
      Email: app.student?.user?.email || "N/A",
      "Roll No": app.student?.rollNo || "N/A",
      Branch: app.student?.branch || "N/A",
      CGPA: app.student?.cgpa || "N/A",
      "Active Backlogs": (app.student?.semesterResults || []).reduce((acc: number, sem: any) => acc + (sem.backlogs || 0), 0),
      "Pipeline Stage": app.status?.toUpperCase(),
      "Applied On": app.appliedAt ? format(new Date(app.appliedAt), "yyyy-MM-dd HH:mm") : "N/A",
    }))

    exportToCSV(
      exportData,
      `${drive?.company?.name}_${drive?.role}_Candidates`,
      [
        { key: "S.No", label: "S.No" },
        { key: "Name", label: "Name" },
        { key: "Email", label: "Email" },
        { key: "Roll No", label: "Roll No" },
        { key: "Branch", label: "Branch" },
        { key: "CGPA", label: "CGPA" },
        { key: "Active Backlogs", label: "Active Backlogs" },
        { key: "Pipeline Stage", label: "Pipeline Stage" },
        { key: "Applied On", label: "Applied On" },
      ]
    )
  }

  if (loading) {
    return (
      <div className="flex h-[75vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-brown-800" />
      </div>
    )
  }

  if (!drive) {
    return (
      <div className="p-8 text-center space-y-4">
        <h3 className="text-lg font-bold">Drive Not Found</h3>
        <Link href="/admin/placements">
          <Button variant="outline">Back to Placement Drives</Button>
        </Link>
      </div>
    )
  }

  const applicantCount = applications.length

  return (
    <div className="space-y-6 pb-12 animate-fade-up">
      {/* ── BREADCRUMB & TOP PAGE HEADER ── */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border/60 pb-4">
        <div className="flex items-center gap-3">
          <Link href="/admin/placements">
            <Button variant="outline" size="sm" className="h-9 gap-1.5 text-xs font-bold cursor-pointer border-border/80 hover:bg-muted/50">
              <ArrowLeft className="h-4 w-4" /> Back to Placement Drives
            </Button>
          </Link>
          <div className="h-4 w-px bg-border/80 hidden sm:block" />
          <div className="flex items-center gap-2">
            <Badge className="bg-brown-800/10 text-brown-900 border-brown-800/20 text-xs font-bold">
              Campus Recruitment Pipeline
            </Badge>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCSV}
            disabled={filteredApplications.length === 0}
            className="h-9 gap-1.5 text-xs font-semibold"
          >
            <Download className="h-3.5 w-3.5" /> Export Candidates CSV
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setEditDialogOpen(true)}
            className="h-9 gap-1.5 text-xs font-semibold"
          >
            <Edit className="h-3.5 w-3.5" /> Edit Drive Specs &amp; JD
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleDeleteDrive}
            className="h-9 text-xs font-semibold text-rose-600 hover:bg-rose-50 hover:text-rose-700"
          >
            <Trash2 className="h-3.5 w-3.5 mr-1" /> Delete
          </Button>
        </div>
      </div>

      {/* ── DRIVE HERO BANNER CARD ── */}
      <Card className="border-border/70 shadow-sm bg-card overflow-hidden">
        <CardHeader className="bg-muted/10 border-b border-border/40 p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-brown-800/10 text-brown-900 border border-brown-800/20 text-xl font-bold font-display">
                <Building2 className="h-7 w-7" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <Heading variant="page-title" className="text-2xl">{drive.role}</Heading>
                  <Badge
                    variant="outline"
                    className={cn(
                      "text-xs font-bold uppercase tracking-wider",
                      drive.status === "ongoing"
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 animate-pulse"
                        : drive.status === "completed"
                        ? "border-muted text-muted-foreground"
                        : "border-amber-500/30 bg-amber-500/10 text-amber-700"
                    )}
                  >
                    {drive.status}
                  </Badge>
                </div>
                <p className="text-sm font-semibold text-muted-foreground flex items-center gap-2">
                  <span>{drive.company?.name}</span>
                  {drive.company?.website && (
                    <a
                      href={drive.company.website.startsWith("http") ? drive.company.website : `https://${drive.company.website}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-amber-700 hover:underline flex items-center gap-0.5"
                    >
                      Official Website <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {drive.ctc && (
                <div className="px-3.5 py-1.5 rounded-md bg-amber-500/10 border border-amber-500/20 text-amber-900 flex items-center gap-1.5">
                  <IndianRupee className="h-4 w-4 text-amber-700" />
                  <span className="text-base font-bold font-mono">{drive.ctc}</span>
                </div>
              )}
              {drive.location && (
                <div className="px-3 py-1.5 rounded-md bg-muted/40 border border-border/60 text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-brown-800" />
                  <span>{drive.location}</span>
                </div>
              )}
              {drive.date && (
                <div className="px-3 py-1.5 rounded-md bg-muted/40 border border-border/60 text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-brown-800" />
                  <span>{format(new Date(drive.date), "dd MMM yyyy, hh:mm a")}</span>
                </div>
              )}
            </div>
          </div>
        </CardHeader>

        {/* ── STAGE METRICS RAIL ── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 border-b border-border/40 divide-x divide-y sm:divide-y-0 divide-border/40 bg-muted/20 text-center">
          {STAGES.map((st) => {
            const count = applications.filter((a) => a.status === st.id).length
            return (
              <div
                key={st.id}
                onClick={() => setStageFilter(st.id === stageFilter ? "all" : st.id)}
                className={cn(
                  "p-3 transition-colors cursor-pointer hover:bg-muted/40",
                  stageFilter === st.id && "bg-brown-800/10 font-bold"
                )}
              >
                <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground line-clamp-1">{st.label}</div>
                <div className="text-xl font-bold font-mono text-foreground mt-0.5">{count}</div>
              </div>
            )
          })}
        </div>
      </Card>

      {/* ── MAIN WEBPAGE TABS ── */}
      <Tabs defaultValue="candidates" className="w-full space-y-6">
        <TabsList className="grid w-full grid-cols-2 sm:inline-flex sm:w-auto h-auto border border-border/70 bg-card p-1 rounded-md gap-1 shadow-xs">
          <TabsTrigger
            value="candidates"
            className="h-auto min-h-10 rounded-sm px-2.5 sm:px-4 py-2 text-xs font-bold data-[state=active]:bg-brown-800 data-[state=active]:text-cream flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer"
          >
            <Users className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span className="truncate">Candidates ({filteredApplications.length})</span>
          </TabsTrigger>

          <TabsTrigger
            value="jd"
            className="h-auto min-h-10 rounded-sm px-2.5 sm:px-4 py-2 text-xs font-bold data-[state=active]:bg-brown-800 data-[state=active]:text-cream flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer"
          >
            <FileText className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span className="truncate">Job Description</span>
          </TabsTrigger>
        </TabsList>

        {/* ════════════════════════════════════════════════════════════════════ */}
        {/* 📋 TAB 1: FULL WEBPAGE CANDIDATE PIPELINE DATA TABLE                 */}
        {/* ════════════════════════════════════════════════════════════════════ */}
        <TabsContent value="candidates" className="m-0 space-y-4 focus-visible:outline-none">
          {/* SEARCH, STAGE & FACETED FILTERS */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-card rounded-lg border border-border/70 shadow-xs">
            <div className="relative w-full sm:flex-1 sm:min-w-[260px] sm:max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search candidate name, email, roll no, or admission ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-9 text-xs bg-muted/20 border-border/70"
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <Select value={stageFilter} onValueChange={setStageFilter}>
                <SelectTrigger className="h-9 text-xs w-[160px] border-border/70 bg-card">
                  <SelectValue placeholder="Pipeline Stage" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Stages</SelectItem>
                  {STAGES.map((st) => (
                    <SelectItem key={st.id} value={st.id}>{st.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={branchFilter} onValueChange={setBranchFilter}>
                <SelectTrigger className="h-9 text-xs w-[130px] border-border/70 bg-card">
                  <SelectValue placeholder="Branch" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Branches</SelectItem>
                  {["CSE", "IT", "ECE", "AI/DS", "ME", "CE", "EEE"].map((b) => (
                    <SelectItem key={b} value={b}>{b}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={minCgpaFilter} onValueChange={setMinCgpaFilter}>
                <SelectTrigger className="h-9 text-xs w-[130px] border-border/70 bg-card">
                  <SelectValue placeholder="Min CGPA" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Any CGPA</SelectItem>
                  <SelectItem value="8.0">≥ 8.0 CGPA</SelectItem>
                  <SelectItem value="7.5">≥ 7.5 CGPA</SelectItem>
                  <SelectItem value="7.0">≥ 7.0 CGPA</SelectItem>
                  <SelectItem value="6.5">≥ 6.5 CGPA</SelectItem>
                </SelectContent>
              </Select>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsImportShortlistOpen(true)}
                className="h-9 text-xs font-semibold gap-1.5 cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5 text-brown-800" /> Import Shortlist
              </Button>
            </div>
          </div>

          {/* BULK SELECTION ACTION RAIL */}
          {selectedIds.length > 0 && (
            <div className="p-3 bg-brown-800 text-cream rounded-md flex items-center justify-between animate-fade-in shadow-md">
              <span className="text-xs font-bold">
                {selectedIds.length} Candidate(s) Selected
              </span>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setIsBulkMoveOpen(true)}
                  className="h-8 text-xs font-bold bg-amber-500 hover:bg-amber-600 text-brown-950 cursor-pointer"
                >
                  Bulk Transition Stage
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setSelectedIds([])}
                  className="h-8 text-xs text-cream hover:bg-white/10"
                >
                  Clear Selection
                </Button>
              </div>
            </div>
          )}

          {/* CANDIDATE DATA TABLE */}
          <Card className="border-border/70 overflow-hidden shadow-xs">
            <Table>
              <TableHeader className="bg-muted/40 border-b border-border/70">
                <TableRow>
                  <TableHead className="w-10">
                    <Checkbox
                      checked={
                        filteredApplications.length > 0 &&
                        selectedIds.length === filteredApplications.length
                      }
                      onCheckedChange={handleSelectAll}
                    />
                  </TableHead>
                  <TableHead className="min-w-[220px]">Candidate Student</TableHead>
                  <TableHead>Roll No &amp; Branch</TableHead>
                  <TableHead>CGPA / Backlogs</TableHead>
                  <TableHead>Current Pipeline Stage</TableHead>
                  <TableHead>Applied On</TableHead>
                  <TableHead className="text-right pr-6">Stage Transition</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredApplications.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-40 text-center text-muted-foreground text-xs">
                      No candidate applications match your filters.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredApplications.map((app) => {
                    const student = app.student || {}
                    const user = student.user || {}
                    const isSelected = selectedIds.includes(app.id)
                    const stageObj = STAGES.find((s) => s.id === app.status) || STAGES[0]
                    const totalBacklogs = (student.semesterResults || []).reduce(
                      (acc: number, sem: any) => acc + (sem.backlogs || 0),
                      0
                    )

                    return (
                      <TableRow
                        key={app.id}
                        className={cn(
                          "hover:bg-muted/30 transition-colors",
                          isSelected && "bg-brown-800/5"
                        )}
                      >
                        <TableCell>
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={(checked) => handleSelectRow(app.id, Boolean(checked))}
                          />
                        </TableCell>

                        {/* Candidate Name & Avatar */}
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar className="h-9 w-9 border border-border/60">
                              <AvatarFallback className="bg-brown-800/10 text-brown-900 font-bold text-xs">
                                {user.name?.[0] || "S"}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex flex-col">
                              <button
                                type="button"
                                onClick={() => setInspectedCandidate(app)}
                                className="font-bold text-sm text-foreground hover:text-amber-700 hover:underline text-left cursor-pointer"
                              >
                                {user.name || "Student"}
                              </button>
                              <span className="text-xs text-muted-foreground">{user.email}</span>
                            </div>
                          </div>
                        </TableCell>

                        {/* Roll No & Branch */}
                        <TableCell className="text-xs">
                          <div className="flex flex-col">
                            <span className="font-mono font-bold text-foreground">{student.rollNo || "N/A"}</span>
                            <span className="text-muted-foreground">{student.branch || "General"}</span>
                          </div>
                        </TableCell>

                        {/* CGPA & Backlogs */}
                        <TableCell className="text-xs">
                          <div className="flex flex-col">
                            <span className="font-bold text-foreground font-mono">
                              CGPA: {student.cgpa ? student.cgpa.toFixed(2) : "N/A"}
                            </span>
                            <span
                              className={cn(
                                "text-[10px] font-semibold",
                                totalBacklogs > 0 ? "text-rose-600 font-bold" : "text-emerald-700"
                              )}
                            >
                              {totalBacklogs > 0 ? `${totalBacklogs} Active Backlog(s)` : "Clean Track"}
                            </span>
                          </div>
                        </TableCell>

                        {/* Pipeline Stage Badge */}
                        <TableCell>
                          <Badge variant="outline" className={cn("text-[10px] font-bold uppercase", stageObj.color)}>
                            {stageObj.label}
                          </Badge>
                        </TableCell>

                        {/* Applied On */}
                        <TableCell className="text-xs text-muted-foreground font-mono">
                          {app.appliedAt ? format(new Date(app.appliedAt), "dd MMM yyyy") : "—"}
                        </TableCell>

                        {/* Transition Action Dropdown */}
                        <TableCell className="text-right pr-6">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setInspectedCandidate(app)}
                              className="h-8 text-xs font-semibold border-border/70 hover:bg-muted/50"
                            >
                              Inspect Profile
                            </Button>

                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button size="sm" className="h-8 text-xs font-semibold bg-brown-800 hover:bg-brown-900 text-cream cursor-pointer">
                                  Move Stage
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuLabel>Change Candidate Stage</DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                {STAGES.map((st) => (
                                  <DropdownMenuItem
                                    key={st.id}
                                    onClick={() => handleUpdateCandidateStatus(app.id, st.id)}
                                    className="cursor-pointer text-xs"
                                  >
                                    Mark as {st.label}
                                  </DropdownMenuItem>
                                ))}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        {/* ════════════════════════════════════════════════════════════════════ */}
        {/* 📜 TAB 2: RICH JOB DESCRIPTION & DRIVE SPECS                        */}
        {/* ════════════════════════════════════════════════════════════════════ */}
        <TabsContent value="jd" className="m-0 space-y-6 focus-visible:outline-none">
          <div className="grid gap-6 md:grid-cols-3">
            {/* Main JD Content */}
            <div className="md:col-span-2 space-y-6">
              <Card className="border-border/70">
                <CardHeader className="pb-3 border-b border-border/40">
                  <CardTitle className="text-base font-bold font-display flex items-center gap-2">
                    <FileText className="h-4.5 w-4.5 text-brown-800" />
                    Job Description &amp; Key Responsibilities
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-4 text-sm leading-relaxed whitespace-pre-wrap text-foreground/90">
                  {drive.jobDescription || (
                    <p className="text-xs text-muted-foreground italic">
                      No detailed job description uploaded yet. Click "Edit Drive Specs &amp; JD" above to add detailed responsibilities, key skills, and expectations.
                    </p>
                  )}
                </CardContent>
              </Card>

              {/* Selection Process */}
              {drive.selectionProcess && (
                <Card className="border-border/70">
                  <CardHeader className="pb-3 border-b border-border/40">
                    <CardTitle className="text-base font-bold font-display flex items-center gap-2">
                      <Layers className="h-4.5 w-4.5 text-brown-800" />
                      Selection Process &amp; Recruitment Rounds
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-4 text-sm leading-relaxed whitespace-pre-wrap text-foreground/90">
                    {drive.selectionProcess}
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Sidebar Details */}
            <div className="space-y-6">
              {/* Package & Compensation Breakup */}
              <Card className="border-border/70">
                <CardHeader className="pb-2 border-b border-border/40">
                  <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <IndianRupee className="h-4 w-4 text-amber-600" />
                    CTC &amp; Compensation Breakup
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-3 text-xs space-y-2">
                  <div className="flex justify-between items-center py-1 border-b border-border/30">
                    <span className="text-muted-foreground font-medium">Total CTC:</span>
                    <span className="font-bold font-mono text-foreground text-sm">{drive.ctc || "N/A"}</span>
                  </div>
                  {drive.ctcBreakup ? (
                    <p className="text-muted-foreground leading-normal whitespace-pre-wrap">{drive.ctcBreakup}</p>
                  ) : (
                    <p className="text-muted-foreground italic text-[11px]">No specific breakup specified.</p>
                  )}
                </CardContent>
              </Card>

              {/* Bond Details */}
              <Card className="border-border/70">
                <CardHeader className="pb-2 border-b border-border/40">
                  <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <Briefcase className="h-4 w-4 text-brown-800" />
                    Service Agreement / Bond
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-3 text-xs">
                  {drive.bondDetails ? (
                    <p className="text-foreground leading-normal whitespace-pre-wrap">{drive.bondDetails}</p>
                  ) : (
                    <p className="text-muted-foreground italic text-[11px]">No bond or service agreement mentioned.</p>
                  )}
                </CardContent>
              </Card>

              {/* Application Deadline */}
              {drive.deadline && (
                <Card className="border-amber-500/30 bg-amber-500/5">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-xs font-bold uppercase tracking-wider text-amber-800 flex items-center gap-1.5">
                      <Clock className="h-4 w-4 text-amber-600" />
                      Application Deadline
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pb-4 text-xs font-bold text-amber-900">
                    {format(new Date(drive.deadline), "dd MMMM yyyy, hh:mm a")}
                  </CardContent>
                </Card>
              )}

              {/* Attachment JD Link */}
              {drive.attachmentUrl && (
                <Card className="border-border/70">
                  <CardContent className="p-4">
                    <a
                      href={drive.attachmentUrl.startsWith("http") ? drive.attachmentUrl : `https://${drive.attachmentUrl}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between text-xs font-bold text-brown-800 hover:text-amber-700 transition-colors"
                    >
                      <span className="flex items-center gap-2">
                        <FileText className="h-4 w-4" /> Download Official Document
                      </span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* ── BULK MOVE DIALOG ── */}
      <Dialog open={isBulkMoveOpen} onOpenChange={setIsBulkMoveOpen}>
        <DialogContent className="sm:max-w-[500px] p-0 gap-0 border-border/80 shadow-xl overflow-hidden">
          <PrestigeDialogHeader
            icon={<Sparkles className="h-5 w-5" />}
            title="Bulk Advance Candidates"
            description={`Transition ${selectedIds.length} selected candidate(s) to the next recruitment stage.`}
          />

          <div className="p-6 space-y-5">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                Target Pipeline Stage <span className="text-destructive">*</span>
              </Label>
              <Select value={bulkTargetStage} onValueChange={setBulkTargetStage}>
                <SelectTrigger className="h-10 rounded-sm bg-card border-border/80 text-sm">
                  <SelectValue placeholder="Select stage" />
                </SelectTrigger>
                <SelectContent>
                  {STAGES.map((st) => (
                    <SelectItem key={st.id} value={st.id}>{st.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                Test Link / Venue <span className="text-[11px] font-normal text-muted-foreground">Optional</span>
              </Label>
              <Input
                placeholder="e.g. Lab 3 / Online Assessment Link"
                value={bulkVenue}
                onChange={(e) => setBulkVenue(e.target.value)}
                className="h-10 rounded-sm bg-card border-border/80 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                Slot Time <span className="text-[11px] font-normal text-muted-foreground">Optional</span>
              </Label>
              <Input
                placeholder="e.g. 10:30 AM Slot"
                value={bulkSlot}
                onChange={(e) => setBulkSlot(e.target.value)}
                className="h-10 rounded-sm bg-card border-border/80 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                Instructions / Remarks <span className="text-[11px] font-normal text-muted-foreground">Optional</span>
              </Label>
              <Input
                placeholder="e.g. Bring 2 hard copies of your resume"
                value={bulkRemarks}
                onChange={(e) => setBulkRemarks(e.target.value)}
                className="h-10 rounded-sm bg-card border-border/80 text-sm"
              />
            </div>

            <DialogFooter className="pt-4 border-t border-border/50 flex items-center justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setIsBulkMoveOpen(false)} disabled={submittingBulk}>
                Cancel
              </Button>
              <Button onClick={handleExecuteBulkMove} disabled={submittingBulk} className="min-w-[160px] font-semibold">
                {submittingBulk ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" /> Updating...
                  </span>
                ) : (
                  "Confirm Bulk Transition"
                )}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── IMPORT SHORTLIST DIALOG ── */}
      <Dialog open={isImportShortlistOpen} onOpenChange={setIsImportShortlistOpen}>
        <DialogContent className="sm:max-w-[540px] p-0 gap-0 border-border/80 shadow-xl overflow-hidden">
          <PrestigeDialogHeader
            icon={<Upload className="h-5 w-5" />}
            title="Import Shortlist by Roll Nos"
            description="Paste comma, space, or newline separated Roll Numbers or Emails from the company's result sheet."
          />

          <div className="p-6 space-y-5">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                Target Stage <span className="text-destructive">*</span>
              </Label>
              <Select value={importTargetStage} onValueChange={setImportTargetStage}>
                <SelectTrigger className="h-10 rounded-sm bg-card border-border/80 text-sm">
                  <SelectValue placeholder="Target stage" />
                </SelectTrigger>
                <SelectContent>
                  {STAGES.map((st) => (
                    <SelectItem key={st.id} value={st.id}>{st.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                Paste Roll Numbers / Emails <span className="text-destructive">*</span>
              </Label>
              <textarea
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                rows={6}
                placeholder="210027010001, 210027010002, 210027010003..."
                className="w-full rounded-sm border border-border/80 bg-card p-3 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-brown-800/20"
              />
            </div>

            <DialogFooter className="pt-4 border-t border-border/50 flex items-center justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setIsImportShortlistOpen(false)} disabled={submittingBulk}>
                Cancel
              </Button>
              <Button onClick={handleExecuteImportShortlist} disabled={submittingBulk || !importText.trim()} className="min-w-[150px] font-semibold">
                {submittingBulk ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" /> Processing...
                  </span>
                ) : (
                  "Process Shortlist"
                )}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── EDIT DRIVE SPECS DIALOG ── */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="sm:max-w-[620px] max-h-[90vh] overflow-y-auto p-0 gap-0 border-border/80">
          <DialogHeader className="p-6 pb-4 border-b border-border/60 bg-muted/20">
            <DialogTitle className="text-lg font-bold font-display text-foreground">
              Edit Drive Specifications &amp; Job Description
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground mt-0.5">
              Update role description, compensation breakup, bond terms, and eligibility cutoffs.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleUpdateDrive} className="p-6 space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase tracking-wider">Role Title</Label>
                <Input
                  value={editForm.role}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, role: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase tracking-wider">Package (CTC)</Label>
                <Input
                  value={editForm.ctc}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, ctc: e.target.value }))}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase tracking-wider">Location</Label>
                <Input
                  value={editForm.location}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, location: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase tracking-wider">Drive Date &amp; Time</Label>
                <Input
                  type="datetime-local"
                  value={editForm.date}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, date: e.target.value }))}
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider">Application Deadline</Label>
              <Input
                type="datetime-local"
                value={editForm.deadline}
                onChange={(e) => setEditForm((prev) => ({ ...prev, deadline: e.target.value }))}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider">Full Job Description</Label>
              <textarea
                value={editForm.jobDescription}
                onChange={(e) => setEditForm((prev) => ({ ...prev, jobDescription: e.target.value }))}
                rows={4}
                placeholder="Describe key responsibilities, required technical skills, and expectations..."
                className="w-full rounded-md border border-border bg-background p-3 text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-brown-800/20"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase tracking-wider">CTC Breakup Details</Label>
                <textarea
                  value={editForm.ctcBreakup}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, ctcBreakup: e.target.value }))}
                  rows={2}
                  placeholder="e.g. Base: 10 LPA, Variable: 2 LPA, Retention Bonus: 2.5 LPA"
                  className="w-full rounded-md border border-border bg-background p-2.5 text-xs focus:outline-none"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase tracking-wider">Bond / Service Agreement</Label>
                <textarea
                  value={editForm.bondDetails}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, bondDetails: e.target.value }))}
                  rows={2}
                  placeholder="e.g. 2 Years service agreement (Penalty: 1.5 Lakhs) or No Bond"
                  className="w-full rounded-md border border-border bg-background p-2.5 text-xs focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider">Selection Rounds / Process</Label>
              <textarea
                value={editForm.selectionProcess}
                onChange={(e) => setEditForm((prev) => ({ ...prev, selectionProcess: e.target.value }))}
                rows={2}
                placeholder="e.g. Round 1: Online Aptitude + Coding -> Round 2: Tech Interview -> Round 3: HR"
                className="w-full rounded-md border border-border bg-background p-2.5 text-xs focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider">Attachment JD Link / URL</Label>
              <Input
                value={editForm.attachmentUrl}
                onChange={(e) => setEditForm((prev) => ({ ...prev, attachmentUrl: e.target.value }))}
                placeholder="https://drive.google.com/... or official PDF link"
              />
            </div>

            <DialogFooter className="pt-4 border-t border-border/60">
              <Button type="button" variant="outline" onClick={() => setEditDialogOpen(false)} disabled={submittingEdit}>
                Cancel
              </Button>
              <Button type="submit" disabled={submittingEdit} className="bg-brown-800 hover:bg-brown-900 text-cream">
                {submittingEdit ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── CANDIDATE PROFILE INSPECTION SHEET ── */}
      {inspectedCandidate && (
        <Sheet open={!!inspectedCandidate} onOpenChange={() => setInspectedCandidate(null)}>
          <SheetContent className="sm:max-w-[540px] overflow-y-auto p-0 border-border/80">
            <SheetHeader className="p-6 pb-4 border-b border-border/60 bg-muted/20">
              <div className="flex items-center gap-3">
                <Avatar className="h-12 w-12 border border-border/60">
                  <AvatarFallback className="bg-brown-800/10 text-brown-900 font-bold text-base">
                    {inspectedCandidate.student?.user?.name?.[0] || "S"}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <SheetTitle className="text-lg font-bold font-display text-foreground">
                    {inspectedCandidate.student?.user?.name}
                  </SheetTitle>
                  <SheetDescription className="text-xs font-semibold text-muted-foreground">
                    Roll No: {inspectedCandidate.student?.rollNo || "N/A"} • {inspectedCandidate.student?.branch || "General"}
                  </SheetDescription>
                </div>
              </div>
            </SheetHeader>

            <div className="p-6 space-y-5 text-xs">
              {/* Contact Info */}
              <div className="p-3 rounded-md bg-muted/20 border border-border/60 space-y-1.5">
                <div className="flex items-center gap-2 text-foreground">
                  <Mail className="h-3.5 w-3.5 text-brown-800" />
                  <span>{inspectedCandidate.student?.user?.email}</span>
                </div>
                {inspectedCandidate.student?.mobileNo && (
                  <div className="flex items-center gap-2 text-foreground">
                    <Phone className="h-3.5 w-3.5 text-brown-800" />
                    <span>{inspectedCandidate.student.mobileNo}</span>
                  </div>
                )}
              </div>

              {/* Academic Highlights */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-md bg-card border border-border/70 text-center">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">B.Tech CGPA</span>
                  <span className="text-lg font-bold font-mono text-brown-900">
                    {inspectedCandidate.student?.cgpa ? inspectedCandidate.student.cgpa.toFixed(2) : "N/A"}
                  </span>
                </div>
                <div className="p-3 rounded-md bg-card border border-border/70 text-center">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">Active Backlogs</span>
                  <span className="text-lg font-bold font-mono text-foreground">
                    {(inspectedCandidate.student?.semesterResults || []).reduce(
                      (acc: number, sem: any) => acc + (sem.backlogs || 0),
                      0
                    )}
                  </span>
                </div>
              </div>

              {/* Resume & Coding Profiles */}
              {inspectedCandidate.student?.resumeLink && (
                <div className="p-3 rounded-md bg-amber-500/10 border border-amber-500/20">
                  <a
                    href={inspectedCandidate.student.resumeLink}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between font-bold text-amber-900"
                  >
                    <span className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-amber-700" /> View Verified Resume
                    </span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              )}

              {/* Key Projects */}
              {inspectedCandidate.student?.projects && inspectedCandidate.student.projects.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-foreground">Featured Projects</h4>
                  <div className="space-y-2">
                    {inspectedCandidate.student.projects.map((proj: any, idx: number) => (
                      <div key={idx} className="p-2.5 rounded-md bg-card border border-border/70 space-y-1">
                        <div className="font-bold text-foreground text-xs">{proj.title}</div>
                        <div className="text-[10px] text-muted-foreground">Tech: {(proj.techStack || []).join(", ")}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </SheetContent>
        </Sheet>
      )}
    </div>
  )
}
