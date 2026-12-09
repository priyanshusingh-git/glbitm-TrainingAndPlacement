"use client"

import React, { useEffect, useState, useMemo } from "react"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Search,
  Building2,
  Calendar,
  IndianRupee,
  Briefcase,
  Plus,
  Users,
  Clock,
  ArrowRight,
  Loader2,
  AlertTriangle,
  RotateCcw,
  Download,
  MapPin,
  Sparkles,
  LayoutGrid,
  Table as TableIcon,
  CheckCircle2,
  MoreHorizontal,
  ChevronRight,
  Layers,
  GraduationCap,
  Trash2
} from "lucide-react"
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { LoadingGrid, LoadingTable } from "@/components/ui/loading-states"
import { PageHeader } from "@/components/layout/page-header"
import { useToast } from "@/hooks/use-toast"
import { api } from "@/lib/api"
import { exportToCSV } from "@/lib/export-utils"
import { cn } from "@/lib/utils"
import { format } from "date-fns"
import { DriveOperationsDrawer } from "@/modules/applications/components/drive-operations-drawer"

const BRANCH_OPTIONS = ["CSE", "IT", "ECE", "AI/DS", "ME", "CE", "EEE"]

function formatEligibilityCriteria(raw: string): string {
  if (!raw.trim().startsWith("{")) return raw
  try {
    const parsed = JSON.parse(raw)
    const cgpa = parsed.minCgpa || "N/A"
    const branches = Array.isArray(parsed.allowedBranches) ? parsed.allowedBranches.join(", ") : ""
    return branches ? `CGPA ≥ ${cgpa} • ${branches}` : `CGPA ≥ ${cgpa}`
  } catch {
    return raw
  }
}

export default function AdminPlacementsPage() {
  const [drives, setDrives] = useState<any[]>([])
  const [companies, setCompanies] = useState<any[]>([])
  const [stats, setStats] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [fetchError, setFetchError] = useState(false)

  // Filters & Views
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [tierFilter, setTierFilter] = useState("all")
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid")

  // Selected Drive for Workspace Drawer
  const [activeDrive, setActiveDrive] = useState<any | null>(null)
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)

  // Schedule Drive Form State
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    companyId: "",
    role: "",
    ctc: "",
    tier: "Dream",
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
    selectedBranches: ["CSE", "IT", "ECE"],
    status: "scheduled",
  })

  const { toast } = useToast()

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      setLoading(true)
      setFetchError(false)
      const [drivesData, companiesData, statsData] = await Promise.all([
        api.get("/placements"),
        api.get("/companies").catch(() => []),
        api.get("/placements/stats").catch(() => null),
      ])
      setDrives(Array.isArray(drivesData) ? drivesData : [])
      setCompanies(Array.isArray(companiesData) ? companiesData : [])
      setStats(statsData)
    } catch (error) {
      console.error("Failed to fetch data:", error)
      setFetchError(true)
      toast({
        title: "Error loading placements",
        description: "Failed to load placement drives and stats.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSelectChange = (name: string, value: string) => {
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleBranchToggle = (branch: string) => {
    setFormData((prev) => {
      const exists = prev.selectedBranches.includes(branch)
      return {
        ...prev,
        selectedBranches: exists
          ? prev.selectedBranches.filter((b) => b !== branch)
          : [...prev.selectedBranches, branch],
      }
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const {
      companyId,
      role,
      date,
      deadline,
      ctc,
      location,
      jobDescription,
      ctcBreakup,
      bondDetails,
      selectionProcess,
      attachmentUrl,
      minCgpa,
      maxBacklogs,
      selectedBranches,
      status,
      tier,
    } = formData

    if (!companyId || !role.trim() || !date) {
      toast({
        title: "Missing required fields",
        description: "Please specify company, role title, and drive date.",
        variant: "destructive",
      })
      return
    }

    try {
      setSubmitting(true)
      // Package structured eligibility criteria
      const eligibilityCriteria = JSON.stringify({
        minCgpa: parseFloat(minCgpa) || 7.0,
        maxBacklogs: parseInt(maxBacklogs, 10) || 0,
        allowedBranches: selectedBranches,
        tier,
      })

      await api.post("/placements", {
        companyId,
        role,
        ctc: ctc ? `${ctc} LPA` : "",
        location,
        date,
        deadline: deadline || null,
        jobDescription,
        ctcBreakup,
        bondDetails,
        selectionProcess,
        attachmentUrl,
        eligibilityCriteria,
        status,
      })

      toast({
        title: "Campus Drive Published",
        description: `Drive for ${role} successfully scheduled.`,
      })

      setIsDialogOpen(false)
      setFormData({
        companyId: "",
        role: "",
        ctc: "",
        tier: "Dream",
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
        selectedBranches: ["CSE", "IT", "ECE"],
        status: "scheduled",
      })
      fetchData()
    } catch (error: any) {
      toast({
        title: "Error creating drive",
        description: error.message || "Failed to schedule drive",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleStatusUpdate = async (id: string, newStatus: string) => {
    try {
      await api.patch(`/placements/${id}`, { status: newStatus })
      setDrives((prev) => prev.map((d) => (d.id === id ? { ...d, status: newStatus } : d)))
      toast({ title: "Status Updated", description: `Drive is now marked as ${newStatus}.` })
      fetchData()
    } catch (error: any) {
      toast({ title: "Error", description: error.message || "Failed to update drive status", variant: "destructive" })
    }
  }

  const handleDeleteDrive = async (id: string) => {
    if (!confirm("Are you sure you want to delete this placement drive? All candidate applications for this drive will also be permanently deleted.")) {
      return
    }
    try {
      await api.delete(`/placements/${id}`)
      toast({ title: "Drive Deleted", description: "Placement drive and its candidate applications have been removed." })
      fetchData()
    } catch (error: any) {
      toast({ title: "Delete Failed", description: error.message || "Failed to delete drive", variant: "destructive" })
    }
  }

  const handleCleanAllDrives = async () => {
    if (!confirm("⚠️ CAUTION: Are you sure you want to delete ALL previous placement drives and applications? This cannot be undone.")) {
      return
    }
    try {
      setLoading(true)
      const res = await api.post("/placements/clean-all", {})
      toast({
        title: "All Previous Drives Removed",
        description: `Successfully cleaned ${res.deletedDrives || 0} drive(s) and ${res.deletedApplications || 0} application(s).`,
      })
      fetchData()
    } catch (error: any) {
      toast({ title: "Cleanup Error", description: error.message || "Failed to clean all drives", variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }

  // Filtered drives
  const filteredDrives = useMemo(() => {
    return drives.filter((drive) => {
      const matchesSearch =
        drive.company?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        drive.role?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        drive.location?.toLowerCase().includes(searchQuery.toLowerCase())

      const matchesStatus = statusFilter === "all" || drive.status === statusFilter

      let matchesTier = true
      if (tierFilter !== "all") {
        const ctcNum = parseFloat(drive.ctc || "0")
        if (tierFilter === "super_dream") matchesTier = ctcNum >= 15
        else if (tierFilter === "dream") matchesTier = ctcNum >= 8 && ctcNum < 15
        else if (tierFilter === "core") matchesTier = ctcNum >= 5 && ctcNum < 8
        else if (tierFilter === "mass") matchesTier = ctcNum > 0 && ctcNum < 5
      }

      return matchesSearch && matchesStatus && matchesTier
    })
  }, [drives, searchQuery, statusFilter, tierFilter])

  const handleExportDrivesList = () => {
    if (drives.length === 0) return
    const exportData = drives.map((d, i) => ({
      "S.No": i + 1,
      Company: d.company?.name || "N/A",
      Role: d.role,
      "Package (CTC)": d.ctc || "N/A",
      Location: d.location || "N/A",
      "Drive Date": d.date ? format(new Date(d.date), "yyyy-MM-dd HH:mm") : "N/A",
      Status: d.status?.toUpperCase(),
      "Total Applicants": d._count?.applications || 0,
    }))
    exportToCSV(
      exportData,
      "GL_Bajaj_Placement_Drives_Summary",
      [
        { key: "S.No", label: "S.No" },
        { key: "Company", label: "Company" },
        { key: "Role", label: "Role" },
        { key: "Package (CTC)", label: "Package (CTC)" },
        { key: "Location", label: "Location" },
        { key: "Drive Date", label: "Drive Date" },
        { key: "Status", label: "Status" },
        { key: "Total Applicants", label: "Total Applicants" },
      ]
    )
  }

  return (
    <div className="space-y-6 pb-12 animate-fade-up stagger-1">
      {/* ════════════════════════════════════════════════════════════════════════ */}
      {/* 📊 TOP INTERACTIVE FUNNEL / METRICS RAIL                                */}
      {/* ════════════════════════════════════════════════════════════════════════ */}
      <div className="grid gap-3 grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
        {/* Total Drives */}
        <Card
          onClick={() => setStatusFilter("all")}
          className={cn(
            "cursor-pointer transition-all border-border/70 hover:shadow-md hover:border-brown-800/40",
            statusFilter === "all" && "ring-2 ring-brown-800 bg-brown-800/5"
          )}
        >
          <CardHeader className="flex flex-row items-center justify-between pb-1 pt-4 px-4 space-y-0">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Total Drives</CardTitle>
            <Briefcase className="h-4 w-4 text-brown-800" />
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="text-2xl font-bold font-display text-foreground">{stats?.totalDrives ?? drives.length}</div>
            <p className="text-[10px] text-muted-foreground mt-0.5">Active academic season</p>
          </CardContent>
        </Card>

        {/* Scheduled */}
        <Card
          onClick={() => setStatusFilter("scheduled")}
          className={cn(
            "cursor-pointer transition-all border-border/70 hover:shadow-md hover:border-brown-800/40",
            statusFilter === "scheduled" && "ring-2 ring-brown-800 bg-brown-800/5"
          )}
        >
          <CardHeader className="flex flex-row items-center justify-between pb-1 pt-4 px-4 space-y-0">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Scheduled</CardTitle>
            <Clock className="h-4 w-4 text-amber-600" />
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="text-2xl font-bold font-display text-amber-700">
              {stats?.scheduledCount ?? drives.filter((d) => d.status === "scheduled").length}
            </div>
            <p className="text-[10px] text-muted-foreground mt-0.5">Upcoming registration</p>
          </CardContent>
        </Card>

        {/* Ongoing (with Pulse) */}
        <Card
          onClick={() => setStatusFilter("ongoing")}
          className={cn(
            "cursor-pointer transition-all border-border/70 hover:shadow-md hover:border-emerald-500/40 relative overflow-hidden",
            statusFilter === "ongoing" && "ring-2 ring-emerald-600 bg-emerald-500/5"
          )}
        >
          <CardHeader className="flex flex-row items-center justify-between pb-1 pt-4 px-4 space-y-0">
            <div className="flex items-center gap-1.5">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <CardTitle className="text-xs font-bold uppercase tracking-wider text-emerald-800">Ongoing Now</CardTitle>
            </div>
            <Sparkles className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="text-2xl font-bold font-display text-emerald-700">
              {stats?.ongoingCount ?? drives.filter((d) => d.status === "ongoing").length}
            </div>
            <p className="text-[10px] text-muted-foreground mt-0.5">Live interviews & tests</p>
          </CardContent>
        </Card>

        {/* Total Placed */}
        <Card className="border-border/70 bg-card">
          <CardHeader className="flex flex-row items-center justify-between pb-1 pt-4 px-4 space-y-0">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Total Placed</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="text-2xl font-bold font-display text-foreground">{stats?.placedCount ?? stats?.totalOffers ?? 0}</div>
            <p className="text-[10px] text-muted-foreground mt-0.5">Offers issued to date</p>
          </CardContent>
        </Card>

        {/* Total Applications */}
        <Card className="col-span-2 md:col-span-1 border-border/70 bg-card">
          <CardHeader className="flex flex-row items-center justify-between pb-1 pt-4 px-4 space-y-0">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Applications</CardTitle>
            <Users className="h-4 w-4 text-brown-800" />
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="text-2xl font-bold font-display text-brown-900">{stats?.totalApplications ?? 0}</div>
            <p className="text-[10px] text-muted-foreground mt-0.5">Student submissions</p>
          </CardContent>
        </Card>
      </div>

      {/* ════════════════════════════════════════════════════════════════════════ */}
      {/* 🚀 PAGE HEADER & ACTIONS                                                 */}
      {/* ════════════════════════════════════════════════════════════════════════ */}
      <PageHeader
        title="Placement Drives Command Center"
        description="Schedule campus recruitment drives, configure cutoffs, and manage real-time shortlisting pipelines."
        action={
          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportDrivesList}
              className="h-9 gap-1.5 font-semibold text-xs border-border/80 hover:bg-muted/60"
            >
              <Download className="h-3.5 w-3.5" /> Export Drives CSV
            </Button>

            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button className="h-9 gap-2 font-semibold text-xs shadow-sm bg-brown-800 hover:bg-brown-900 text-cream cursor-pointer">
                  <Plus className="h-4 w-4" /> Schedule Campus Drive
                </Button>
              </DialogTrigger>
              <DialogContent className="w-[calc(100vw-1.5rem)] sm:max-w-[580px] max-h-[90dvh] overflow-y-auto p-0 gap-0 border-border/80 shadow-2xl">
                <DialogHeader className="p-4 sm:p-6 pb-4 border-b border-border/60 bg-muted/20 text-left">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-brown-800/10 text-brown-900 border border-brown-800/20">
                      <Building2 className="h-6 w-6" />
                    </div>
                    <div>
                      <DialogTitle className="text-xl font-bold font-display text-foreground">
                        Schedule Placement Drive
                      </DialogTitle>
                      <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                        Configure institutional cutoffs, allowed branches, package tier, and interview dates.
                      </DialogDescription>
                    </div>
                  </div>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-5 text-xs">
                  {/* Company & Role */}
                  <div className="space-y-3.5">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                        Hiring Company <span className="text-destructive">*</span>
                      </Label>
                      <Select
                        value={formData.companyId}
                        onValueChange={(val) => handleSelectChange("companyId", val)}
                      >
                        <SelectTrigger className="h-10 bg-card border-border/80">
                          <SelectValue placeholder="Select registered company" />
                        </SelectTrigger>
                        <SelectContent>
                          {companies.map((c) => (
                            <SelectItem key={c.id} value={c.id}>
                              {c.name} ({c.industry || "Recruiter"})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                        Role / Designation <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        name="role"
                        value={formData.role}
                        onChange={handleInputChange}
                        placeholder="e.g. Associate Software Engineer (SDE-1)"
                        required
                        className="h-10 bg-card border-border/80"
                      />
                    </div>
                  </div>

                  {/* CTC, Tier, and Location */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                        Package (LPA)
                      </Label>
                      <Input
                        name="ctc"
                        value={formData.ctc}
                        onChange={handleInputChange}
                        placeholder="e.g. 14.5"
                        className="h-10 bg-card border-border/80"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                        Placement Tier
                      </Label>
                      <Select
                        value={formData.tier}
                        onValueChange={(val) => handleSelectChange("tier", val)}
                      >
                        <SelectTrigger className="h-10 bg-card border-border/80">
                          <SelectValue placeholder="Tier" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Super Dream">Super Dream (≥ 15 LPA)</SelectItem>
                          <SelectItem value="Dream">Dream (8 - 15 LPA)</SelectItem>
                          <SelectItem value="Core">Core (5 - 8 LPA)</SelectItem>
                          <SelectItem value="Mass">Mass Recruitment (&lt; 5 LPA)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                        Location
                      </Label>
                      <Input
                        name="location"
                        value={formData.location}
                        onChange={handleInputChange}
                        placeholder="e.g. Noida / Bangalore"
                        className="h-10 bg-card border-border/80"
                      />
                    </div>
                  </div>

                  {/* Drive Date & Deadline */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                        Drive Date &amp; Time <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        name="date"
                        type="datetime-local"
                        value={formData.date}
                        onChange={handleInputChange}
                        required
                        className="h-10 bg-card border-border/80"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                        Application Deadline
                      </Label>
                      <Input
                        name="deadline"
                        type="datetime-local"
                        value={formData.deadline}
                        onChange={handleInputChange}
                        className="h-10 bg-card border-border/80"
                      />
                    </div>
                  </div>

                  {/* Job Description & Specs */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                      Job Description &amp; Responsibilities
                    </Label>
                    <textarea
                      name="jobDescription"
                      value={formData.jobDescription}
                      onChange={handleInputChange}
                      rows={3}
                      placeholder="Describe key responsibilities, technical skill requirements, and job specs..."
                      className="w-full rounded-md border border-border/80 bg-card p-3 text-xs focus:outline-none focus:ring-2 focus:ring-brown-800/20"
                    />
                  </div>

                  {/* CTC Breakup & Bond */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                        CTC Breakup
                      </Label>
                      <Input
                        name="ctcBreakup"
                        value={formData.ctcBreakup}
                        onChange={handleInputChange}
                        placeholder="e.g. Base: 10 LPA + Bonus: 2 LPA"
                        className="h-9 bg-card border-border/80"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                        Service Bond / Agreement
                      </Label>
                      <Input
                        name="bondDetails"
                        value={formData.bondDetails}
                        onChange={handleInputChange}
                        placeholder="e.g. 2 Years service bond or No Bond"
                        className="h-9 bg-card border-border/80"
                      />
                    </div>
                  </div>

                  {/* Selection Process & Document Link */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                        Selection Rounds
                      </Label>
                      <Input
                        name="selectionProcess"
                        value={formData.selectionProcess}
                        onChange={handleInputChange}
                        placeholder="e.g. Online Test -> Tech 1 -> HR"
                        className="h-9 bg-card border-border/80"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                        Attachment / Document URL
                      </Label>
                      <Input
                        name="attachmentUrl"
                        value={formData.attachmentUrl}
                        onChange={handleInputChange}
                        placeholder="https://drive.google.com/... (PDF JD)"
                        className="h-9 bg-card border-border/80"
                      />
                    </div>
                  </div>

                  {/* Institutional Cutoffs & Eligibility */}
                  <div className="p-4 rounded-md bg-muted/20 border border-border/70 space-y-3.5">
                    <div className="flex items-center gap-2">
                      <GraduationCap className="h-4 w-4 text-brown-800" />
                      <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                        Eligibility &amp; Cutoff Parameters
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label className="text-[11px] font-semibold text-muted-foreground">
                          Minimum B.Tech CGPA
                        </Label>
                        <Input
                          name="minCgpa"
                          value={formData.minCgpa}
                          onChange={handleInputChange}
                          placeholder="7.0"
                          className="h-9 bg-card"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-[11px] font-semibold text-muted-foreground">
                          Max Active Backlogs Allowed
                        </Label>
                        <Input
                          name="maxBacklogs"
                          value={formData.maxBacklogs}
                          onChange={handleInputChange}
                          placeholder="0"
                          className="h-9 bg-card"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5 pt-1">
                      <Label className="text-[11px] font-semibold text-muted-foreground">
                        Eligible Branches
                      </Label>
                      <div className="flex flex-wrap gap-1.5">
                        {BRANCH_OPTIONS.map((branch) => {
                          const isSelected = formData.selectedBranches.includes(branch)
                          return (
                            <button
                              key={branch}
                              type="button"
                              onClick={() => handleBranchToggle(branch)}
                              className={cn(
                                "px-2.5 py-1 rounded-sm text-xs font-semibold border transition-all cursor-pointer",
                                isSelected
                                  ? "bg-brown-800 text-cream border-brown-800 shadow-xs"
                                  : "bg-card text-muted-foreground border-border/70 hover:bg-muted/50"
                              )}
                            >
                              {branch}
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  </div>

                  <DialogFooter className="pt-4 border-t border-border/60 flex items-center justify-end gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsDialogOpen(false)}
                      disabled={submitting}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={submitting || !formData.companyId || !formData.role.trim() || !formData.date}
                      className="min-w-[140px] font-semibold bg-brown-800 hover:bg-brown-900 text-cream"
                    >
                      {submitting ? (
                        <span className="flex items-center gap-1.5">
                          <Loader2 className="h-4 w-4 animate-spin" /> Scheduling...
                        </span>
                      ) : (
                        "Publish Campus Drive"
                      )}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        }
      />

      {/* ════════════════════════════════════════════════════════════════════════ */}
      {/* 🔍 SEARCH, FACETED FILTERS & VIEW MODE SWITCHER                          */}
      {/* ════════════════════════════════════════════════════════════════════════ */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-card rounded-md border border-border/70 shadow-xs">
        {/* Search */}
        <div className="relative w-full sm:flex-1 sm:min-w-[240px] sm:max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search company, role, or location..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-10 sm:h-9 text-xs bg-muted/20 border-border/70"
          />
        </div>

        {/* Filter Pills & View Toggles */}
        <div className="flex w-full sm:w-auto items-center gap-2 flex-wrap">
          {/* Status Pills */}
          <div className="grid w-full grid-cols-4 sm:inline-flex sm:w-auto items-center rounded-md border border-border/70 bg-muted/30 p-0.5">
            {["all", "scheduled", "ongoing", "completed"].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={cn(
                  "px-1.5 sm:px-3 py-1.5 sm:py-1 rounded-sm text-[10px] sm:text-xs font-bold uppercase tracking-wider transition-all cursor-pointer truncate",
                  statusFilter === st
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {st}
              </button>
            ))}
          </div>

          {/* Package Tier Dropdown */}
          <Select value={tierFilter} onValueChange={setTierFilter}>
            <SelectTrigger className="h-9 flex-1 sm:flex-none sm:w-[140px] text-xs border-border/70 bg-card">
              <SelectValue placeholder="Package Tier" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Packages</SelectItem>
              <SelectItem value="super_dream">Super Dream (≥ 15 LPA)</SelectItem>
              <SelectItem value="dream">Dream (8 - 15 LPA)</SelectItem>
              <SelectItem value="core">Core (5 - 8 LPA)</SelectItem>
              <SelectItem value="mass">Mass (&lt; 5 LPA)</SelectItem>
            </SelectContent>
          </Select>

          {/* View Mode Toggle (Grid / Table) */}
          <div className="flex items-center rounded-md border border-border/70 bg-muted/30 p-0.5">
            <button
              onClick={() => setViewMode("grid")}
              className={cn(
                "p-1.5 rounded-sm transition-colors cursor-pointer",
                viewMode === "grid" ? "bg-background text-foreground shadow-xs" : "text-muted-foreground"
              )}
              title="Card Grid View"
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              onClick={() => setViewMode("table")}
              className={cn(
                "p-1.5 rounded-sm transition-colors cursor-pointer",
                viewMode === "table" ? "bg-background text-foreground shadow-xs" : "text-muted-foreground"
              )}
              title="Dense Table View"
            >
              <TableIcon className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* ════════════════════════════════════════════════════════════════════════ */}
      {/* 🗂️ DRIVES LIST: CARD GRID VIEW                                          */}
      {/* ════════════════════════════════════════════════════════════════════════ */}
      {loading ? (
        <LoadingGrid items={6} />
      ) : fetchError ? (
        <Card className="border-destructive/30 bg-destructive/5">
          <CardContent className="flex flex-col items-center justify-center p-8 sm:p-12 text-center">
            <AlertTriangle className="h-8 w-8 text-destructive mb-3" />
            <h4 className="text-base font-bold text-foreground">Failed to Load Placement Drives</h4>
            <p className="text-xs text-muted-foreground max-w-sm mt-1">
              There was a problem loading the drives list. Please try again.
            </p>
            <Button variant="outline" size="sm" onClick={fetchData} className="mt-4 gap-1.5 text-xs font-semibold">
              <RotateCcw className="h-3.5 w-3.5" /> Retry
            </Button>
          </CardContent>
        </Card>
      ) : filteredDrives.length === 0 ? (
        <Card className="border-border/60">
          <CardContent className="flex flex-col items-center justify-center p-12 text-center">
            <div className="rounded-full bg-muted/40 p-4 mb-3">
              <Briefcase className="h-8 w-8 text-muted-foreground/40" />
            </div>
            <h4 className="text-base font-bold text-foreground">No Placement Drives Found</h4>
            <p className="text-xs text-muted-foreground max-w-sm mt-1">
              No recruitment drives match your current search query and filters.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSearchQuery("")
                setStatusFilter("all")
                setTierFilter("all")
              }}
              className="mt-4 text-xs font-semibold"
            >
              Reset Filters
            </Button>
          </CardContent>
        </Card>
      ) : viewMode === "grid" ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredDrives.map((drive) => {
            const isOngoing = drive.status === "ongoing"
            const isCompleted = drive.status === "completed"
            const applicantCount = drive._count?.applications ?? 0

            return (
              <Card
                key={drive.id}
                className="border-border/70 hover:border-brown-800/40 hover:shadow-lg transition-all duration-200 flex flex-col justify-between overflow-hidden group"
              >
                <div>
                  <CardHeader className="pb-3 border-b border-border/40 bg-muted/10">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-brown-800/10 border border-brown-800/20 text-brown-900 group-hover:scale-105 transition-transform">
                          <Building2 className="h-5 w-5" />
                        </div>
                        <div>
                          <CardTitle className="text-base font-bold font-display line-clamp-1">{drive.role}</CardTitle>
                          <CardDescription className="text-xs font-semibold text-foreground/80">
                            {drive.company?.name}
                          </CardDescription>
                        </div>
                      </div>

                      <Badge
                        variant="outline"
                        className={cn(
                          "text-[10px] font-bold uppercase tracking-wider shrink-0",
                          isOngoing
                            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 font-bold animate-pulse"
                            : isCompleted
                            ? "border-muted text-muted-foreground bg-muted/30"
                            : "border-amber-500/30 bg-amber-500/10 text-amber-700"
                        )}
                      >
                        {drive.status}
                      </Badge>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-3.5 pt-4 text-xs">
                    {/* Metadata Badges */}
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
                      {drive.date && (
                        <span className="flex items-center gap-1 bg-muted/30 px-2 py-0.5 rounded-sm">
                          <Calendar className="h-3 w-3" /> {format(new Date(drive.date), "dd MMM yyyy")}
                        </span>
                      )}
                    </div>

                    {/* Inline Applicant Metric */}
                    <div className="flex items-center justify-between p-2.5 rounded-md bg-muted/20 border border-border/50">
                      <span className="text-xs text-muted-foreground font-medium flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5 text-brown-800" /> Total Applications:
                      </span>
                      <span className="text-sm font-bold text-foreground font-mono">{applicantCount}</span>
                    </div>

                    {/* Criteria snippet */}
                    {drive.eligibilityCriteria && (
                      <div className="text-[11px] text-muted-foreground border-t border-border/40 pt-2.5 line-clamp-2">
                        <span className="font-bold text-foreground">Criteria: </span>
                        <span>{formatEligibilityCriteria(drive.eligibilityCriteria)}</span>
                      </div>
                    )}
                  </CardContent>
                </div>

                {/* Card Actions */}
                <div className="p-4 pt-3 border-t border-border/40 mt-3 flex items-center justify-between gap-2">
                  <Link href={`/admin/placements/${drive.id}`} className="flex-1">
                    <Button
                      size="sm"
                      className="w-full h-10 sm:h-9 text-xs font-semibold bg-brown-800 hover:bg-brown-900 text-cream cursor-pointer gap-1.5"
                    >
                      <Layers className="h-3.5 w-3.5" /> Manage Pipeline ({applicantCount})
                    </Button>
                  </Link>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button size="sm" variant="ghost" className="h-10 w-10 sm:h-9 sm:w-9 p-0 cursor-pointer">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel>Drive Status</DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => handleStatusUpdate(drive.id, "scheduled")}>
                        Mark as Scheduled
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleStatusUpdate(drive.id, "ongoing")}>
                        Mark as Ongoing
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleStatusUpdate(drive.id, "completed")}>
                        Mark as Completed
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onClick={() => handleDeleteDrive(drive.id)}
                        className="text-rose-600 focus:text-rose-700 focus:bg-rose-50 font-semibold cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5 mr-1.5" /> Delete Drive
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </Card>
            )
          })}
        </div>
      ) : (
        /* ════════════════════════════════════════════════════════════════════════ */
        /* 📋 DENSE DATA TABLE VIEW                                                 */
        /* ════════════════════════════════════════════════════════════════════════ */
        <Card className="border-border/70 overflow-hidden">
          <Table>
            <TableHeader className="bg-muted/40 border-b border-border/70">
              <TableRow>
                <TableHead className="min-w-[200px]">Hiring Company &amp; Role</TableHead>
                <TableHead>Package (CTC)</TableHead>
                <TableHead>Drive Date</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Applicants</TableHead>
                <TableHead className="text-right pr-6">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredDrives.map((drive) => (
                <TableRow key={drive.id} className="hover:bg-muted/30 transition-colors">
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-brown-800/10 text-brown-900 border border-brown-800/20 font-bold text-xs">
                        <Building2 className="h-4 w-4" />
                      </div>
                      <div className="flex flex-col">
                        <span className="font-bold text-sm text-foreground">{drive.role}</span>
                        <span className="text-xs text-muted-foreground">{drive.company?.name}</span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="font-bold text-xs text-amber-700 bg-amber-500/10 px-2 py-0.5 rounded-sm border border-amber-500/20">
                      {drive.ctc || "—"}
                    </span>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {drive.date ? format(new Date(drive.date), "dd MMM yyyy") : "—"}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{drive.location || "—"}</TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={cn(
                        "text-[10px] font-bold uppercase",
                        drive.status === "ongoing"
                          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700"
                          : drive.status === "completed"
                          ? "border-muted text-muted-foreground"
                          : "border-amber-500/30 bg-amber-500/10 text-amber-700"
                      )}
                    >
                      {drive.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-bold font-mono text-xs">
                    {drive._count?.applications ?? 0}
                  </TableCell>
                  <TableCell className="text-right pr-6">
                    <div className="flex items-center justify-end gap-1.5">
                      <Link href={`/admin/placements/${drive.id}`}>
                        <Button
                          size="sm"
                          className="h-8 text-xs font-semibold bg-brown-800 hover:bg-brown-900 text-cream cursor-pointer"
                        >
                          Manage Pipeline
                        </Button>
                      </Link>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDeleteDrive(drive.id)}
                        className="h-8 w-8 p-0 text-muted-foreground hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                        title="Delete Drive"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      {/* ════════════════════════════════════════════════════════════════════════ */}
      {/* 🧭 MASTER-DETAIL OPERATIONS DRAWER                                       */}
      {/* ════════════════════════════════════════════════════════════════════════ */}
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
