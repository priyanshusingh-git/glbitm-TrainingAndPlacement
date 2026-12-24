"use client"

import { useState, useEffect, useMemo } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { startNavigationProgress } from "@/components/layout/navigation-progress"
import { Card, CardContent } from "@/components/ui/card"
import { Heading } from "@/components/ui/heading"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  Plus,
  Search,
  Filter,
  Users,
  BookOpen,
  Calendar,
  UserPlus,
  Pencil,
  Trash2,
  AlertCircle,
  ChevronUp,
  ChevronDown,
  LayoutGrid,
  TableProperties,
  Tags,
  Clock,
  MapPin,
  ClipboardCheck,
  GraduationCap,
  Loader2,
} from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import { api } from "@/lib/api"
import { useRealtime } from "@/contexts/ably-context"
import { useToast } from "@/components/ui/use-toast"
import { PageHeader } from "@/components/layout/page-header"
import { LoadingGrid } from "@/components/ui/loading-states"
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
import {
  TRAINING_BRANCHES,
  TRAINER_MODULES,
  SESSION_TYPES,
  SESSION_MODES,
  TRAINING_WEEKDAYS,
  getTrainingYearOptions,
} from "@/data/training"
import {
  TrainingKpiStrip,
  CohortCoverageMatrix,
  SessionsOverviewCard,
  CohortCard,
  CohortErpTable,
  WeeklyTimetableGrid,
} from "@/modules/training/components/training-erp-views"
import { AttendanceDialog } from "@/modules/training/components/attendance-dialog"

export default function AdminTrainingPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { toast } = useToast()
  const { client: ablyClient } = useRealtime()

  const yearOptions = useMemo(() => getTrainingYearOptions(), [])

  // Navigation & Filters
  const [activeTab, setActiveTab] = useState("groups")
  const [selectedYear, setSelectedYear] = useState<string>("ALL_YEARS")
  const [selectedBranch, setSelectedBranch] = useState<string>("ALL")
  const [staffingFilter, setStaffingFilter] = useState<string>("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [viewMode, setViewMode] = useState<"grid" | "table">("table")

  // Restore URL / localStorage state
  useEffect(() => {
    const urlTab = searchParams.get("tab")
    const urlYear = searchParams.get("year")
    const storedTab = localStorage.getItem("training_activeTab")
    const storedYear = localStorage.getItem("training_selectedYear")
    const storedBranch = localStorage.getItem("training_selectedBranch")

    if (urlTab) setActiveTab(urlTab)
    else if (storedTab) setActiveTab(storedTab)

    if (urlYear) setSelectedYear(urlYear)
    else if (storedYear) setSelectedYear(storedYear)

    if (storedBranch) setSelectedBranch(storedBranch)
  }, [])

  useEffect(() => {
    const tab = searchParams.get("tab")
    const year = searchParams.get("year")
    if (tab && tab !== activeTab) setActiveTab(tab)
    if (year && year !== selectedYear) setSelectedYear(year)
  }, [searchParams])

  const onTabChange = (value: string) => {
    setActiveTab(value)
    localStorage.setItem("training_activeTab", value)
    const year = searchParams.get("year") || selectedYear
    const url =
      value === "groups" && year && year !== "ALL_YEARS"
        ? `/admin/training?tab=${value}&year=${year}`
        : `/admin/training?tab=${value}`
    router.replace(url, { scroll: false })
  }

  const [stats, setStats] = useState({
    totalGroups: 0,
    totalTrainers: 0,
    activeSessionsToday: 0,
    studentsInTraining: 0,
  })

  // Data States
  const [groups, setGroups] = useState<any[]>([])
  const [groupMasters, setGroupMasters] = useState<any[]>([])
  const [sessions, setSessions] = useState<any[]>([])
  const [trainers, setTrainers] = useState<any[]>([])
  const [loading, setLoading] = useState(false)

  // Dialog States
  const [createGroupOpen, setCreateGroupOpen] = useState(false)
  const [createGroupYear, setCreateGroupYear] = useState<string>(new Date().getFullYear().toString())
  const [editGroupOpen, setEditGroupOpen] = useState(false)
  const [deleteGroupOpen, setDeleteGroupOpen] = useState(false)
  const [createSessionOpen, setCreateSessionOpen] = useState(false)
  const [assignTrainerOpen, setAssignTrainerOpen] = useState(false)
  const [assignStudentOpen, setAssignStudentOpen] = useState(false)
  const [manageIdentitiesOpen, setManageIdentitiesOpen] = useState(false)
  const [attendanceOpen, setAttendanceOpen] = useState(false)
  const [selectedAttendanceSession, setSelectedAttendanceSession] = useState<any>(null)
  const [timetableGroupFilter, setTimetableGroupFilter] = useState<string>("ALL")
  const [sessionGroupIds, setSessionGroupIds] = useState<string[]>([])
  const [sessionRepeatDays, setSessionRepeatDays] = useState<number[]>([])
  const [sessionOccurrences, setSessionOccurrences] = useState<number>(1)

  // Editing / Selection States
  const [editingGroup, setEditingGroup] = useState<any>(null)
  const [deletingGroup, setDeletingGroup] = useState<any>(null)
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null)
  const [selectedTrainerModule, setSelectedTrainerModule] = useState<string>("Technical")
  const [selectedBranches, setSelectedBranches] = useState<string[]>([])
  const [customGroupName, setCustomGroupName] = useState("")
  const [selectedMasterName, setSelectedMasterName] = useState("")
  const [isCreatingIdentity, setIsCreatingIdentity] = useState(false)
  const [deletingIdentityId, setDeletingIdentityId] = useState<string | null>(null)
  const [isDeletingGroup, setIsDeletingGroup] = useState(false)
  const [campusVenues, setCampusVenues] = useState<any[]>([])
  const [sessionLocation, setSessionLocation] = useState("")

  useEffect(() => {
    fetchStats()
    fetchGroups()
    fetchGroupMasters()
    fetchTrainers()
    fetchSessions()
    api.get("/admin/venues").then((d) => setCampusVenues(Array.isArray(d) ? d.filter((v: any) => v.isActive) : [])).catch(() => {})
  }, [])

  useEffect(() => {
    if (!ablyClient) return
    const channel = ablyClient.channels.get("admin_updates")
    const onGroupOrTrainingUpdate = () => {
      void api.get("/training/stats", { fresh: true }).then(setStats).catch(() => {})
      void api.get("/training/groups", { fresh: true }).then((d) => setGroups(d || [])).catch(() => {})
      void api.get("/training/sessions", { fresh: true }).then((d) => setSessions(d || [])).catch(() => {})
      void api.get("/training/trainers", { fresh: true }).then((d) => setTrainers(d || [])).catch(() => {})
      void api.get("/training/group-masters", { fresh: true }).then((d) => setGroupMasters(d || [])).catch(() => {})
    }
    channel.subscribe(onGroupOrTrainingUpdate)
    return () => {
      channel.unsubscribe(onGroupOrTrainingUpdate)
    }
  }, [ablyClient])

  useEffect(() => {
    const yearParam = searchParams.get("year")
    if (yearParam && yearParam !== selectedYear) {
      setSelectedYear(yearParam)
    }
  }, [searchParams, selectedYear])

  const onYearChange = (year: string) => {
    setSelectedYear(year)
    localStorage.setItem("training_selectedYear", year)
    const url =
      year && year !== "ALL_YEARS"
        ? `/admin/training?tab=groups&year=${year}`
        : `/admin/training?tab=groups`
    router.replace(url, { scroll: false })
  }

  const availableYearOptions = useMemo(() => {
    const merged = new Set<string>(yearOptions)
    groups.forEach((g) => {
      if (g.year !== null && g.year !== undefined && g.year !== "") {
        merged.add(g.year.toString())
      }
    })
    return Array.from(merged).sort()
  }, [yearOptions, groups])

  const fetchStats = async (silent = false) => {
    try {
      const data = await api.get("/training/stats", { fresh: silent })
      setStats(data)
    } catch (error) {
      console.error(error)
    }
  }

  const fetchGroups = async (silent = false) => {
    if (!silent) setLoading(true)
    try {
      const data = await api.get("/training/groups", { fresh: silent })
      setGroups(data || [])
    } catch (error) {
      console.error(error)
    } finally {
      if (!silent) setLoading(false)
    }
  }

  const fetchGroupMasters = async () => {
    try {
      const data = await api.get("/training/group-masters")
      setGroupMasters(data || [])
    } catch (error) {
      console.error("Failed to fetch masters", error)
    }
  }

  const fetchTrainers = async () => {
    try {
      const data = await api.get("/training/trainers")
      setTrainers(data || [])
    } catch (error) {
      console.error(error)
    }
  }

  const fetchSessions = async (groupId?: string) => {
    try {
      const endpoint = groupId ? `/training/sessions?groupId=${groupId}` : "/training/sessions"
      const data = await api.get(endpoint)
      setSessions(data || [])
    } catch (error) {
      console.error(error)
    }
  }

  const handleReorderMasters = async (index: number, direction: "up" | "down") => {
    if (
      (direction === "up" && index === 0) ||
      (direction === "down" && index === groupMasters.length - 1)
    )
      return

    const newMasters = [...groupMasters]
    const swapIndex = direction === "up" ? index - 1 : index + 1
    ;[newMasters[index], newMasters[swapIndex]] = [newMasters[swapIndex], newMasters[index]]
    setGroupMasters(newMasters)

    try {
      const updates = newMasters.map((m, i) => ({ id: m.id, order: i }))
      await api.put("/training/group-masters", { masters: updates })
    } catch (error: any) {
      toast({ variant: "destructive", title: "Reorder Failed", description: error.message })
      fetchGroupMasters()
    }
  }

  const handleCreateGroup = async (e: any) => {
    e.preventDefault()
    const formData = new FormData(e.target)
    const name = selectedMasterName === "custom" ? customGroupName : selectedMasterName

    if (!name) {
      toast({ variant: "destructive", title: "Error", description: "Group identity is required" })
      return
    }
    if (selectedBranches.length === 0) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "At least one branch must be selected",
      })
      return
    }

    const occupiedBranchesForYear = groups
      .filter((g) => g.year?.toString() === formData.get("year") && g.name === name)
      .map((g) => g.branch)
    const targetBranches = selectedBranches.filter((b) => !occupiedBranchesForYear.includes(b))

    if (targetBranches.length === 0) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "All selected branches are already assigned to this group name.",
      })
      return
    }

    const tempIds = targetBranches.map((_, i) => `temp-${Date.now()}-${i}`)
    const newGroups = targetBranches.map((b, i) => ({
      id: tempIds[i],
      name,
      branch: b,
      year: formData.get("year"),
      description: formData.get("description"),
      createdAt: new Date().toISOString(),
      _count: { students: 0 },
      trainers: [],
    }))

    setGroups((prev) => [...newGroups, ...prev])
    setCreateGroupOpen(false)
    setCustomGroupName("")
    setSelectedMasterName("")
    setSelectedBranches([])

    try {
      const responseGroups = await api.post("/training/groups", {
        name,
        branches: targetBranches,
        year: formData.get("year"),
        description: formData.get("description"),
      })
      const realGroups = Array.isArray(responseGroups) ? responseGroups : [responseGroups]
      setGroups((prev) => [...realGroups, ...prev.filter((g) => !tempIds.includes(g.id))])
      toast({
        title: "Success",
        description:
          targetBranches.length > 1
            ? `Created ${realGroups.length} cohorts successfully`
            : "Cohort created successfully",
      })
      fetchGroupMasters()
      fetchStats(true)
    } catch (error: any) {
      setGroups((prev) => prev.filter((g) => !tempIds.includes(g.id)))
      toast({ variant: "destructive", title: "Creation Failed", description: error.message })
    }
  }

  const handleEditGroup = async (e: any) => {
    e.preventDefault()
    if (!editingGroup) return

    const formData = new FormData(e.target)
    const updates = {
      name: formData.get("name"),
      branch: formData.get("branch"),
      year: formData.get("year"),
      description: formData.get("description"),
    }

    const originalGroup = { ...editingGroup }
    setGroups((prev) => prev.map((g) => (g.id === originalGroup.id ? { ...g, ...updates } : g)))
    setEditGroupOpen(false)
    setEditingGroup(null)

    try {
      await api.put(`/training/groups/${originalGroup.id}`, updates)
      toast({ title: "Success", description: "Cohort updated successfully" })
    } catch (error: any) {
      setGroups((prev) => prev.map((g) => (g.id === originalGroup.id ? originalGroup : g)))
      toast({ variant: "destructive", title: "Update Failed", description: error.message })
    }
  }

  const handleDeleteGroup = async () => {
    if (!deletingGroup) return
    const groupId = deletingGroup.id
    const previousGroups = [...groups]
    setIsDeletingGroup(true)

    try {
      await api.delete(`/training/groups/${groupId}`)
      setGroups((prev) => prev.filter((g) => g.id !== groupId))
      setDeleteGroupOpen(false)
      setDeletingGroup(null)
      toast({ title: "Success", description: "Cohort deleted successfully" })
      fetchStats(true)
    } catch (error: any) {
      if (error.message && error.message.includes("not found")) {
        setGroups((prev) => prev.filter((g) => g.id !== groupId))
        setDeleteGroupOpen(false)
        setDeletingGroup(null)
        return
      }
      setGroups(previousGroups)
      toast({ variant: "destructive", title: "Deletion Failed", description: error.message })
    } finally {
      setIsDeletingGroup(false)
    }
  }

  const handleAssignTrainer = async (e: any) => {
    e.preventDefault()
    const formData = new FormData(e.target)
    if (!selectedGroup) return

    const trainerId = formData.get("trainerId") as string
    const type = selectedTrainerModule
    const trainer = trainers.find((t) => t.id === trainerId)
    if (!trainer) return

    const optimisticEntry = {
      id: `temp-${Date.now()}`,
      type,
      trainer: { id: trainer.id, name: trainer.name, email: trainer.email },
    }
    const previousGroups = [...groups]

    setGroups((prev) =>
      prev.map((g) =>
        g.id === selectedGroup
          ? {
              ...g,
              trainers: [...g.trainers.filter((t: any) => t.type !== type), optimisticEntry],
            }
          : g
      )
    )
    setAssignTrainerOpen(false)

    try {
      await api.post("/training/groups/assign-trainer", {
        groupId: selectedGroup,
        trainerId,
        type,
      })
      toast({ title: "Success", description: "Trainer assigned successfully" })
      fetchGroups(true)
    } catch (error: any) {
      setGroups(previousGroups)
      toast({ variant: "destructive", title: "Assignment Failed", description: error.message })
    }
  }

  const handleAssignStudents = async (e: any) => {
    e.preventDefault()
    const formData = new FormData(e.target)
    if (!selectedGroup) return

    const studentIds = (formData.get("studentIds") as string)
      .split(/[\s,]+/)
      .map((s) => s.trim())
      .filter(Boolean)

    if (studentIds.length === 0) {
      toast({ variant: "destructive", title: "Error", description: "Enter at least one Admission ID" })
      return
    }

    try {
      const res = await api.post(`/training/groups/${selectedGroup}/assign`, { studentIds })
      toast({
        title: "Success",
        description: res.message || `Enrolled ${res.count ?? studentIds.length} student(s) into cohort`,
      })
      setAssignStudentOpen(false)
      fetchGroups(true)
      fetchStats(true)
    } catch (error: any) {
      toast({ variant: "destructive", title: "Enrollment Failed", description: error.message })
    }
  }

  const handleCreateSession = async (e: any) => {
    e.preventDefault()
    const formData = new FormData(e.target)
    const dateVal = formData.get("date") as string
    const fallbackGroup = formData.get("groupId") as string
    const targetGroupIds = sessionGroupIds.length > 0 ? sessionGroupIds : fallbackGroup ? [fallbackGroup] : []

    if (targetGroupIds.length === 0) {
      toast({ variant: "destructive", title: "Error", description: "Select at least one cohort" })
      return
    }

    const startDate = dateVal ? new Date(dateVal) : new Date()
    const trainerVal = formData.get("trainerId") as string

    const payload = {
      groupIds: targetGroupIds,
      trainerId: trainerVal && trainerVal !== "AUTO" ? trainerVal : undefined,
      title: formData.get("title"),
      type: formData.get("type"),
      date: startDate.toISOString(),
      startTime: startDate.toISOString(),
      duration: Number(formData.get("duration") || 90),
      mode: formData.get("mode") || "Offline",
      location: formData.get("location") || "CDC Lab",
      repeatDays: sessionRepeatDays,
      occurrences: sessionRepeatDays.length > 0 ? sessionOccurrences : 1,
    }

    setCreateSessionOpen(false)

    try {
      const created = await api.post("/training/sessions", payload)
      const count = Array.isArray(created) ? created.length : 1
      toast({
        title: "Timetable Updated",
        description: `Scheduled ${count} ${count === 1 ? "session" : "sessions"} successfully`,
      })
      setSessionGroupIds([])
      setSessionRepeatDays([])
      setSessionOccurrences(1)
      fetchSessions()
      fetchStats()
    } catch (error: any) {
      toast({ variant: "destructive", title: "Scheduling Failed", description: error.message })
    }
  }

  const handleCreateIdentity = async () => {
    if (!customGroupName.trim() || isCreatingIdentity) return
    const tempId = `temp-${Date.now()}`
    const optimisticMaster = {
      id: tempId,
      name: customGroupName.trim(),
      createdAt: new Date().toISOString(),
      order: groupMasters.length,
    }
    setGroupMasters((prev) => [...prev, optimisticMaster])
    setCustomGroupName("")
    setIsCreatingIdentity(true)

    try {
      const realMaster = await api.post("/training/group-masters", { name: optimisticMaster.name })
      setGroupMasters((prev) => prev.map((m) => (m.id === tempId ? realMaster : m)))
      toast({ title: "Identity Created", description: `${realMaster.name} has been registered.` })
    } catch (error: any) {
      setGroupMasters((prev) => prev.filter((m) => m.id !== tempId))
      setCustomGroupName(optimisticMaster.name)
      toast({ variant: "destructive", title: "Creation Failed", description: error.message })
    } finally {
      setIsCreatingIdentity(false)
    }
  }

  const unstaffedCount = useMemo(
    () => groups.filter((g) => !g.trainers || g.trainers.length === 0).length,
    [groups]
  )

  const filteredGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return groups.filter((g) => {
      const matchesYear =
        !selectedYear || selectedYear === "ALL_YEARS" || g.year?.toString() === selectedYear
      const matchesBranch =
        selectedBranch === "ALL" || g.branch === selectedBranch || g.branch === "ALL"
      const trainerCount = g.trainers?.length || 0
      const studentCount = g._count?.students || 0
      const matchesStaffing =
        staffingFilter === "all" ||
        (staffingFilter === "unstaffed" && trainerCount === 0) ||
        (staffingFilter === "staffed" && trainerCount > 0) ||
        (staffingFilter === "empty" && studentCount === 0)
      const matchesQuery =
        !q ||
        g.name?.toLowerCase().includes(q) ||
        g.branch?.toLowerCase().includes(q) ||
        g.trainers?.some((t: any) => t.trainer?.name?.toLowerCase().includes(q))
      return matchesYear && matchesBranch && matchesStaffing && matchesQuery
    })
  }, [groups, selectedYear, selectedBranch, staffingFilter, searchQuery])

  const occupiedBranchesForYear = groups
    .filter((g) => g.year?.toString() === createGroupYear && g.name === selectedMasterName)
    .map((g) => g.branch)
  const isAllBranchesTaken = occupiedBranchesForYear.includes("ALL")

  return (
    <div className="space-y-4 pb-8">
      <PageHeader
        title="Training Groups"
        className="mb-6"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setManageIdentitiesOpen(true)}
              className="h-8 gap-1.5 text-xs cursor-pointer"
            >
              <Tags className="h-3.5 w-3.5" />
              Identities
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCreateSessionOpen(true)}
              className="h-8 gap-1.5 text-xs cursor-pointer"
            >
              <Calendar className="h-3.5 w-3.5" />
              Schedule Session
            </Button>
            <Button
              size="sm"
              onClick={() => setCreateGroupOpen(true)}
              className="h-8 gap-1.5 text-xs cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              New Cohort
            </Button>
          </div>
        }
      />

      {/* Compact Single-Row KPI Telemetry Strip */}
      <TrainingKpiStrip
        stats={stats}
        unstaffedCount={unstaffedCount}
        onNavigateTab={onTabChange}
      />

      <Tabs value={activeTab} onValueChange={onTabChange} className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-border/60 pb-3">
          <TabsList className="grid w-full grid-cols-4 h-9 p-0.5 sm:inline-flex sm:w-auto">
            <TabsTrigger value="groups" className="px-3 sm:px-4 text-xs font-semibold">
              Cohorts ({groups.length})
            </TabsTrigger>
            <TabsTrigger value="timetable" className="px-3 sm:px-4 text-xs font-semibold">
              Timetable
            </TabsTrigger>
            <TabsTrigger value="sessions" className="px-3 sm:px-4 text-xs font-semibold">
              Attendance &amp; Sessions
            </TabsTrigger>
            <TabsTrigger value="overview" className="px-3 sm:px-4 text-xs font-semibold">
              Staffing
            </TabsTrigger>
          </TabsList>

          {activeTab === "groups" && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[180px] flex-1 sm:w-56 sm:flex-none">
                <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search cohort, branch, trainer..."
                  className="h-8 pl-8 text-xs"
                />
              </div>

              <Select value={selectedYear || "ALL_YEARS"} onValueChange={onYearChange}>
                <SelectTrigger className="h-8 w-[115px] text-xs font-semibold">
                  <SelectValue placeholder="Batch" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL_YEARS">All Batches</SelectItem>
                  {availableYearOptions.map((year) => (
                    <SelectItem key={year} value={year}>
                      Batch {year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={selectedBranch}
                onValueChange={(val) => {
                  setSelectedBranch(val)
                  localStorage.setItem("training_selectedBranch", val)
                }}
              >
                <SelectTrigger className="h-8 w-[125px] text-xs font-semibold">
                  <Filter className="mr-1 h-3 w-3" />
                  <SelectValue placeholder="Branch" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Branches</SelectItem>
                  {TRAINING_BRANCHES.map((branch) => (
                    <SelectItem key={branch} value={branch}>
                      {branch}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={staffingFilter} onValueChange={setStaffingFilter}>
                <SelectTrigger className="h-8 w-[130px] text-xs font-semibold">
                  <SelectValue placeholder="Staffing" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="unstaffed">Needs Trainers</SelectItem>
                  <SelectItem value="staffed">Staffed</SelectItem>
                  <SelectItem value="empty">No Students</SelectItem>
                </SelectContent>
              </Select>

              {(selectedYear !== "ALL_YEARS" ||
                selectedBranch !== "ALL" ||
                staffingFilter !== "all" ||
                searchQuery.trim() !== "") && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    onYearChange("ALL_YEARS")
                    setSelectedBranch("ALL")
                    localStorage.setItem("training_selectedBranch", "ALL")
                    setStaffingFilter("all")
                    setSearchQuery("")
                  }}
                  className="h-8 px-2.5 text-xs font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  Reset
                </Button>
              )}

              <div className="flex rounded-sm border border-border/60 bg-muted/30 p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode("table")}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-sm px-2 py-1 text-xs font-semibold transition-all cursor-pointer",
                    viewMode === "table"
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <TableProperties className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-sm px-2 py-1 text-xs font-semibold transition-all cursor-pointer",
                    viewMode === "grid"
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* OVERVIEW / STAFFING & READINESS TAB */}
        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <CohortCoverageMatrix
                groups={groups}
                onOpenGroup={(id) => { startNavigationProgress(); router.push(`/admin/training/groups/${id}`) }}
                onAssignTrainer={(id) => {
                  setSelectedGroup(id)
                  setAssignTrainerOpen(true)
                }}
                onViewAllGroups={() => onTabChange("groups")}
              />
            </div>
            <div className="lg:col-span-5">
              <SessionsOverviewCard
                sessions={sessions}
                onScheduleSession={() => setCreateSessionOpen(true)}
                onViewAllSessions={() => onTabChange("sessions")}
              />
            </div>
          </div>
        </TabsContent>

        {/* COHORTS / GROUPS TAB */}
        <TabsContent value="groups" className="space-y-4">

          {loading ? (
            <LoadingGrid items={6} />
          ) : filteredGroups.length === 0 ? (
            <div className="rounded-md border border-dashed border-border bg-muted/20 py-16 text-center">
              <BookOpen className="mx-auto mb-3 h-9 w-9 text-muted-foreground/40" />
              <Heading variant="section-title">No Matching Cohorts</Heading>
              <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
                No training cohorts match the selected batch year, branch, or search filter.
              </p>
              <Button onClick={() => setCreateGroupOpen(true)} className="mt-5 cursor-pointer" size="sm">
                <Plus className="mr-1.5 h-4 w-4" />
                Create Cohort
              </Button>
            </div>
          ) : viewMode === "table" ? (
            <CohortErpTable
              groups={filteredGroups}
              onOpen={(id) => router.push(`/admin/training/groups/${id}`)}
              onEdit={(g) => {
                setEditingGroup(g)
                setEditGroupOpen(true)
              }}
              onAssignTrainer={(id) => {
                setSelectedGroup(id)
                setAssignTrainerOpen(true)
              }}
              onEnrollStudents={(id) => {
                setSelectedGroup(id)
                setAssignStudentOpen(true)
              }}
              onDelete={(g) => {
                setDeletingGroup(g)
                setDeleteGroupOpen(true)
              }}
            />
          ) : (
            <div className="space-y-10">
              {groupMasters.map((master, index) => {
                const masterGroups = filteredGroups.filter((g) => g.name === master.name)
                if (masterGroups.length === 0) return null

                return (
                  <div key={master.id} className="space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-sm border border-brown-800/20 bg-brown-800/10">
                        <Users className="h-4 w-4 text-brown-800 dark:text-amber-400" />
                      </div>
                      <Heading variant="section-title">{master.name}</Heading>
                      <Badge variant="outline" className="rounded-sm font-mono text-xs">
                        {masterGroups.length} {masterGroups.length === 1 ? "Cohort" : "Cohorts"}
                      </Badge>
                      <div className="h-px flex-1 bg-border/60" />
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={index === 0}
                          onClick={() => handleReorderMasters(index, "up")}
                          className="h-7 w-7 rounded-sm cursor-pointer"
                        >
                          <ChevronUp className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={index === groupMasters.length - 1}
                          onClick={() => handleReorderMasters(index, "down")}
                          className="h-7 w-7 rounded-sm cursor-pointer"
                        >
                          <ChevronDown className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                      {masterGroups.map((group) => (
                        <CohortCard
                          key={group.id}
                          group={group}
                          onOpen={() => router.push(`/admin/training/groups/${group.id}`)}
                          onEdit={() => {
                            setEditingGroup(group)
                            setEditGroupOpen(true)
                          }}
                          onAssignTrainer={() => {
                            setSelectedGroup(group.id)
                            setAssignTrainerOpen(true)
                          }}
                          onEnrollStudents={() => {
                            setSelectedGroup(group.id)
                            setAssignStudentOpen(true)
                          }}
                          onDelete={() => {
                            setDeletingGroup(group)
                            setDeleteGroupOpen(true)
                          }}
                        />
                      ))}
                    </div>
                  </div>
                )
              })}

              {/* Uncategorized / Orphaned Cohorts */}
              {filteredGroups.filter((g) => !groupMasters.some((m) => m.name === g.name)).length > 0 && (
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-sm border border-border bg-muted">
                      <BookOpen className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <Heading variant="section-title">Other Cohorts</Heading>
                    <div className="h-px flex-1 bg-border/60" />
                  </div>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {filteredGroups
                      .filter((g) => !groupMasters.some((m) => m.name === g.name))
                      .map((group) => (
                        <CohortCard
                          key={group.id}
                          group={group}
                          showMasterName
                          onOpen={() => router.push(`/admin/training/groups/${group.id}`)}
                          onEdit={() => {
                            setEditingGroup(group)
                            setEditGroupOpen(true)
                          }}
                          onAssignTrainer={() => {
                            setSelectedGroup(group.id)
                            setAssignTrainerOpen(true)
                          }}
                          onEnrollStudents={() => {
                            setSelectedGroup(group.id)
                            setAssignStudentOpen(true)
                          }}
                          onDelete={() => {
                            setDeletingGroup(group)
                            setDeleteGroupOpen(true)
                          }}
                        />
                      ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </TabsContent>

        {/* TIMETABLE TAB (Mon-Sat Regular Schedule) */}
        <TabsContent value="timetable" className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <Heading variant="section-title">Weekly Training Timetable</Heading>
              <p className="text-xs text-muted-foreground">
                Regular Mon–Sat campus training schedule with one-click attendance.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Select value={timetableGroupFilter} onValueChange={setTimetableGroupFilter}>
                <SelectTrigger className="h-8 w-[190px] text-xs font-semibold">
                  <SelectValue placeholder="Filter Cohort" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Program Cohorts</SelectItem>
                  {groups.map((g) => (
                    <SelectItem key={g.id} value={g.id}>
                      {g.name} ({g.branch} {g.year || ""})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button size="sm" onClick={() => setCreateSessionOpen(true)} className="h-8 text-xs cursor-pointer">
                <Plus className="mr-1.5 h-3.5 w-3.5" />
                Add Regular Class
              </Button>
            </div>
          </div>

          <WeeklyTimetableGrid
            sessions={
              timetableGroupFilter === "ALL"
                ? sessions
                : sessions.filter((s) => s.groupId === timetableGroupFilter || s.group?.id === timetableGroupFilter)
            }
            weekdays={TRAINING_WEEKDAYS}
            onMarkAttendance={(session) => {
              setSelectedAttendanceSession(session)
              setAttendanceOpen(true)
            }}
            onScheduleRegular={() => setCreateSessionOpen(true)}
          />
        </TabsContent>

        {/* SESSIONS & ATTENDANCE TAB */}
        <TabsContent value="sessions" className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Heading variant="section-title">Sessions &amp; Attendance Ledger</Heading>
              <p className="text-xs text-muted-foreground">
                Mark student attendance (Present, Absent, Late, Excused) for any training session.
              </p>
            </div>
            <Button size="sm" onClick={() => setCreateSessionOpen(true)} className="cursor-pointer">
              <Plus className="mr-1.5 h-4 w-4" />
              Schedule Session
            </Button>
          </div>

          <Card className="overflow-hidden border-border/60 bg-card py-0 gap-0">
            {sessions.length === 0 ? (
              <CardContent className="py-12 text-center">
                <Clock className="mx-auto mb-2 h-8 w-8 text-muted-foreground/40" />
                <p className="text-sm font-semibold">No sessions scheduled yet</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Schedule a session to track attendance and trainer delivery.
                </p>
              </CardContent>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader className="bg-muted/30">
                    <TableRow>
                      <TableHead className="text-[11px] font-bold uppercase tracking-wider">Session</TableHead>
                      <TableHead className="text-[11px] font-bold uppercase tracking-wider">Module</TableHead>
                      <TableHead className="text-[11px] font-bold uppercase tracking-wider">Cohort</TableHead>
                      <TableHead className="text-[11px] font-bold uppercase tracking-wider">Date &amp; Duration</TableHead>
                      <TableHead className="text-[11px] font-bold uppercase tracking-wider">Venue</TableHead>
                      <TableHead className="text-right text-[11px] font-bold uppercase tracking-wider">Attendance</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sessions.map((s) => (
                      <TableRow key={s.id}>
                        <TableCell className="font-semibold text-foreground">{s.title}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="rounded-sm text-[10px] font-bold uppercase">
                            {s.type}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {s.group?.name ? `${s.group.name} (${s.group.branch})` : "—"}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {s.date ? format(new Date(s.date), "dd MMM yyyy, HH:mm") : "TBD"}
                          {s.duration ? ` · ${s.duration}m` : ""}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {s.location || s.mode || "CDC"}
                          </span>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedAttendanceSession(s)
                              setAttendanceOpen(true)
                            }}
                            className="h-7 gap-1.5 text-xs font-semibold cursor-pointer"
                          >
                            <ClipboardCheck className="h-3.5 w-3.5 text-emerald-600" />
                            Mark Attendance
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </Card>
        </TabsContent>
      </Tabs>

      {/* DIALOGS (Prestige Form Pattern) */}

      {/* 1. Create Group Dialog */}
      <Dialog open={createGroupOpen} onOpenChange={setCreateGroupOpen}>
        <DialogContent className="sm:max-w-lg md:max-w-[540px] p-0 gap-0 border-border/80 shadow-xl overflow-hidden">
          <DialogHeader className="p-6 pb-4 border-b border-border/50 bg-muted/20">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-sm bg-brown-800/10 text-brown-800 dark:bg-amber-400/10 dark:text-amber-400 border border-brown-800/20 dark:border-amber-400/20 shrink-0">
                <Plus className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-xl font-bold font-display text-foreground">
                  Create Training Cohort
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  Instantiate branch-wise cohorts under a registered group identity.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <form onSubmit={handleCreateGroup} className="p-6 space-y-5">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                Batch Year <span className="text-destructive">*</span>
              </Label>
              <Select name="year" required value={createGroupYear} onValueChange={setCreateGroupYear}>
                <SelectTrigger className="h-10 rounded-sm bg-card border-border/80 text-sm">
                  <SelectValue placeholder="Select Year" />
                </SelectTrigger>
                <SelectContent>
                  {yearOptions.map((year) => (
                    <SelectItem key={year} value={year}>
                      {year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                  Group Identity <span className="text-destructive">*</span>
                </Label>
                <Button
                  type="button"
                  variant="link"
                  onClick={() => setManageIdentitiesOpen(true)}
                  className="h-auto p-0 text-xs font-semibold text-brown-800 dark:text-amber-400 cursor-pointer"
                >
                  Manage Identities
                </Button>
              </div>
              <Select onValueChange={setSelectedMasterName} value={selectedMasterName || undefined}>
                <SelectTrigger className="h-10 rounded-sm bg-card border-border/80 text-sm">
                  <SelectValue placeholder="Select Group Identity" />
                </SelectTrigger>
                <SelectContent className="max-h-[200px]">
                  {groupMasters.map((m) => (
                    <SelectItem key={m.id} value={m.name}>
                      {m.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                Operational Branches <span className="text-destructive">*</span>
              </Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    role="combobox"
                    className={cn(
                      "w-full h-10 rounded-sm bg-card border-border/80 justify-between text-sm font-medium",
                      selectedBranches.length === 0 && "text-muted-foreground"
                    )}
                  >
                    <span className="truncate">
                      {selectedBranches.length > 0
                        ? `${selectedBranches.length} Selected (${selectedBranches.join(", ")})`
                        : "Select Branches"}
                    </span>
                    <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-2" align="start">
                  <div className="max-h-[240px] overflow-y-auto space-y-1">
                    <div
                      className={cn(
                        "flex items-center gap-3 rounded-sm p-2 hover:bg-muted cursor-pointer border-b border-border/60 pb-2.5 mb-1",
                        TRAINING_BRANCHES.filter((b) => !occupiedBranchesForYear.includes(b)).length === 0 &&
                          "opacity-50 pointer-events-none"
                      )}
                      onClick={() => {
                        const available = TRAINING_BRANCHES.filter(
                          (b) => !occupiedBranchesForYear.includes(b)
                        )
                        setSelectedBranches(
                          selectedBranches.length === available.length && available.length > 0
                            ? []
                            : available
                        )
                      }}
                    >
                      <Checkbox
                        checked={
                          selectedBranches.length ===
                            TRAINING_BRANCHES.filter((b) => !occupiedBranchesForYear.includes(b))
                              .length && selectedBranches.length > 0
                        }
                      />
                      <span className="text-xs font-bold text-brown-800 dark:text-amber-400">
                        Select All Available
                      </span>
                    </div>
                    {TRAINING_BRANCHES.map((branch) => {
                      const isTaken = occupiedBranchesForYear.includes(branch) || isAllBranchesTaken
                      return (
                        <div
                          key={branch}
                          className={cn(
                            "flex items-center gap-3 rounded-sm p-2",
                            isTaken ? "opacity-40 cursor-not-allowed bg-muted" : "hover:bg-muted cursor-pointer"
                          )}
                          onClick={() => {
                            if (isTaken) return
                            setSelectedBranches((prev) =>
                              prev.includes(branch)
                                ? prev.filter((b) => b !== branch)
                                : [...prev, branch]
                            )
                          }}
                        >
                          <Checkbox checked={selectedBranches.includes(branch) || isTaken} disabled={isTaken} />
                          <span className="text-xs font-semibold flex-1">{branch}</span>
                          {isTaken && (
                            <span className="text-[10px] font-bold uppercase text-muted-foreground">
                              Assigned
                            </span>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </PopoverContent>
              </Popover>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                Description <span className="text-[11px] font-normal text-muted-foreground">Optional</span>
              </Label>
              <Textarea
                name="description"
                placeholder="e.g. DSA + Core CS preparation cohort for 2026 batch..."
                className="rounded-sm bg-card border-border/80 min-h-[84px] text-sm"
              />
            </div>

            <DialogFooter className="pt-4 border-t border-border/50 flex items-center justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setCreateGroupOpen(false)} className="cursor-pointer">
                Cancel
              </Button>
              <Button type="submit" className="min-w-[140px] font-semibold cursor-pointer">
                Create Cohort
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 2. Assign Trainer Dialog */}
      <Dialog open={assignTrainerOpen} onOpenChange={setAssignTrainerOpen}>
        <DialogContent className="sm:max-w-md p-0 gap-0 border-border/80 shadow-xl overflow-hidden">
          <DialogHeader className="p-6 pb-4 border-b border-border/50 bg-muted/20">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-sm bg-brown-800/10 text-brown-800 dark:bg-amber-400/10 dark:text-amber-400 border border-brown-800/20 dark:border-amber-400/20 shrink-0">
                <UserPlus className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-xl font-bold font-display text-foreground">
                  Assign Trainer
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  Allocate a faculty instructor to this training cohort.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <form onSubmit={handleAssignTrainer} className="p-6 space-y-5">
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                Training Module <span className="text-destructive">*</span>
              </Label>
              <div className="grid grid-cols-3 gap-2">
                {TRAINER_MODULES.map((mod) => (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => setSelectedTrainerModule(mod.id)}
                    className={cn(
                      "rounded-sm border p-2.5 text-xs font-semibold transition-all cursor-pointer",
                      selectedTrainerModule === mod.id
                        ? "border-brown-800 bg-brown-800/10 text-brown-900 ring-1 ring-brown-800 dark:text-amber-400 dark:ring-amber-500"
                        : "border-border/70 bg-card text-muted-foreground hover:bg-muted/40 hover:text-foreground"
                    )}
                  >
                    {mod.id}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                Instructor <span className="text-destructive">*</span>
              </Label>
              <Select name="trainerId" required>
                <SelectTrigger className="h-10 rounded-sm bg-card border-border/80 text-sm">
                  <SelectValue placeholder="Select Trainer" />
                </SelectTrigger>
                <SelectContent>
                  {trainers.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <DialogFooter className="pt-4 border-t border-border/50 flex items-center justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setAssignTrainerOpen(false)} className="cursor-pointer">
                Cancel
              </Button>
              <Button type="submit" className="min-w-[140px] font-semibold cursor-pointer">
                Assign Trainer
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 3. Edit Group Dialog */}
      <Dialog open={editGroupOpen} onOpenChange={setEditGroupOpen}>
        <DialogContent className="sm:max-w-lg p-0 gap-0 border-border/80 shadow-xl overflow-hidden">
          <DialogHeader className="p-6 pb-4 border-b border-border/50 bg-muted/20">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-sm bg-amber-500/10 text-amber-600 border border-amber-500/20 shrink-0">
                <Pencil className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-xl font-bold font-display text-foreground">
                  Edit Cohort Details
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  Update cohort metadata, branch scope, or batch year.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          {editingGroup && (
            <form onSubmit={handleEditGroup} className="p-6 space-y-5">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                  Cohort Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  name="name"
                  defaultValue={editingGroup.name}
                  className="h-10 rounded-sm bg-card border-border/80 text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                    Branch <span className="text-destructive">*</span>
                  </Label>
                  <Select name="branch" defaultValue={editingGroup.branch} required>
                    <SelectTrigger className="h-10 rounded-sm bg-card border-border/80 text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TRAINING_BRANCHES.map((branch) => (
                        <SelectItem key={branch} value={branch}>
                          {branch}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                    Batch Year <span className="text-destructive">*</span>
                  </Label>
                  <Select name="year" defaultValue={editingGroup.year?.toString()} required>
                    <SelectTrigger className="h-10 rounded-sm bg-card border-border/80 text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {yearOptions.map((year) => (
                        <SelectItem key={year} value={year}>
                          {year}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                  Description <span className="text-[11px] font-normal text-muted-foreground">Optional</span>
                </Label>
                <Textarea
                  name="description"
                  placeholder="Cohort focus and curriculum summary..."
                  className="rounded-sm bg-card border-border/80 min-h-[84px] text-sm"
                  defaultValue={editingGroup.description || ""}
                />
              </div>
              <DialogFooter className="pt-4 border-t border-border/50 flex items-center justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setEditGroupOpen(false)} className="cursor-pointer">
                  Cancel
                </Button>
                <Button type="submit" className="min-w-[140px] font-semibold cursor-pointer">
                  Save Changes
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* 4. Schedule Session / Regular Timetable Dialog */}
      <Dialog open={createSessionOpen} onOpenChange={setCreateSessionOpen}>
        <DialogContent className="sm:max-w-lg md:max-w-[560px] p-0 gap-0 border-border/80 shadow-xl overflow-hidden">
          <DialogHeader className="p-6 pb-4 border-b border-border/50 bg-muted/20">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-sm bg-brown-800/10 text-brown-800 dark:bg-amber-400/10 dark:text-amber-400 border border-brown-800/20 dark:border-amber-400/20 shrink-0">
                <Calendar className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-xl font-bold font-display text-foreground">
                  Schedule Session &amp; Timetable
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  Create a single class or repeat weekly across program cohorts.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <form onSubmit={handleCreateSession} className="p-6 space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                Session Title <span className="text-destructive">*</span>
              </Label>
              <Input
                name="title"
                required
                placeholder="e.g. DSA Graphs &amp; Dynamic Programming"
                className="h-10 rounded-sm bg-card border-border/80 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                  Cohort <span className="text-destructive">*</span>
                </Label>
                <Select
                  name="groupId"
                  value={sessionGroupIds[0] || undefined}
                  onValueChange={(val) => setSessionGroupIds([val])}
                  required
                >
                  <SelectTrigger className="h-10 rounded-sm bg-card border-border/80 text-sm">
                    <SelectValue placeholder="Select Cohort" />
                  </SelectTrigger>
                  <SelectContent>
                    {groups.map((g) => (
                      <SelectItem key={g.id} value={g.id}>
                        {g.name} ({g.branch} {g.year || ""})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                  Module Type <span className="text-destructive">*</span>
                </Label>
                <Select name="type" defaultValue="Technical" required>
                  <SelectTrigger className="h-10 rounded-sm bg-card border-border/80 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SESSION_TYPES.map((st) => (
                      <SelectItem key={st.id} value={st.id}>
                        {st.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                  Start Date &amp; Time <span className="text-destructive">*</span>
                </Label>
                <Input
                  type="datetime-local"
                  name="date"
                  required
                  className="h-10 rounded-sm bg-card border-border/80 text-sm font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                  Duration (Mins)
                </Label>
                <Input
                  type="number"
                  name="duration"
                  defaultValue="90"
                  min="15"
                  className="h-10 rounded-sm bg-card border-border/80 text-sm font-mono"
                />
              </div>
            </div>

            {/* Recurring Timetable Sub-Card */}
            <div className="space-y-3 rounded-md border border-border/60 bg-muted/20 p-3.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                  Regular Weekly Timetable <span className="text-[11px] font-normal text-muted-foreground">Optional</span>
                </Label>
                {sessionRepeatDays.length > 0 && (
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-muted-foreground">Repeat for</span>
                    <Input
                      type="number"
                      min={1}
                      max={24}
                      value={sessionOccurrences}
                      onChange={(e) => setSessionOccurrences(Math.max(1, Number(e.target.value) || 1))}
                      className="h-7 w-14 rounded-sm bg-card px-2 text-center font-mono text-xs"
                    />
                    <span className="text-[11px] text-muted-foreground">wks</span>
                  </div>
                )}
              </div>
              <div className="grid grid-cols-6 gap-1.5">
                {TRAINING_WEEKDAYS.map((day) => {
                  const active = sessionRepeatDays.includes(day.id)
                  return (
                    <button
                      key={day.id}
                      type="button"
                      onClick={() =>
                        setSessionRepeatDays((prev) =>
                          prev.includes(day.id) ? prev.filter((d) => d !== day.id) : [...prev, day.id]
                        )
                      }
                      className={cn(
                        "rounded-sm border py-1.5 text-xs font-semibold transition-all cursor-pointer",
                        active
                          ? "border-brown-800 bg-brown-900 text-brown-50"
                          : "border-border/70 bg-card text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {day.short}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                  Trainer
                </Label>
                <Select name="trainerId" defaultValue="AUTO">
                  <SelectTrigger className="h-10 rounded-sm bg-card border-border/80 text-xs">
                    <SelectValue placeholder="Auto (Group)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="AUTO">Auto (Cohort Trainer)</SelectItem>
                    {trainers.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                  Mode
                </Label>
                <Select name="mode" defaultValue="Offline">
                  <SelectTrigger className="h-10 rounded-sm bg-card border-border/80 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SESSION_MODES.map((m) => (
                      <SelectItem key={m} value={m}>
                        {m}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                  Venue / Link
                </Label>
                <Input
                  name="location"
                  value={sessionLocation}
                  onChange={(e) => setSessionLocation(e.target.value)}
                  placeholder="e.g. Lab 302"
                  className="h-10 rounded-sm bg-card border-border/80 text-xs"
                />
                {campusVenues.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {campusVenues.slice(0, 6).map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setSessionLocation(v.building ? `${v.name} (${v.building})` : v.name)}
                        className="rounded-sm border border-border/70 bg-muted/30 px-2 py-0.5 text-[10px] font-medium text-muted-foreground hover:text-foreground hover:border-brown-800/40 cursor-pointer"
                      >
                        {v.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <DialogFooter className="pt-4 border-t border-border/50 flex items-center justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setCreateSessionOpen(false)} className="cursor-pointer">
                Cancel
              </Button>
              <Button type="submit" className="min-w-[150px] font-semibold cursor-pointer">
                {sessionRepeatDays.length > 0 ? "Generate Timetable" : "Schedule Session"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 4b. Enroll Students Dialog */}
      <Dialog open={assignStudentOpen} onOpenChange={setAssignStudentOpen}>
        <DialogContent className="sm:max-w-lg p-0 gap-0 border-border/80 shadow-xl overflow-hidden">
          <DialogHeader className="p-6 pb-4 border-b border-border/50 bg-muted/20">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-sm bg-brown-800/10 text-brown-800 dark:bg-amber-400/10 dark:text-amber-400 border border-brown-800/20 dark:border-amber-400/20 shrink-0">
                <GraduationCap className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-xl font-bold font-display text-foreground">
                  Enroll Students
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  Assign students to this training cohort using their Admission IDs.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <form onSubmit={handleAssignStudents} className="p-6 space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                Admission IDs (Comma or Line Separated) <span className="text-destructive">*</span>
              </Label>
              <Textarea
                name="studentIds"
                placeholder="e.g. 2201920100001, 2201920100002, 2201920100003"
                className="min-h-[150px] rounded-sm bg-card border-border/80 font-mono text-xs"
                required
              />
            </div>
            <DialogFooter className="pt-4 border-t border-border/50 flex items-center justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setAssignStudentOpen(false)} className="cursor-pointer">
                Cancel
              </Button>
              <Button type="submit" className="min-w-[140px] font-semibold cursor-pointer">
                Enroll Students
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Attendance Marker Dialog */}
      <AttendanceDialog
        open={attendanceOpen}
        onOpenChange={setAttendanceOpen}
        session={selectedAttendanceSession}
        onSuccess={() => {
          fetchSessions()
          fetchStats()
        }}
      />

      {/* 5. Manage Identities Dialog */}
      <Dialog open={manageIdentitiesOpen} onOpenChange={setManageIdentitiesOpen}>
        <DialogContent className="sm:max-w-md p-0 gap-0 border-border/80 shadow-xl overflow-hidden">
          <DialogHeader className="p-6 pb-4 border-b border-border/50 bg-muted/20">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-sm bg-brown-800/10 text-brown-800 dark:bg-amber-400/10 dark:text-amber-400 border border-brown-800/20 dark:border-amber-400/20 shrink-0">
                <Tags className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-xl font-bold font-display text-foreground">
                  Group Identities
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  Register and order master cohort names (e.g. G1, ALPHA).
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <div className="p-6 space-y-5">
            <div className="flex gap-2">
              <Input
                placeholder="e.g. ALPHA"
                value={customGroupName}
                disabled={isCreatingIdentity}
                onChange={(e) => setCustomGroupName(e.target.value.toUpperCase())}
                className="h-10 rounded-sm bg-card border-border/80 font-mono text-sm"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault()
                    handleCreateIdentity()
                  }
                }}
              />
              <Button
                type="button"
                disabled={isCreatingIdentity || !customGroupName.trim()}
                onClick={handleCreateIdentity}
                className="h-10 px-4 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>

            <ScrollArea className="h-[260px] pr-3">
              <div className="space-y-2">
                {groupMasters.map((master, index) => (
                  <div
                    key={master.id}
                    className="flex items-center justify-between rounded-sm border border-border/60 bg-muted/20 p-2.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="flex flex-col">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-4 w-4"
                          disabled={index === 0}
                          onClick={() => handleReorderMasters(index, "up")}
                        >
                          <ChevronUp className="h-3 w-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-4 w-4"
                          disabled={index === groupMasters.length - 1}
                          onClick={() => handleReorderMasters(index, "down")}
                        >
                          <ChevronDown className="h-3 w-3" />
                        </Button>
                      </div>
                      <div>
                        <p className="text-xs font-bold text-foreground">{master.name}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {master.createdAt ? format(new Date(master.createdAt), "dd MMM yyyy") : "Active"}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      type="button"
                      disabled={deletingIdentityId === master.id || master.id.startsWith("temp-")}
                      className="h-8 w-8 text-muted-foreground hover:text-destructive cursor-pointer"
                      onClick={async () => {
                        const activeUsage = groups.filter((g) => g.name === master.name).length
                        if (activeUsage > 0) {
                          toast({
                            variant: "destructive",
                            title: "Cannot Delete Identity",
                            description: `Assigned to ${activeUsage} active cohort(s).`,
                          })
                          return
                        }
                        const masterId = master.id
                        const prevMasters = [...groupMasters]
                        setDeletingIdentityId(masterId)
                        setGroupMasters((prev) => prev.filter((m) => m.id !== masterId))
                        if (selectedMasterName === master.name) setSelectedMasterName("")
                        try {
                          await api.delete(`/training/group-masters?id=${masterId}`)
                          toast({ title: "Identity Removed", description: `${master.name} deleted.` })
                        } catch (error: any) {
                          if (error.message !== "Identity not found") {
                            setGroupMasters(prevMasters)
                            toast({
                              variant: "destructive",
                              title: "Deletion Failed",
                              description: error.message,
                            })
                          }
                        } finally {
                          setDeletingIdentityId(null)
                        }
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
                {groupMasters.length === 0 && (
                  <div className="py-10 text-center text-xs text-muted-foreground">
                    <AlertCircle className="mx-auto mb-2 h-5 w-5 opacity-40" />
                    No identities registered yet.
                  </div>
                )}
              </div>
            </ScrollArea>

            <DialogFooter className="pt-4 border-t border-border/50">
              <Button variant="outline" className="w-full cursor-pointer" onClick={() => setManageIdentitiesOpen(false)}>
                Done
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* 6. Delete Cohort AlertDialog */}
      <AlertDialog open={deleteGroupOpen} onOpenChange={setDeleteGroupOpen}>
        <AlertDialogContent className="rounded-md border-border bg-card">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display text-xl font-bold">
              Delete Training Cohort?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm">
              This will permanently remove{" "}
              <span className="font-semibold text-foreground">
                {deletingGroup?.name} ({deletingGroup?.branch})
              </span>{" "}
              from the registry. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeletingGroup(null)} className="cursor-pointer">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault()
                void handleDeleteGroup()
              }}
              disabled={isDeletingGroup}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 cursor-pointer"
            >
              {isDeletingGroup ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" /> Deleting...
                </span>
              ) : (
                "Delete Cohort"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
