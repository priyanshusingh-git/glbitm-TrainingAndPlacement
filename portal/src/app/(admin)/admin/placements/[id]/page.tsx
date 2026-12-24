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
import { useRealtime } from "@/contexts/ably-context"
import { exportToCSV } from "@/lib/export-utils"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import { ALL_BRANCH_CODES } from "@/data/programs"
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
import { buildDriveStages } from "@/lib/drive-stages"
import { parseOfferDetails } from "@/lib/eligibility"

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
  const [selectedIds, setSelectedIds] = useState<string[]>([])

  // Excel Shortlist Import State
  const [excelColumns, setExcelColumns] = useState<string[]>([])
  const [excelRows, setExcelRows] = useState<Array<Record<string, any>>>([])
  const [selectedExcelColumn, setSelectedExcelColumn] = useState("")
  const [parsingExcel, setParsingExcel] = useState(false)

  // Modal Dialog states
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [submittingEdit, setSubmittingEdit] = useState(false)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [isDeletingDrive, setIsDeletingDrive] = useState(false)
  const [isBulkMoveOpen, setIsBulkMoveOpen] = useState(false)
  const [isImportShortlistOpen, setIsImportShortlistOpen] = useState(false)
  const [bulkTargetStage, setBulkTargetStage] = useState("shortlisted")
  const [bulkVenue, setBulkVenue] = useState("")
  const [bulkSlot, setBulkSlot] = useState("")
  const [bulkRemarks, setBulkRemarks] = useState("")
  const [importText, setImportText] = useState("")
  const [importTargetStage, setImportTargetStage] = useState("shortlisted")
  const [submittingBulk, setSubmittingBulk] = useState(false)

  // Panel & Lab Allocation State
  const [isPanelModalOpen, setIsPanelModalOpen] = useState(false)
  const [panelMode, setPanelMode] = useState<"panels" | "labs">("panels")
  const [panelStageId, setPanelStageId] = useState("applied")
  const [panelCount, setPanelCount] = useState("10")
  const [panelPrefix, setPanelPrefix] = useState("Panel")
  const [panelVenues, setPanelVenues] = useState("")
  const [panelLabsInput, setPanelLabsInput] = useState("Lab 1: 40, Lab 2: 40, Lab 3: 40")
  const [panelSlotTime, setPanelSlotTime] = useState("")
  const [panelNotifyStudents, setPanelNotifyStudents] = useState(true)
  const [submittingPanels, setSubmittingPanels] = useState(false)
  const [allocationsByStage, setAllocationsByStage] = useState<Record<string, any>>({})
  const [campusVenues, setCampusVenues] = useState<any[]>([])
  const [offerUrlInput, setOfferUrlInput] = useState("")
  const [offerTypeInput, setOfferTypeInput] = useState("FTE")
  const [offerCtcInput, setOfferCtcInput] = useState("")
  const [offerJoiningInput, setOfferJoiningInput] = useState("")
  const [savingOffer, setSavingOffer] = useState(false)

  // Student Profile Inspection Sheet
  const [inspectedCandidate, setInspectedCandidate] = useState<any | null>(null)

  const driveStages = useMemo(() => buildDriveStages(drive), [drive])

  const { toast } = useToast()
  const { client: ablyClient } = useRealtime()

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

  useEffect(() => {
    if (!ablyClient || !driveId) return
    const updatesChannel = ablyClient.channels.get("admin_updates")
    const placementsChannel = ablyClient.channels.get("placements_updates")
    const onLiveUpdate = () => {
      void fetchDriveAndApplications(true)
    }
    updatesChannel.subscribe(onLiveUpdate)
    placementsChannel.subscribe(onLiveUpdate)
    return () => {
      updatesChannel.unsubscribe(onLiveUpdate)
      placementsChannel.unsubscribe(onLiveUpdate)
    }
  }, [ablyClient, driveId])

  const fetchDriveAndApplications = async (silent = false) => {
    try {
      if (!silent) setLoading(true)
      const [driveData, appsData, panelsData, venuesData] = await Promise.all([
        api.get(`/placements/${driveId}`, { fresh: silent }),
        api.get(`/placements/applications?driveId=${driveId}`, { fresh: silent }),
        api.get(`/placements/${driveId}/panels`, { fresh: silent }).catch(() => ({ allocationsByStage: {} })),
        api.get(`/admin/venues`, { fresh: silent }).catch(() => []),
      ])
      setDrive(driveData)
      setApplications(Array.isArray(appsData) ? appsData : [])
      setAllocationsByStage(panelsData?.allocationsByStage || {})
      setCampusVenues(Array.isArray(venuesData) ? venuesData.filter((v: any) => v.isActive) : [])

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

  const handleShortlistExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setParsingExcel(true)
    e.target.value = ""
    try {
      const XLSX = await import("xlsx")
      const buffer = await file.arrayBuffer()
      const wb = XLSX.read(buffer, { type: "array" })
      const ws = wb.Sheets[wb.SheetNames[0]]
      const rows = XLSX.utils.sheet_to_json<Record<string, any>>(ws, { defval: "" })
      if (!rows.length) {
        toast({ title: "Empty file", description: "No rows found in the uploaded sheet.", variant: "destructive" })
        return
      }
      const cols = Object.keys(rows[0]).filter(Boolean)
      setExcelRows(rows)
      setExcelColumns(cols)

      const preferred =
        cols.find((c) => /roll/i.test(c)) ||
        cols.find((c) => /email/i.test(c)) ||
        cols.find((c) => /admission|id/i.test(c)) ||
        cols[0] ||
        ""
      setSelectedExcelColumn(preferred)
      if (preferred) {
        const extracted = rows.map((r) => String(r[preferred] ?? "").trim()).filter(Boolean)
        setImportText(extracted.join("\n"))
        toast({
          title: "Sheet Loaded",
          description: `Extracted ${extracted.length} value(s) from "${preferred}".`,
        })
      }
    } catch {
      toast({ title: "Upload Failed", description: "Could not parse Excel/CSV file.", variant: "destructive" })
    } finally {
      setParsingExcel(false)
    }
  }

  const handleSelectExcelColumn = (col: string) => {
    setSelectedExcelColumn(col)
    const extracted = excelRows.map((r) => String(r[col] ?? "").trim()).filter(Boolean)
    setImportText(extracted.join("\n"))
  }

  const panelLookupByAppId = useMemo(() => {
    const map = new Map<string, any>()
    Object.values(allocationsByStage).forEach((alloc: any) => {
      ;(alloc?.assignments || []).forEach((a: any) => {
        map.set(a.applicationId, a)
      })
    })
    return map
  }, [allocationsByStage])

  const handleAutoAssignPanels = async () => {
    try {
      setSubmittingPanels(true)
      const stageObj = driveStages.find((s) => s.id === panelStageId)
      const res = await api.post(`/placements/${driveId}/panels`, {
        mode: panelMode,
        stageId: panelStageId,
        stageLabel: stageObj?.label || panelStageId,
        panelCount: Number(panelCount) || 10,
        panelPrefix,
        venues: panelVenues,
        labs: panelLabsInput,
        slotTime: panelSlotTime,
        notifyStudents: panelNotifyStudents,
      })
      toast({
        title: panelMode === "labs" ? "Labs Assigned" : "Panels Assigned",
        description: res.message,
      })
      if (res.allocation) {
        setAllocationsByStage((prev) => ({
          ...prev,
          [panelStageId]: res.allocation,
        }))
      }
    } catch (error: any) {
      toast({
        title: "Allocation Failed",
        description: error?.message || "Could not assign panels/labs.",
        variant: "destructive",
      })
    } finally {
      setSubmittingPanels(false)
    }
  }

  const handleExportPanelCSV = (alloc: any) => {
    if (!alloc?.assignments?.length) return
    exportToCSV(
      alloc.assignments.map((a: any, idx: number) => ({
        "S.No": idx + 1,
        "Panel / Lab": a.panelName,
        "Seat #": a.seatNumber ?? "",
        Venue: a.venue || "",
        "Slot Time": a.slotTime || "",
        Name: a.name,
        "Roll No": a.rollNo || "",
        Branch: a.branch || "",
      })),
      `${drive?.company?.name}_${alloc.stageLabel || "Round"}_Allocations`,
      [
        { key: "S.No", label: "S.No" },
        { key: "Panel / Lab", label: "Panel / Lab" },
        { key: "Seat #", label: "Seat #" },
        { key: "Venue", label: "Venue" },
        { key: "Slot Time", label: "Slot Time" },
        { key: "Name", label: "Name" },
        { key: "Roll No", label: "Roll No" },
        { key: "Branch", label: "Branch" },
      ]
    )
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
      let existingCriteria: any = {}
      if (drive?.eligibilityCriteria) {
        try {
          if (drive.eligibilityCriteria.startsWith("{")) {
            existingCriteria = JSON.parse(drive.eligibilityCriteria)
          }
        } catch {}
      }

      const eligibilityCriteria = JSON.stringify({
        ...existingCriteria,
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

  const handleDeleteDrive = () => {
    setDeleteConfirmOpen(true)
  }

  const confirmDeleteDrive = async () => {
    setIsDeletingDrive(true)
    try {
      await api.delete(`/placements/${driveId}`)
      toast({ title: "Drive Deleted", description: "Placement drive removed." })
      setDeleteConfirmOpen(false)
      router.push("/admin/placements")
    } catch (error: any) {
      toast({ title: "Delete Failed", description: error.message || "Failed to delete drive", variant: "destructive" })
    } finally {
      setIsDeletingDrive(false)
    }
  }

  // Filtered Candidate List (supports "eligible" filter showing all eligible students)
  const filteredApplications = useMemo(() => {
    const q = searchQuery.toLowerCase()
    if (stageFilter === "eligible") {
      const appByStudentId = new Map<string, any>()
      applications.forEach((a) => {
        if (a.student?.id) appByStudentId.set(a.student.id, a)
      })
      const eligibleList: any[] = drive?.eligibleStudents || []
      return eligibleList
        .map((s) => {
          const existingApp = appByStudentId.get(s.id)
          if (existingApp) return existingApp
          return {
            id: `eligible-${s.id}`,
            status: "not_applied",
            appliedAt: null,
            isEligibleOnly: true,
            student: {
              id: s.id,
              name: s.name,
              rollNo: s.rollNo,
              admissionId: s.admissionId,
              branch: s.branch,
              currentSemester: s.currentSemester,
              user: { name: s.name, email: s.email },
            },
          }
        })
        .filter((app) => {
          const student = app.student || {}
          const user = student.user || {}
          const matchesSearch =
            !q ||
            user.name?.toLowerCase().includes(q) ||
            user.email?.toLowerCase().includes(q) ||
            student.rollNo?.toLowerCase().includes(q) ||
            student.admissionId?.toLowerCase().includes(q)
          const matchesBranch = branchFilter === "all" || student.branch === branchFilter
          return matchesSearch && matchesBranch
        })
    }

    return applications.filter((app) => {
      const student = app.student || {}
      const user = student.user || {}

      const matchesSearch =
        user.name?.toLowerCase().includes(q) ||
        user.email?.toLowerCase().includes(q) ||
        student.rollNo?.toLowerCase().includes(q) ||
        student.admissionId?.toLowerCase().includes(q)

      const matchesStage = (() => {
        if (stageFilter === "all" || stageFilter === "applied") return true
        const appStatus = app.status === "offered" ? "placed" : app.status
        if (stageFilter === "placed") return appStatus === "placed"
        if (stageFilter === "rejected") return appStatus === "rejected"
        const filterIdx = driveStages.findIndex((s) => s.id === stageFilter)
        const placedIdx = driveStages.findIndex((s) => s.id === "placed")
        const appIdx = driveStages.findIndex((s) => s.id === appStatus)
        if (filterIdx !== -1 && placedIdx !== -1) {
          return appIdx >= filterIdx && appIdx <= placedIdx
        }
        return app.status === stageFilter
      })()
      const matchesBranch = branchFilter === "all" || student.branch === branchFilter

      return matchesSearch && matchesStage && matchesBranch
    })
  }, [applications, drive?.eligibleStudents, driveStages, searchQuery, stageFilter, branchFilter])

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
      "External Application ID": app.externalSubmission?.externalApplicationId || "",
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
        { key: "External Application ID", label: "External Application ID" },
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
            <Download className="h-3.5 w-3.5" /> Export Candidates (.xlsx)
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
            className="h-9 text-xs font-semibold text-destructive hover:bg-destructive/10 hover:text-destructive cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5 mr-1" /> Delete
          </Button>
        </div>
      </div>

      {/* ── DRIVE HERO BANNER CARD ── */}
      <Card className="border-border/70 shadow-sm bg-card overflow-hidden py-0 gap-0">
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
                        ? "border-success/30 bg-success/10 text-success animate-pulse"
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
              {(() => {
                const offer = parseOfferDetails(drive.eligibilityCriteria, drive.ctc)
                return (
                  <>
                    {offer.offerType !== "FTE" && (
                      <Badge variant="outline" className="border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400 text-xs font-bold uppercase tracking-wider">
                        {offer.offerType === "INTERNSHIP_PPO" ? "Internship + PPO" : "Internship"}
                        {offer.internshipDuration ? ` · ${offer.internshipDuration}` : ""}
                      </Badge>
                    )}
                    {offer.stipend && (
                      <div className="px-3 py-1.5 rounded-md bg-muted/40 border border-border/60 text-xs font-semibold text-foreground flex items-center gap-1.5">
                        <span>Stipend: <span className="font-mono font-bold">{offer.stipend}</span></span>
                      </div>
                    )}
                  </>
                )
              })()}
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
        <div
          className="grid grid-cols-2 sm:grid-cols-4 border-b border-border/40 divide-x divide-y sm:divide-y-0 divide-border/40 bg-muted/20 text-center"
          style={{
            gridTemplateColumns: `repeat(${Math.max(2, driveStages.length + 1)}, minmax(0, 1fr))`,
          }}
        >
          <button
            type="button"
            onClick={() => {
              setSelectedIds([])
              setStageFilter(stageFilter === "eligible" ? "all" : "eligible")
            }}
            className={cn(
              "p-3 transition-colors cursor-pointer text-center hover:bg-muted/40",
              stageFilter === "eligible" && "bg-brown-800/10 font-bold"
            )}
          >
            <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground line-clamp-1">
              Eligible
            </div>
            <div className="text-xl font-bold font-mono text-foreground mt-0.5">
              {drive.eligibleCount ?? 0}
            </div>
          </button>
          {driveStages.map((st, stageIdx) => {
            const placedIdx = driveStages.findIndex((s) => s.id === "placed")
            const count = applications.filter((a) => {
              const appStatus = a.status === "offered" ? "placed" : a.status
              if (st.id === "applied") return true
              if (st.id === "placed") return appStatus === "placed"
              if (st.id === "rejected") return appStatus === "rejected"
              const appIdx = driveStages.findIndex((s) => s.id === appStatus)
              return appIdx >= stageIdx && appIdx <= placedIdx
            }).length
            return (
              <div
                key={st.id}
                onClick={() => {
                  setSelectedIds([])
                  setStageFilter(st.id === stageFilter ? "all" : st.id)
                }}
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
                  <SelectItem value="eligible">Eligible (All)</SelectItem>
                  {driveStages.map((st) => (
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
                  {ALL_BRANCH_CODES.map((b) => (
                    <SelectItem key={b} value={b}>{b}</SelectItem>
                  ))}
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

              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsPanelModalOpen(true)}
                className="h-9 text-xs font-semibold gap-1.5 border-brown-800/30 text-brown-800 dark:text-amber-400 cursor-pointer"
              >
                <Layers className="h-3.5 w-3.5" /> Assign Panels / Labs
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
          <Card className="border-border/70 overflow-hidden shadow-xs py-0 gap-0">
            <Table className="min-w-[820px]">
              <TableHeader className="bg-muted/40 border-b border-border/70">
                <TableRow className="whitespace-nowrap">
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
                  <TableHead>Current Pipeline Stage</TableHead>
                  <TableHead>Applied On</TableHead>
                  <TableHead className="text-right pr-6">Stage Transition</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredApplications.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-40 text-center text-muted-foreground text-xs">
                      No candidate applications match your filters.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredApplications.map((app) => {
                    const student = app.student || {}
                    const user = student.user || {}
                    const isSelected = selectedIds.includes(app.id)
                    const stageObj = driveStages.find((s) => s.id === app.status) || driveStages[0]

                    return (
                      <TableRow
                        key={app.id}
                        className={cn(
                          "hover:bg-muted/30 transition-colors whitespace-nowrap",
                          isSelected && "bg-brown-800/5"
                        )}
                      >
                        <TableCell>
                          <Checkbox
                            disabled={Boolean(app.isEligibleOnly)}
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
                              {app.externalSubmission?.externalApplicationId && (
                                <span className="text-[11px] font-mono text-brown-800 dark:text-amber-400 mt-0.5">
                                  {app.externalSubmission.idLabel || "External ID"}: {app.externalSubmission.externalApplicationId}
                                  {app.externalSubmission.proofUrl ? (
                                    <a
                                      href={app.externalSubmission.proofUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="ml-2 underline"
                                    >
                                      Proof
                                    </a>
                                  ) : null}
                                </span>
                              )}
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

                        {/* Pipeline Stage Badge */}
                        <TableCell>
                          <div className="flex items-center gap-1.5">
                            {app.status === "not_applied" ? (
                              <Badge variant="outline" className="text-[10px] font-bold uppercase border-amber-500/30 bg-amber-500/10 text-amber-700">
                                Not Applied
                              </Badge>
                            ) : (
                              <Badge variant="outline" className={cn("text-[10px] font-bold uppercase", stageObj.color)}>
                                {stageObj.label}
                              </Badge>
                            )}
                            {panelLookupByAppId.get(app.id) && (
                              <Badge variant="secondary" className="text-[10px] font-mono">
                                {panelLookupByAppId.get(app.id).panelName}
                                {panelLookupByAppId.get(app.id).seatNumber
                                  ? ` #${panelLookupByAppId.get(app.id).seatNumber}`
                                  : ""}
                              </Badge>
                            )}
                          </div>
                        </TableCell>

                        {/* Applied On */}
                        <TableCell className="text-xs text-muted-foreground font-mono">
                          {app.appliedAt ? format(new Date(app.appliedAt), "dd MMM yyyy") : "—"}
                        </TableCell>

                        {/* Transition Action Dropdown */}
                        <TableCell className="text-right pr-6">
                          {app.isEligibleOnly ? (
                            <span className="text-xs text-muted-foreground">Eligible (Awaiting Apply)</span>
                          ) : (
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
                                  {driveStages.map((st) => (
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
                          )}
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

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

      {/* ── AUTO-ASSIGN PANELS & TEST LABS DIALOG ── */}
      <Dialog open={isPanelModalOpen} onOpenChange={setIsPanelModalOpen}>
        <DialogContent className="sm:max-w-[660px] max-h-[90vh] flex flex-col p-0 gap-0 border-border/80 shadow-xl overflow-hidden">
          <PrestigeDialogHeader
            icon={<Layers className="h-5 w-5" />}
            title="Auto-Assign Panels & Test Labs"
            description="Automatically distribute candidates across GD, Tech, or HR interview panels, or assign capacity-based test labs."
          />

          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            {/* Mode Tiles */}
            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                Allocation Mode
              </Label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: "panels" as const, label: "Interview / GD Panels (Equal Split)" },
                  { id: "labs" as const, label: "Test Labs (Capacity & Seat #)" },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPanelMode(m.id)}
                    className={cn(
                      "rounded-sm border px-3 py-2.5 text-xs font-semibold transition-all cursor-pointer",
                      panelMode === m.id
                        ? "border-brown-800 bg-brown-800/10 text-brown-900 ring-1 ring-brown-800 dark:text-amber-400 dark:ring-amber-500"
                        : "border-border/70 bg-card text-muted-foreground hover:bg-muted/40"
                    )}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Target Round */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                  Target Round / Stage
                </Label>
                <Select value={panelStageId} onValueChange={setPanelStageId}>
                  <SelectTrigger className="h-10 rounded-sm bg-card border-border/80 text-xs">
                    <SelectValue placeholder="Select stage" />
                  </SelectTrigger>
                  <SelectContent>
                    {driveStages
                      .filter((s) => s.id !== "rejected" && s.id !== "placed")
                      .map((st) => (
                        <SelectItem key={st.id} value={st.id}>
                          {st.label}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                  Slot / Start Time <span className="text-[11px] font-normal text-muted-foreground">Optional</span>
                </Label>
                <Input
                  value={panelSlotTime}
                  onChange={(e) => setPanelSlotTime(e.target.value)}
                  placeholder="e.g. 10:30 AM"
                  className="h-10 rounded-sm bg-card border-border/80 text-xs"
                />
              </div>
            </div>

            {panelMode === "panels" ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                      Number of Panels
                    </Label>
                    <Input
                      type="number"
                      min={1}
                      max={50}
                      value={panelCount}
                      onChange={(e) => setPanelCount(e.target.value)}
                      className="h-10 rounded-sm bg-card border-border/80 font-mono text-xs"
                    />
                    <div className="flex flex-wrap gap-1 pt-1">
                      {["4", "6", "8", "10", "12"].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setPanelCount(n)}
                          className={cn(
                            "rounded-sm border px-2 py-0.5 text-[10px] font-mono font-semibold cursor-pointer",
                            panelCount === n
                              ? "border-brown-800 bg-brown-800 text-cream"
                              : "border-border/70 bg-muted/30 text-muted-foreground hover:text-foreground"
                          )}
                        >
                          {n} Panels
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                      Panel Prefix
                    </Label>
                    <Input
                      value={panelPrefix}
                      onChange={(e) => setPanelPrefix(e.target.value)}
                      placeholder="e.g. GD Panel, Tech Panel, HR Panel"
                      className="h-10 rounded-sm bg-card border-border/80 text-xs"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                    Rooms / Meeting Links <span className="text-[11px] font-normal text-muted-foreground">Optional (comma-separated)</span>
                  </Label>
                  <Input
                    value={panelVenues}
                    onChange={(e) => setPanelVenues(e.target.value)}
                    placeholder="e.g. Room 101, Room 102, Room 103..."
                    className="h-10 rounded-sm bg-card border-border/80 text-xs"
                  />
                  {campusVenues.filter((v) => v.type !== "LAB").length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          const rooms = campusVenues.filter((v) => v.type === "INTERVIEW_ROOM" || v.type === "GD_ROOM")
                          const list = rooms.length > 0 ? rooms : campusVenues.filter((v) => v.type !== "LAB")
                          setPanelVenues(list.map((v) => v.building ? `${v.name} (${v.building})` : v.name).join(", "))
                          setPanelCount(String(list.length))
                        }}
                        className="rounded-sm border border-brown-800/30 bg-brown-800/5 px-2 py-0.5 text-[10px] font-semibold text-brown-800 dark:text-amber-400 hover:bg-brown-800/10 cursor-pointer"
                      >
                        + Use All Saved Rooms ({campusVenues.filter((v) => v.type !== "LAB").length})
                      </button>
                      {campusVenues.filter((v) => v.type !== "LAB").slice(0, 6).map((v) => (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => {
                            const label = v.building ? `${v.name} (${v.building})` : v.name
                            setPanelVenues((prev) => (prev ? `${prev}, ${label}` : label))
                          }}
                          className="rounded-sm border border-border/70 bg-muted/30 px-2 py-0.5 text-[10px] text-muted-foreground hover:text-foreground cursor-pointer"
                        >
                          + {v.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                  Labs &amp; Seat Capacities (e.g. Lab 1: 40, Lab 2: 35)
                </Label>
                <Input
                  value={panelLabsInput}
                  onChange={(e) => setPanelLabsInput(e.target.value)}
                  placeholder="Lab 1: 40, Lab 2: 40, Lab 3: 30"
                  className="h-10 rounded-sm bg-card border-border/80 font-mono text-xs"
                />
                {campusVenues.filter((v) => v.type === "LAB").length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        const labs = campusVenues.filter((v) => v.type === "LAB")
                        setPanelLabsInput(labs.map((v) => `${v.name}: ${v.capacity}`).join(", "))
                      }}
                      className="rounded-sm border border-brown-800/30 bg-brown-800/5 px-2 py-0.5 text-[10px] font-semibold text-brown-800 dark:text-amber-400 hover:bg-brown-800/10 cursor-pointer"
                    >
                      + Use All Saved Labs ({campusVenues.filter((v) => v.type === "LAB").length})
                    </button>
                    {campusVenues.filter((v) => v.type === "LAB").slice(0, 6).map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => {
                          const entry = `${v.name}: ${v.capacity}`
                          setPanelLabsInput((prev) => (prev ? `${prev}, ${entry}` : entry))
                        }}
                        className="rounded-sm border border-border/70 bg-muted/30 px-2 py-0.5 text-[10px] text-muted-foreground hover:text-foreground cursor-pointer"
                      >
                        + {v.name} ({v.capacity})
                      </button>
                    ))}
                  </div>
                )}
                <p className="text-[11px] text-muted-foreground">
                  Students will be assigned sequentially to each lab up to its seat capacity with seat numbers.
                </p>
              </div>
            )}

            <label className="flex items-start gap-2.5 rounded-sm border border-border/70 bg-muted/20 p-3 text-xs cursor-pointer">
              <Checkbox
                checked={panelNotifyStudents}
                onCheckedChange={(c) => setPanelNotifyStudents(c === true)}
                className="mt-0.5"
              />
              <div>
                <span className="font-bold uppercase tracking-wider text-foreground">
                  Notify Students of Their Assigned {panelMode === "labs" ? "Lab & Seat" : "Panel"}
                </span>
                <p className="text-muted-foreground mt-0.5">
                  Sends an instant in-app notification to each student with their exact {panelMode === "labs" ? "lab and seat number" : "panel and room"}.
                </p>
              </div>
            </label>

            {allocationsByStage[panelStageId]?.assignments?.length > 0 && (
              <div className="rounded-sm border border-border/70 bg-muted/15 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                    Current Allocation ({allocationsByStage[panelStageId].totalAssigned} Students)
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleExportPanelCSV(allocationsByStage[panelStageId])}
                    className="h-7 text-[11px] font-semibold gap-1 cursor-pointer"
                  >
                    <Download className="h-3 w-3" /> Export XLSX
                  </Button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-40 overflow-y-auto">
                  {Array.from(
                    (allocationsByStage[panelStageId].assignments as any[]).reduce(
                      (acc: Map<string, number>, item: any) => {
                        acc.set(item.panelName, (acc.get(item.panelName) || 0) + 1)
                        return acc
                      },
                      new Map<string, number>()
                    )
                  ).map(([name, count]) => (
                    <div
                      key={name}
                      className="flex items-center justify-between rounded-sm border border-border/60 bg-card px-2.5 py-1.5 text-xs"
                    >
                      <span className="font-semibold truncate">{name}</span>
                      <Badge variant="secondary" className="font-mono text-[10px]">
                        {count}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="p-6 pt-4 border-t border-border/50 flex items-center justify-end gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsPanelModalOpen(false)}
              disabled={submittingPanels}
              className="cursor-pointer"
            >
              Close
            </Button>
            <Button
              type="button"
              onClick={handleAutoAssignPanels}
              disabled={submittingPanels}
              className="min-w-[170px] font-semibold bg-brown-800 hover:bg-brown-900 text-cream cursor-pointer"
            >
              {submittingPanels ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" /> Assigning...
                </span>
              ) : panelMode === "labs" ? (
                "Auto-Assign Labs"
              ) : (
                "Auto-Assign Panels"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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
                  {driveStages.map((st) => (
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
      <Dialog
        open={isImportShortlistOpen}
        onOpenChange={(open) => {
          setIsImportShortlistOpen(open)
          if (!open) {
            setExcelColumns([])
            setExcelRows([])
            setSelectedExcelColumn("")
            setImportText("")
          }
        }}
      >
        <DialogContent className="sm:max-w-[560px] p-0 gap-0 border-border/80 shadow-xl overflow-hidden">
          <PrestigeDialogHeader
            icon={<Upload className="h-5 w-5" />}
            title="Import Shortlist from Excel / CSV"
            description="Upload a .xlsx, .xls, or .csv sheet and select the Roll No or Email column to shortlist students."
          />

          <div className="p-6 space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                Target Stage <span className="text-destructive">*</span>
              </Label>
              <Select value={importTargetStage} onValueChange={setImportTargetStage}>
                <SelectTrigger className="h-10 rounded-sm bg-card border-border/80 text-sm">
                  <SelectValue placeholder="Target stage" />
                </SelectTrigger>
                <SelectContent>
                  {driveStages.map((st) => (
                    <SelectItem key={st.id} value={st.id}>{st.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="rounded-sm border border-border/70 bg-muted/20 p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                  Upload Excel / CSV Sheet
                </Label>
                {parsingExcel && <Loader2 className="h-3.5 w-3.5 animate-spin text-brown-800" />}
              </div>
              <Input
                type="file"
                accept=".xlsx,.xls,.csv"
                disabled={parsingExcel}
                onChange={handleShortlistExcelUpload}
                className="h-9 text-xs bg-card cursor-pointer"
              />
              {excelColumns.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <Label className="text-[11px] font-bold uppercase tracking-wider text-brown-800 dark:text-amber-400">
                    Select Column (Roll No / Email / ID)
                  </Label>
                  <Select value={selectedExcelColumn} onValueChange={handleSelectExcelColumn}>
                    <SelectTrigger className="h-9 rounded-sm bg-card border-border/80 text-xs">
                      <SelectValue placeholder="Choose column from sheet" />
                    </SelectTrigger>
                    <SelectContent>
                      {excelColumns.map((col) => (
                        <SelectItem key={col} value={col}>
                          {col}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>

            {importText.trim() && (
              <div className="rounded-sm border border-border/70 bg-muted/15 p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold uppercase tracking-wider text-foreground">
                    Extracted Identifiers
                  </span>
                  <Badge variant="secondary" className="font-mono text-[10px]">
                    {importText.split(/[\n,\s;]+/).filter(Boolean).length} student(s)
                  </Badge>
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                  {importText
                    .split(/[\n,\s;]+/)
                    .filter(Boolean)
                    .slice(0, 24)
                    .map((val, idx) => (
                      <Badge key={`${val}-${idx}`} variant="outline" className="font-mono text-[10px]">
                        {val}
                      </Badge>
                    ))}
                  {importText.split(/[\n,\s;]+/).filter(Boolean).length > 24 && (
                    <span className="text-[11px] text-muted-foreground self-center">
                      +{importText.split(/[\n,\s;]+/).filter(Boolean).length - 24} more
                    </span>
                  )}
                </div>
              </div>
            )}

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
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">CGPA</span>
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

              {/* Offer Letter & Joining Details */}
              <div className="rounded-md border border-border/70 bg-muted/15 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-foreground">Offer Letter &amp; Joining</h4>
                  <Badge variant="outline" className="text-[9px] font-bold uppercase">
                    {inspectedCandidate.offerStatus || "PENDING"}
                  </Badge>
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px] font-bold uppercase text-muted-foreground">Offer Letter PDF Link</Label>
                  <Input
                    value={offerUrlInput}
                    onChange={(e) => setOfferUrlInput(e.target.value)}
                    placeholder={inspectedCandidate.offerLetterUrl || "https://drive.google.com/..."}
                    className="h-8 text-xs bg-card"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label className="text-[10px] font-bold uppercase text-muted-foreground">Offer Type</Label>
                    <Select value={offerTypeInput} onValueChange={setOfferTypeInput}>
                      <SelectTrigger className="h-8 text-xs bg-card"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="FTE">Full-Time (FTE)</SelectItem>
                        <SelectItem value="INTERNSHIP">Internship</SelectItem>
                        <SelectItem value="INTERNSHIP_PPO">Internship + PPO</SelectItem>
                        <SelectItem value="PPO">PPO Converted</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[10px] font-bold uppercase text-muted-foreground">Joining Date</Label>
                    <Input
                      type="date"
                      value={offerJoiningInput}
                      onChange={(e) => setOfferJoiningInput(e.target.value)}
                      className="h-8 text-xs bg-card"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px] font-bold uppercase text-muted-foreground">Final Offered CTC (Optional)</Label>
                  <Input
                    value={offerCtcInput}
                    onChange={(e) => setOfferCtcInput(e.target.value)}
                    placeholder={inspectedCandidate.offeredCtc || drive?.ctc || "e.g. 8 LPA"}
                    className="h-8 text-xs bg-card"
                  />
                </div>
                <Button
                  size="sm"
                  disabled={savingOffer}
                  onClick={async () => {
                    setSavingOffer(true)
                    try {
                      await api.patch(`/placements/applications/${inspectedCandidate.id}/offer`, {
                        offerLetterUrl: offerUrlInput || inspectedCandidate.offerLetterUrl,
                        offerType: offerTypeInput,
                        offeredCtc: offerCtcInput || inspectedCandidate.offeredCtc,
                        joiningDate: offerJoiningInput || undefined,
                      })
                      toast({ title: "Offer Details Saved", description: "Student has been notified if an offer letter was attached." })
                      setOfferUrlInput("")
                      setOfferCtcInput("")
                      setOfferJoiningInput("")
                      fetchDriveAndApplications(true)
                    } catch (err: any) {
                      toast({ title: "Save Failed", description: err?.message, variant: "destructive" })
                    } finally {
                      setSavingOffer(false)
                    }
                  }}
                  className="w-full h-8 text-xs cursor-pointer"
                >
                  {savingOffer ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : null}
                  Save Offer Details
                </Button>
              </div>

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

      {/* Delete Drive Confirmation */}
      <AlertDialog open={deleteConfirmOpen} onOpenChange={(open) => { if (!open && !isDeletingDrive) setDeleteConfirmOpen(false) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Delete Placement Drive?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently remove the placement drive and all candidate applications for it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeletingDrive} onClick={() => setDeleteConfirmOpen(false)}>Cancel</AlertDialogCancel>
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
    </div>
  )
}
