"use client"

import React, { useEffect, useState, useMemo } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { hasStaffActionPermission } from "@/lib/staff-permissions"
import { startNavigationProgress } from "@/components/layout/navigation-progress"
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
  ChevronDown,
  Layers,
  GraduationCap,
  Trash2,
  BellRing,
  MoreVertical,
  Mail,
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
import { DataTableToolbar } from "@/components/layout/dashboard/data-table-toolbar"
import { useToast } from "@/hooks/use-toast"
import { api } from "@/lib/api"
import { useRealtime } from "@/contexts/ably-context"
import { exportToCSV } from "@/lib/export-utils"
import { cn } from "@/lib/utils"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { COMMON_ROUND_PRESETS } from "@/lib/drive-stages"
import { PROGRAM_GROUPS } from "@/data/programs"
import { getCurrentPlacementCycle, getPlacementCycleOptions } from "@/lib/academic-cycle"
import { format } from "date-fns"
import { DriveOperationsDrawer } from "@/modules/applications/components/drive-operations-drawer"
import { CoordinatorsDialog } from "@/modules/drives/components/coordinators-dialog"
import { RecruiterSlotsFeedbackPanel } from "@/modules/recruiter/components/recruiter-slots-feedback-panel"
import { UserCheck } from "lucide-react"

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
  const [cycleFilter, setCycleFilter] = useState("all")
  const cycleOptions = useMemo(() => getPlacementCycleOptions(), [])
  const [deleteDriveTargetId, setDeleteDriveTargetId] = useState<string | null>(null)
  const [isDeletingDrive, setIsDeletingDrive] = useState(false)
  const [cleanAllConfirmOpen, setCleanAllConfirmOpen] = useState(false)
  const [isCleaningAll, setIsCleaningAll] = useState(false)
  const [coordinatorsOpen, setCoordinatorsOpen] = useState(false)
  const [viewMode, setViewMode] = useState<"grid" | "table">("table")

  // Selected Drive for Workspace Drawer
  const [activeDrive, setActiveDrive] = useState<any | null>(null)
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)

  // Schedule Drive Form State
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [createStep, setCreateStep] = useState<1 | 2 | 3>(1)
  const [submitting, setSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    companyId: "",
    role: "",
    offerType: "FTE" as "FTE" | "INTERNSHIP" | "INTERNSHIP_PPO",
    stipend: "",
    internshipDuration: "",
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
    minClass10: "",
    minClass12: "",
    minAttendance: "",
    selectedBranches: ["CSE", "IT", "ECE"],
    selectedPassingYears: [] as number[],
    status: "scheduled",
    requireExternalPortal: false,
    externalPortalUrl: "",
    externalIdLabel: "Superset / Candidate ID",
    requirePortalEmail: false,
    requireProofUrl: false,
    externalInstructions: "",
    externalCustomFields: "",
  })

  const { toast } = useToast()
  const { user: currentUser } = useAuth()
  const { client: ablyClient } = useRealtime()
  const canCreateDrive = hasStaffActionPermission(currentUser, "manage_drives", "create")
  const canUpdateDrive = hasStaffActionPermission(currentUser, "manage_drives", "update")
  const canDeleteDrive = hasStaffActionPermission(currentUser, "manage_drives", "delete")
  const router = useRouter()
  const pathname = usePathname()
  const [openingPipeline, setOpeningPipeline] = useState<{ from: string; driveId: string } | null>(null)
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null)
  const activeOpeningDriveId = openingPipeline && openingPipeline.from === pathname ? openingPipeline.driveId : null

  const handleOpenPipeline = (driveId: string) => {
    setOpeningPipeline({ from: pathname, driveId })
    startNavigationProgress()
  }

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
      setFetchError(false)
      const [drivesData, companiesData, statsData] = await Promise.all([
        api.get("/placements", { fresh: silent }),
        api.get("/companies", { fresh: silent }).catch(() => []),
        api.get("/placements/stats", { fresh: silent }).catch(() => null),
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
    if (createStep < 3) return
    const {
      companyId,
      role,
      offerType,
      stipend,
      internshipDuration,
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
      minClass10,
      minClass12,
      minAttendance,
      selectedBranches,
      selectedPassingYears,
      status,
      tier,
      requireExternalPortal,
      externalPortalUrl,
      externalIdLabel,
      requirePortalEmail,
      requireProofUrl,
      externalInstructions,
      externalCustomFields,
    } = formData

    if (!companyId || !role.trim() || !date) {
      toast({
        title: "Missing required fields",
        description: "Please specify company, role title, and drive date.",
        variant: "destructive",
      })
      return
    }

    const formattedCtc =
      offerType === "INTERNSHIP"
        ? stipend.trim()
          ? `${stipend.trim()}${internshipDuration.trim() ? ` (${internshipDuration.trim()})` : ""}`
          : "Internship"
        : offerType === "INTERNSHIP_PPO"
        ? [
            stipend.trim() ? `Stipend: ${stipend.trim()}` : "",
            ctc.trim() ? `PPO: ${ctc.trim()} LPA` : "",
          ]
            .filter(Boolean)
            .join(" + ") || "Internship + PPO"
        : ctc.trim()
        ? `${ctc.trim()} LPA`
        : ""

    try {
      setSubmitting(true)
      // Package structured eligibility criteria + optional external portal requirements
      const parsedCustomFields = externalCustomFields
        .split(",")
        .map((f) => f.trim())
        .filter(Boolean)

      const eligibilityCriteria = JSON.stringify({
        minCgpa: parseFloat(minCgpa) || 7.0,
        maxBacklogs: parseInt(maxBacklogs, 10) || 0,
        ...(minClass10 ? { minClass10: parseFloat(minClass10) } : {}),
        ...(minClass12 ? { minClass12: parseFloat(minClass12) } : {}),
        ...(minAttendance ? { minAttendance: parseFloat(minAttendance) } : {}),
        allowedBranches: selectedBranches,
        ...(selectedPassingYears.length > 0 ? { allowedPassingYears: selectedPassingYears } : {}),
        tier,
        offerDetails: {
          offerType,
          ...(stipend.trim() ? { stipend: stipend.trim() } : {}),
          ...(internshipDuration.trim() ? { internshipDuration: internshipDuration.trim() } : {}),
          ...(ctc.trim() ? { fullTimeCtc: `${ctc.trim()} LPA` } : {}),
        },
        ...(requireExternalPortal
          ? {
              externalPortal: {
                required: true,
                portalUrl: externalPortalUrl.trim() || undefined,
                idLabel: externalIdLabel.trim() || "External Application ID",
                requireEmail: requirePortalEmail,
                requireProofUrl: requireProofUrl,
                instructions: externalInstructions.trim() || undefined,
                customFields: parsedCustomFields,
              },
            }
          : {}),
      })

      await api.post("/placements", {
        companyId,
        role,
        ctc: formattedCtc,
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
        offerType: "FTE",
        stipend: "",
        internshipDuration: "",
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
        minClass10: "",
        minClass12: "",
    minAttendance: "",
        selectedBranches: ["CSE", "IT", "ECE"],
        selectedPassingYears: [],
        status: "scheduled",
        requireExternalPortal: false,
        externalPortalUrl: "",
        externalIdLabel: "Superset / Candidate ID",
        requirePortalEmail: false,
        requireProofUrl: false,
        externalInstructions: "",
        externalCustomFields: "",
      })
      fetchData(true)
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

  const handleSendReminder = async (id: string, sendEmail: boolean) => {
    try {
      const res = await api.post(`/placements/${id}/remind`, { sendEmail })
      toast({
        title: "Deadline Reminder Sent",
        description: res.message,
      })
    } catch (error: any) {
      toast({
        title: "Reminder Failed",
        description: error?.message || "Could not send deadline reminder.",
        variant: "destructive",
      })
    }
  }

  const handleStatusUpdate = async (id: string, newStatus: string) => {
    const previous = drives.find((d) => d.id === id)?.status
    setUpdatingStatusId(id)
    setDrives((prev) => prev.map((d) => (d.id === id ? { ...d, status: newStatus } : d)))
    try {
      await api.patch(`/placements/${id}`, { status: newStatus })
      toast({ title: "Status Updated", description: `Drive is now marked as ${newStatus}.` })
      void fetchData(true)
    } catch (error: any) {
      if (previous !== undefined) {
        setDrives((prev) => prev.map((d) => (d.id === id ? { ...d, status: previous } : d)))
      }
      toast({ title: "Error", description: error.message || "Failed to update drive status", variant: "destructive" })
    } finally {
      setUpdatingStatusId(null)
    }
  }

  const handleDeleteDrive = (id: string) => {
    setDeleteDriveTargetId(id)
  }

  const confirmDeleteDrive = async () => {
    if (!deleteDriveTargetId) return
    setIsDeletingDrive(true)
    try {
      await api.delete(`/placements/${deleteDriveTargetId}`)
      toast({ title: "Drive Deleted", description: "Placement drive and its candidate applications have been removed." })
      setDeleteDriveTargetId(null)
      fetchData(true)
    } catch (error: any) {
      toast({ title: "Delete Failed", description: error.message || "Failed to delete drive", variant: "destructive" })
    } finally {
      setIsDeletingDrive(false)
    }
  }

  const handleCleanAllDrives = () => {
    setCleanAllConfirmOpen(true)
  }

  const confirmCleanAllDrives = async () => {
    setIsCleaningAll(true)
    try {
      const res = await api.post("/placements/clean-all", {})
      toast({
        title: "All Previous Drives Removed",
        description: `Successfully cleaned ${res.deletedDrives || 0} drive(s) and ${res.deletedApplications || 0} application(s).`,
      })
      setCleanAllConfirmOpen(false)
      fetchData(true)
    } catch (error: any) {
      toast({ title: "Cleanup Error", description: error.message || "Failed to clean all drives", variant: "destructive" })
    } finally {
      setIsCleaningAll(false)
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
      const matchesCycle = cycleFilter === "all" || (drive.placementCycle || getCurrentPlacementCycle()) === cycleFilter

      let matchesTier = true
      if (tierFilter !== "all") {
        const ctcNum = parseFloat(drive.ctc || "0")
        if (tierFilter === "super_dream") matchesTier = ctcNum >= 15
        else if (tierFilter === "dream") matchesTier = ctcNum >= 8 && ctcNum < 15
        else if (tierFilter === "core") matchesTier = ctcNum >= 5 && ctcNum < 8
        else if (tierFilter === "mass") matchesTier = ctcNum > 0 && ctcNum < 5
      }

      return matchesSearch && matchesStatus && matchesTier && matchesCycle
    })
  }, [drives, searchQuery, statusFilter, tierFilter, cycleFilter])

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
    <div className="space-y-4 pb-8 animate-fade-up stagger-1">
      {/* ════════════════════════════════════════════════════════════════════════ */}
      {/* 🚀 PAGE HEADER & ACTIONS                                                 */}
      {/* ════════════════════════════════════════════════════════════════════════ */}
      <PageHeader
        title="Placement Drives"
        className="mb-4"
        action={
          <div className="flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 gap-1.5 px-2.5 text-xs font-medium border-border/80 bg-card hover:bg-muted/60 cursor-pointer"
                >
                  Actions
                  <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem
                  onClick={() => setCoordinatorsOpen(true)}
                  className="cursor-pointer gap-2 text-xs font-medium"
                >
                  <UserCheck className="h-3.5 w-3.5 text-muted-foreground" />
                  Coordinators
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={handleExportDrivesList}
                  className="cursor-pointer gap-2 text-xs font-medium"
                >
                  <Download className="h-3.5 w-3.5 text-muted-foreground" />
                  Export Drives (.xlsx)
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <Dialog
              open={isDialogOpen}
              onOpenChange={(open) => {
                setIsDialogOpen(open)
                if (!open) setCreateStep(1)
              }}
            >
              {canCreateDrive && (
                <DialogTrigger asChild>
                  <Button size="sm" className="h-8 gap-1.5 px-3 text-xs font-semibold shadow-sm bg-brown-800 hover:bg-brown-900 text-cream cursor-pointer">
                    <Plus className="h-3.5 w-3.5" /> Schedule Drive
                  </Button>
                </DialogTrigger>
              )}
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
                  {/* 3-Step Guided Wizard Indicator */}
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { step: 1 as const, title: "1. Role & Schedule" },
                      { step: 2 as const, title: "2. Rounds & JD" },
                      { step: 3 as const, title: "3. Eligibility & Portal" },
                    ].map((item) => (
                      <button
                        key={item.step}
                        type="button"
                        onClick={() => {
                          if (item.step > 1 && (!formData.companyId || !formData.role.trim() || !formData.date)) {
                            toast({
                              title: "Complete Step 1 first",
                              description: "Select company, role title, and drive date before continuing.",
                              variant: "destructive",
                            })
                            return
                          }
                          setCreateStep(item.step)
                        }}
                        className={cn(
                          "rounded-sm border px-2.5 py-2 text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer truncate",
                          createStep === item.step
                            ? "border-brown-800 bg-brown-800 text-cream shadow-xs"
                            : createStep > item.step
                            ? "border-brown-800/30 bg-brown-800/10 text-brown-800 dark:text-amber-400"
                            : "border-border/70 bg-muted/20 text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {item.title}
                      </button>
                    ))}
                  </div>

                  {createStep === 1 && (
                    <div className="space-y-4">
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

                  {/* Offer Type Tiles */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                      Offer Structure <span className="text-destructive">*</span>
                    </Label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: "FTE" as const, label: "Full-Time (FTE)" },
                        { id: "INTERNSHIP" as const, label: "Internship Only" },
                        { id: "INTERNSHIP_PPO" as const, label: "Internship + PPO" },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            setFormData((prev) => ({ ...prev, offerType: opt.id }))
                          }
                          className={cn(
                            "rounded-sm border px-2.5 py-2 text-[11px] font-semibold transition-all cursor-pointer",
                            formData.offerType === opt.id
                              ? "border-brown-800 bg-brown-800/10 text-brown-900 ring-1 ring-brown-800 dark:text-amber-400 dark:ring-amber-500"
                              : "border-border/70 bg-card text-muted-foreground hover:bg-muted/40 hover:text-foreground"
                          )}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Stipend & Duration (for Internship / Internship + PPO) */}
                  {formData.offerType !== "FTE" && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-sm border border-amber-500/30 bg-amber-500/5 p-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                          Internship Stipend
                        </Label>
                        <Input
                          name="stipend"
                          value={formData.stipend}
                          onChange={handleInputChange}
                          placeholder="e.g. ₹25,000 / month"
                          className="h-9 bg-card border-border/80"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                          Internship Duration
                        </Label>
                        <Input
                          name="internshipDuration"
                          value={formData.internshipDuration}
                          onChange={handleInputChange}
                          placeholder="e.g. 6 Months"
                          className="h-9 bg-card border-border/80"
                        />
                      </div>
                    </div>
                  )}

                  {/* CTC, Tier, and Location */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {formData.offerType !== "INTERNSHIP" && (
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                          {formData.offerType === "INTERNSHIP_PPO" ? "Full-Time PPO (LPA)" : "Package (LPA)"}
                        </Label>
                        <Input
                          name="ctc"
                          value={formData.ctc}
                          onChange={handleInputChange}
                          placeholder="e.g. 14.5"
                          className="h-10 bg-card border-border/80"
                        />
                      </div>
                    )}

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
                      <div className="flex flex-wrap gap-1 pt-1">
                        {[
                          { label: "+24h", hours: 24 },
                          { label: "+3 Days", hours: 72 },
                          { label: "+7 Days", hours: 168 },
                        ].map((preset) => (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => {
                              const target = new Date(Date.now() + preset.hours * 3600 * 1000)
                              const local = new Date(target.getTime() - target.getTimezoneOffset() * 60000)
                                .toISOString()
                                .slice(0, 16)
                              setFormData((prev) => ({ ...prev, deadline: local }))
                            }}
                            className="rounded-sm border border-border/70 bg-muted/30 px-2 py-0.5 text-[10px] font-semibold text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                    </div>
                  )}

                  {createStep === 2 && (
                    <div className="space-y-4">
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
                        placeholder="e.g. Aptitude -> GD -> Tech 1 -> HR"
                        className="h-9 bg-card border-border/80"
                      />
                      <div className="flex flex-wrap gap-1 pt-1">
                        {COMMON_ROUND_PRESETS.map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() =>
                              setFormData((prev) => {
                                const existing = prev.selectionProcess
                                  .split(/\s*(?:->|→)\s*/)
                                  .map((s) => s.trim())
                                  .filter(Boolean)
                                if (existing.includes(preset)) return prev
                                return {
                                  ...prev,
                                  selectionProcess: [...existing, preset].join(" -> "),
                                }
                              })
                            }
                            className="rounded-sm border border-border/70 bg-muted/30 px-2 py-0.5 text-[10px] font-semibold text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                          >
                            + {preset}
                          </button>
                        ))}
                      </div>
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
                    </div>
                  )}

                  {createStep === 3 && (
                    <div className="space-y-4">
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
                          Minimum CGPA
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
                      <div className="space-y-1.5">
                        <Label className="text-[11px] font-semibold text-muted-foreground">
                          Minimum 10th % (Optional)
                        </Label>
                        <Input
                          name="minClass10"
                          value={formData.minClass10}
                          onChange={handleInputChange}
                          placeholder="e.g. 60"
                          className="h-9 bg-card"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-[11px] font-semibold text-muted-foreground">
                          Minimum 12th % (Optional)
                        </Label>
                        <Input
                          name="minClass12"
                          value={formData.minClass12}
                          onChange={handleInputChange}
                          placeholder="e.g. 60"
                          className="h-9 bg-card"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5 pt-1">
                      <Label className="text-[11px] font-semibold text-muted-foreground">
                        Minimum CDC Attendance % <span className="font-normal">(Optional gate)</span>
                      </Label>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {["", "60", "75", "80"].map((val) => {
                          const active = formData.minAttendance === val
                          return (
                            <button
                              key={val || "none"}
                              type="button"
                              onClick={() => setFormData((prev) => ({ ...prev, minAttendance: val }))}
                              className={cn(
                                "rounded-sm border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer",
                                active
                                  ? "border-brown-800 bg-brown-800 text-white"
                                  : "border-border bg-card text-muted-foreground hover:text-foreground"
                              )}
                            >
                              {val ? `≥ ${val}%` : "No Minimum"}
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    <div className="space-y-1.5 pt-1">
                      <Label className="text-[11px] font-semibold text-muted-foreground">
                        Eligible Passing Year(s) <span className="font-normal">(Leave empty for all years)</span>
                      </Label>
                      <div className="flex flex-wrap gap-1.5">
                        {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - 1 + i).map((yr) => {
                          const isSelected = formData.selectedPassingYears.includes(yr)
                          return (
                            <button
                              key={yr}
                              type="button"
                              onClick={() =>
                                setFormData((prev) => ({
                                  ...prev,
                                  selectedPassingYears: prev.selectedPassingYears.includes(yr)
                                    ? prev.selectedPassingYears.filter((y) => y !== yr)
                                    : [...prev.selectedPassingYears, yr].sort(),
                                }))
                              }
                              className={cn(
                                "px-2.5 py-1 rounded-sm text-xs font-mono font-semibold border transition-all cursor-pointer",
                                isSelected
                                  ? "bg-brown-800 text-cream border-brown-800 shadow-xs"
                                  : "bg-card text-muted-foreground border-border/70 hover:bg-muted/50"
                              )}
                            >
                              {yr}
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    <div className="space-y-2 pt-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Label className="text-[11px] font-semibold text-muted-foreground">
                          Eligible Programs &amp; Branches ({formData.selectedBranches.length} selected)
                        </Label>
                        <div className="flex flex-wrap gap-1">
                          {PROGRAM_GROUPS.map((group) => {
                            const allSelected = group.branches.every((b) => formData.selectedBranches.includes(b))
                            return (
                              <button
                                key={group.id}
                                type="button"
                                onClick={() =>
                                  setFormData((prev) => ({
                                    ...prev,
                                    selectedBranches: allSelected
                                      ? prev.selectedBranches.filter((b) => !group.branches.includes(b))
                                      : Array.from(new Set([...prev.selectedBranches, ...group.branches])),
                                  }))
                                }
                                className={cn(
                                  "px-2 py-0.5 rounded-sm text-[10px] font-bold uppercase tracking-wider border transition-colors cursor-pointer",
                                  allSelected
                                    ? "bg-brown-800/15 text-brown-800 dark:text-amber-400 border-brown-800/40"
                                    : "bg-card text-muted-foreground border-border/70 hover:text-foreground"
                                )}
                              >
                                {allSelected ? `✓ ${group.label}` : `+ ${group.label}`}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                      <div className="space-y-2 rounded-md border border-border/60 bg-card/60 p-2.5">
                        {PROGRAM_GROUPS.map((group) => (
                          <div key={group.id} className="space-y-1">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                              {group.label}
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {group.branches.map((branch) => {
                                const isSelected = formData.selectedBranches.includes(branch)
                                return (
                                  <button
                                    key={branch}
                                    type="button"
                                    onClick={() => handleBranchToggle(branch)}
                                    className={cn(
                                      "px-2 py-0.5 rounded-sm text-[11px] font-semibold border transition-all cursor-pointer",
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
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* External Company Portal Requirements (e.g. Capgemini, Cognizant, TCS) */}
                  <div className="p-4 rounded-md bg-muted/20 border border-border/70 space-y-3.5">
                    <label className="flex items-center gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.requireExternalPortal}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            requireExternalPortal: e.target.checked,
                          }))
                        }
                        className="h-4 w-4 rounded border-border accent-brown-800"
                      />
                      <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                        Requires External Portal Registration (Capgemini, Cognizant, Superset, TCS)
                      </span>
                    </label>

                    {formData.requireExternalPortal && (
                      <div className="space-y-3 pt-2 border-t border-border/50">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <Label className="text-[11px] font-semibold text-muted-foreground">
                              Company Portal URL
                            </Label>
                            <Input
                              name="externalPortalUrl"
                              value={formData.externalPortalUrl}
                              onChange={handleInputChange}
                              placeholder="https://app.joinsuperset.com/..."
                              className="h-9 bg-card font-mono text-xs"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-[11px] font-semibold text-muted-foreground">
                              Application ID Label
                            </Label>
                            <Input
                              name="externalIdLabel"
                              value={formData.externalIdLabel}
                              onChange={handleInputChange}
                              placeholder="e.g. Superset ID, Cognizant Candidate ID"
                              className="h-9 bg-card text-xs"
                            />
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-4 text-xs">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={formData.requirePortalEmail}
                              onChange={(e) =>
                                setFormData((prev) => ({
                                  ...prev,
                                  requirePortalEmail: e.target.checked,
                                }))
                              }
                              className="h-3.5 w-3.5 rounded border-border"
                            />
                            <span>Collect Registered Portal Email</span>
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={formData.requireProofUrl}
                              onChange={(e) =>
                                setFormData((prev) => ({
                                  ...prev,
                                  requireProofUrl: e.target.checked,
                                }))
                              }
                              className="h-3.5 w-3.5 rounded border-border"
                            />
                            <span>Require Screenshot / Proof URL</span>
                          </label>
                        </div>

                        <div className="space-y-1">
                          <Label className="text-[11px] font-semibold text-muted-foreground">
                            Extra Company Fields (comma-separated, optional)
                          </Label>
                          <Input
                            name="externalCustomFields"
                            value={formData.externalCustomFields}
                            onChange={handleInputChange}
                            placeholder="e.g. Preferred Job Location, Laptop Availability"
                            className="h-9 bg-card text-xs"
                          />
                        </div>

                        <div className="space-y-1">
                          <Label className="text-[11px] font-semibold text-muted-foreground">
                            Instructions for Students (optional)
                          </Label>
                          <Input
                            name="externalInstructions"
                            value={formData.externalInstructions}
                            onChange={handleInputChange}
                            placeholder="e.g. Register using your official college email ID before submitting ID here."
                            className="h-9 bg-card text-xs"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                    </div>
                  )}

                  <DialogFooter className="pt-4 border-t border-border/60 flex items-center justify-between gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        if (createStep > 1) {
                          setCreateStep((prev) => (prev - 1) as 1 | 2 | 3)
                        } else {
                          setIsDialogOpen(false)
                        }
                      }}
                      disabled={submitting}
                      className="cursor-pointer"
                    >
                      {createStep > 1 ? "Back" : "Cancel"}
                    </Button>
                    {createStep < 3 ? (
                      <Button
                        key="wizard-next-btn"
                        type="button"
                        onClick={() => {
                          if (createStep === 1 && (!formData.companyId || !formData.role.trim() || !formData.date)) {
                            toast({
                              title: "Missing required fields",
                              description: "Please select company, role title, and drive date.",
                              variant: "destructive",
                            })
                            return
                          }
                          setCreateStep((prev) => (prev + 1) as 1 | 2 | 3)
                        }}
                        className="min-w-[140px] font-semibold bg-brown-800 hover:bg-brown-900 text-cream cursor-pointer"
                      >
                        {createStep === 1 ? "Next: Rounds & JD" : "Next: Eligibility & Portal"}
                      </Button>
                    ) : (
                      <Button
                        key="wizard-submit-btn"
                        type="submit"
                        disabled={submitting || !formData.companyId || !formData.role.trim() || !formData.date}
                        className="min-w-[150px] font-semibold bg-brown-800 hover:bg-brown-900 text-cream cursor-pointer"
                      >
                        {submitting ? (
                          <span className="flex items-center gap-1.5">
                            <Loader2 className="h-4 w-4 animate-spin" /> Scheduling...
                          </span>
                        ) : (
                          "Publish Campus Drive"
                        )}
                      </Button>
                    )}
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        }
      />

      {/* Compact Single-Row KPI Telemetry Strip */}
      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 lg:grid-cols-5">
        {[
          {
            label: "Total Drives",
            value: stats?.totalDrives ?? drives.length,
            sub: "Active season",
            icon: Briefcase,
            active: statusFilter === "all",
            onClick: () => setStatusFilter("all"),
          },
          {
            label: "Scheduled",
            value: stats?.scheduledCount ?? drives.filter((d) => d.status === "scheduled").length,
            sub: "Upcoming drives",
            icon: Clock,
            active: statusFilter === "scheduled",
            onClick: () => setStatusFilter("scheduled"),
          },
          {
            label: "Ongoing Now",
            value: stats?.ongoingCount ?? drives.filter((d) => d.status === "ongoing").length,
            sub: "Live rounds",
            icon: Sparkles,
            active: statusFilter === "ongoing",
            onClick: () => setStatusFilter("ongoing"),
          },
          {
            label: "Total Placed",
            value: stats?.placedCount ?? stats?.totalOffers ?? 0,
            sub: "Offers issued",
            icon: CheckCircle2,
            active: false,
            onClick: () => setStatusFilter("completed"),
          },
          {
            label: "Applications",
            value: stats?.totalApplications ?? 0,
            sub: "Submissions",
            icon: Users,
            active: false,
            onClick: () => setStatusFilter("all"),
          },
        ].map((kpi) => {
          const Icon = kpi.icon
          return (
            <button
              key={kpi.label}
              type="button"
              onClick={kpi.onClick}
              className={cn(
                "group flex items-center justify-between gap-2.5 rounded-md border bg-card px-3.5 py-2.5 text-left shadow-xs transition-all hover:border-brown-800/30 hover:bg-muted/20 cursor-pointer",
                kpi.active ? "border-brown-800/50 ring-1 ring-brown-800/40 bg-brown-800/5" : "border-border/60"
              )}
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
              <span className="font-display text-xl font-bold tracking-tight text-foreground tabular-nums shrink-0">
                {kpi.value}
              </span>
            </button>
          )
        })}
      </div>

      <DataTableToolbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search company, role, or location..."
        filterTitle="Drive Filters"
        filterDescription="Filter placement drives by status and package tier."
        inlineFacets={[
          {
            id: "cycle",
            title: "Cycle",
            options: [
              { label: "All Cycles", value: "all" },
              ...cycleOptions.map((c) => ({ label: c, value: c })),
            ],
            value: cycleFilter,
            onChange: setCycleFilter,
          },
        ]}
        facets={[
          {
            id: "status",
            title: "Drive Status",
            options: [
              { label: "All Status", value: "all" },
              { label: "Scheduled", value: "scheduled" },
              { label: "Ongoing", value: "ongoing" },
              { label: "Completed", value: "completed" },
              { label: "Cancelled", value: "cancelled" },
            ],
            value: statusFilter,
            onChange: setStatusFilter,
          },
          {
            id: "tier",
            title: "Package Tier",
            options: [
              { label: "All Packages", value: "all" },
              { label: "Super Dream (≥ 15 LPA)", value: "super_dream" },
              { label: "Dream (8 - 15 LPA)", value: "dream" },
              { label: "Core (5 - 8 LPA)", value: "core" },
              { label: "Mass (< 5 LPA)", value: "mass" },
            ],
            value: tierFilter,
            onChange: setTierFilter,
          },
        ]}
        onClear={() => {
          setStatusFilter("all")
          setTierFilter("all")
          setCycleFilter("all")
          setSearchQuery("")
        }}
        rightActions={
          <div className="flex h-8 items-center rounded-md border border-border/80 bg-muted/30 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={cn(
                "flex h-6.5 w-6.5 items-center justify-center rounded-sm transition-colors cursor-pointer",
                viewMode === "grid" ? "bg-background text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
              )}
              title="Card Grid View"
              aria-label="Card Grid View"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={cn(
                "flex h-6.5 w-6.5 items-center justify-center rounded-sm transition-colors cursor-pointer",
                viewMode === "table" ? "bg-background text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
              )}
              title="Dense Table View"
              aria-label="Dense Table View"
            >
              <TableIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        }
      />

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
            <Button variant="outline" size="sm" onClick={() => fetchData()} className="mt-4 gap-1.5 text-xs font-semibold">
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
                          <CardTitle className="text-base font-bold font-display line-clamp-1">
                            {drive.company?.name}
                          </CardTitle>
                          <CardDescription className="text-xs font-semibold text-foreground/80 line-clamp-1">
                            {drive.role}
                          </CardDescription>
                        </div>
                      </div>

                      <Badge
                        variant="outline"
                        className={cn(
                          "text-[10px] font-bold uppercase tracking-wider shrink-0",
                          isOngoing
                            ? "border-success/30 bg-success/10 text-success font-bold animate-pulse"
                            : drive.status === "paused"
                            ? "border-warning/30 bg-warning/10 text-warning"
                            : drive.status === "closed"
                            ? "border-destructive/30 bg-destructive/10 text-destructive"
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
                  <Link
                    href={`/admin/placements/${drive.id}`}
                    className="flex-1"
                    onMouseEnter={() => router.prefetch(`/admin/placements/${drive.id}`)}
                    onFocus={() => router.prefetch(`/admin/placements/${drive.id}`)}
                    onClick={() => handleOpenPipeline(drive.id)}
                  >
                    <Button
                      size="sm"
                      disabled={activeOpeningDriveId === drive.id || updatingStatusId === drive.id}
                      className="w-full h-10 sm:h-9 text-xs font-semibold bg-brown-800 hover:bg-brown-900 text-cream cursor-pointer gap-1.5"
                    >
                      {activeOpeningDriveId === drive.id ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Opening Pipeline...
                        </>
                      ) : updatingStatusId === drive.id ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Updating...
                        </>
                      ) : (
                        <>
                          <Layers className="h-3.5 w-3.5" /> Manage Pipeline ({applicantCount})
                        </>
                      )}
                    </Button>
                  </Link>

                  {(canUpdateDrive || canDeleteDrive) && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button size="sm" variant="ghost" className="h-10 w-10 sm:h-9 sm:w-9 p-0 cursor-pointer">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {canUpdateDrive && (
                          <>
                            <DropdownMenuLabel>Drive Status</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => handleStatusUpdate(drive.id, "scheduled")}>
                              {drive.status === "paused" || drive.status === "closed" ? "Reopen (Scheduled)" : "Mark as Scheduled"}
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleStatusUpdate(drive.id, "ongoing")}>
                              Mark as Ongoing
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleStatusUpdate(drive.id, "paused")}>
                              Pause Applications
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleStatusUpdate(drive.id, "closed")}>
                              Close Drive
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleStatusUpdate(drive.id, "completed")}>
                              Mark as Completed
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => handleSendReminder(drive.id, false)}>
                              <BellRing className="h-3.5 w-3.5 mr-1.5" /> Send Deadline Reminder
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleSendReminder(drive.id, true)}>
                              <Mail className="h-3.5 w-3.5 mr-1.5" /> Send Reminder + Email
                            </DropdownMenuItem>
                          </>
                        )}
                        {canDeleteDrive && (
                          <>
                            {canUpdateDrive && <DropdownMenuSeparator />}
                            <DropdownMenuItem
                              onClick={() => handleDeleteDrive(drive.id)}
                              className="text-destructive focus:text-destructive focus:bg-destructive/10 font-semibold cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5 mr-1.5" /> Delete Drive
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </div>
              </Card>
            )
          })}
        </div>
      ) : (
        /* ════════════════════════════════════════════════════════════════════════ */
        /* 📋 DENSE DATA TABLE VIEW                                                 */
        /* ════════════════════════════════════════════════════════════════════════ */
        <Card className="border-border/70 overflow-hidden py-0 gap-0">
          <Table>
            <TableHeader className="bg-muted/40 border-b border-border/70">
              <TableRow>
                <TableHead className="min-w-[200px]">Hiring Company &amp; Role</TableHead>
                <TableHead>Package (CTC)</TableHead>
                <TableHead>Drive Date</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Status</TableHead>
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
                        <span className="font-bold text-sm text-foreground">{drive.company?.name}</span>
                        <span className="text-xs text-muted-foreground">{drive.role}</span>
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
                          ? "border-success/30 bg-success/10 text-success"
                          : drive.status === "paused"
                          ? "border-warning/30 bg-warning/10 text-warning"
                          : drive.status === "closed"
                          ? "border-destructive/30 bg-destructive/10 text-destructive"
                          : drive.status === "completed"
                          ? "border-muted text-muted-foreground"
                          : "border-amber-500/30 bg-amber-500/10 text-amber-700"
                      )}
                    >
                      {drive.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right pr-6">
                    <div className="flex items-center justify-end gap-1.5">
                      <Link
                        href={`/admin/placements/${drive.id}`}
                        onMouseEnter={() => router.prefetch(`/admin/placements/${drive.id}`)}
                        onFocus={() => router.prefetch(`/admin/placements/${drive.id}`)}
                        onClick={() => handleOpenPipeline(drive.id)}
                      >
                        <Button
                          size="sm"
                          disabled={activeOpeningDriveId === drive.id || updatingStatusId === drive.id}
                          className="h-8 text-xs font-semibold bg-brown-800 hover:bg-brown-900 text-cream cursor-pointer gap-1.5"
                        >
                          {activeOpeningDriveId === drive.id ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Opening...
                            </>
                          ) : updatingStatusId === drive.id ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Updating...
                            </>
                          ) : (
                            "Manage Pipeline"
                          )}
                        </Button>
                      </Link>
                      {(canUpdateDrive || canDeleteDrive) && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 w-8 p-0 border-border/70 cursor-pointer"
                              title="Drive Actions"
                            >
                              <MoreVertical className="h-3.5 w-3.5" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {canUpdateDrive && (
                              <>
                                <DropdownMenuLabel>Drive Actions</DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={() => handleStatusUpdate(drive.id, "scheduled")}>
                                  {drive.status === "paused" || drive.status === "closed" ? "Reopen (Scheduled)" : "Mark as Scheduled"}
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleStatusUpdate(drive.id, "ongoing")}>
                                  Mark as Ongoing
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleStatusUpdate(drive.id, "paused")}>
                                  Pause Applications
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleStatusUpdate(drive.id, "closed")}>
                                  Close Drive
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleStatusUpdate(drive.id, "completed")}>
                                  Mark as Completed
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={() => handleSendReminder(drive.id, false)}>
                                  <BellRing className="h-3.5 w-3.5 mr-1.5" /> Send Deadline Reminder
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleSendReminder(drive.id, true)}>
                                  <Mail className="h-3.5 w-3.5 mr-1.5" /> Send Reminder + Email
                                </DropdownMenuItem>
                              </>
                            )}
                            {canDeleteDrive && (
                              <>
                                {canUpdateDrive && <DropdownMenuSeparator />}
                                <DropdownMenuItem
                                  onClick={() => handleDeleteDrive(drive.id)}
                                  className="text-destructive focus:text-destructive focus:bg-destructive/10 font-semibold cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5 mr-1.5" /> Delete Drive
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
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
          onDriveUpdated={() => fetchData(true)}
        />
      )}

      <CoordinatorsDialog
        open={coordinatorsOpen}
        onOpenChange={setCoordinatorsOpen}
        drives={drives}
      />

      {/* Recruiter Slot Requests & Post-Drive Feedback */}
      <div className="pt-2">
        <RecruiterSlotsFeedbackPanel
          mode="admin"
          onCreateDriveFromSlot={(slot) => {
            const matchedCompany = companies.find(
              (c) => (c.name || "").toLowerCase() === (slot.companyName || "").toLowerCase()
            )
            setFormData((prev) => ({
              ...prev,
              companyId: matchedCompany?.id || prev.companyId,
              role: slot.roleTitle || prev.role,
              date: slot.proposedDate ? new Date(slot.proposedDate).toISOString().slice(0, 10) : prev.date,
              location: slot.mode === "VIRTUAL" ? "Virtual / Online" : "GLBITM Campus",
            }))
            setCreateStep(1)
            setIsDialogOpen(true)
          }}
        />
      </div>

      {/* Delete Single Drive Confirmation */}
      <AlertDialog open={!!deleteDriveTargetId} onOpenChange={(open) => { if (!open && !isDeletingDrive) setDeleteDriveTargetId(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Delete Placement Drive?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the placement drive and all candidate applications associated with it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeletingDrive} onClick={() => setDeleteDriveTargetId(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault()
                void confirmDeleteDrive()
              }}
              disabled={isDeletingDrive}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 cursor-pointer"
            >
              {isDeletingDrive ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" /> Deleting...
                </span>
              ) : (
                "Delete Drive"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Clean All Drives Confirmation */}
      <AlertDialog open={cleanAllConfirmOpen} onOpenChange={(open) => { if (!open && !isCleaningAll) setCleanAllConfirmOpen(false) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Delete All Placement Drives?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Caution: This will permanently delete ALL placement drives and candidate applications across the portal. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isCleaningAll} onClick={() => setCleanAllConfirmOpen(false)}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault()
                void confirmCleanAllDrives()
              }}
              disabled={isCleaningAll}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 cursor-pointer"
            >
              {isCleaningAll ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" /> Cleaning...
                </span>
              ) : (
                "Delete All Drives"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
