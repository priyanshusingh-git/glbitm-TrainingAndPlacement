"use client"

import { useEffect, useState, useMemo } from"react"
import { useRouter, useSearchParams } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { hasStaffActionPermission } from "@/lib/staff-permissions"
import { startNavigationProgress } from "@/components/layout/navigation-progress"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from"@/components/ui/card"
import { Badge } from"@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Heading } from "@/components/ui/heading"
import { Input } from"@/components/ui/input"
import { Search, Filter, MoreHorizontal, ChevronDown, User, UserPlus, GraduationCap, BookOpen, Shield, Download, Upload, Plus, FileSpreadsheet, Send, SearchCode, Loader2, Mail, Phone, Calendar, MapPin, Building, Trash2, Edit, Pencil, Eye, CheckCircle2, XCircle, AlertCircle, AlertTriangle, Info, Lock, Unlock, ShieldAlert, ScrollText, Award, FileText, ExternalLink, Briefcase, Globe, Code, Sparkles, Layers } from"lucide-react"
import { LoadingTable } from"@/components/ui/loading-states"
import { EmptyState } from"@/components/ui/empty-state"
import { DataTableToolbar } from"@/components/layout/dashboard/data-table-toolbar"
import { exportToCSV } from"@/lib/export-utils"
import {
 Pagination,
 PaginationContent,
 PaginationEllipsis,
 PaginationItem,
 PaginationLink,
 PaginationNext,
 PaginationPrevious,
} from"@/components/ui/pagination"
import {
 DropdownMenu,
 DropdownMenuContent,
 DropdownMenuItem,
 DropdownMenuLabel,
 DropdownMenuSeparator,
 DropdownMenuTrigger,
} from"@/components/ui/dropdown-menu"
import {
 Table,
 TableBody,
 TableCell,
 TableHead,
 TableHeader,
 TableRow,
} from"@/components/ui/table"
import { Avatar, AvatarFallback, AvatarImage } from"@/components/ui/avatar"
import {
 Dialog,
 DialogContent,
 DialogDescription,
 DialogFooter,
 DialogHeader,
 DialogTitle,
 DialogTrigger,
 PrestigeDialogHeader,
} from"@/components/ui/dialog"
import { Label } from"@/components/ui/label"
import { useToast } from"@/hooks/use-toast"
import { api } from"@/lib/api"
import { useRealtime } from "@/contexts/ably-context"
import { Progress } from"@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from"@/components/ui/tabs"
import { ScrollArea } from"@/components/ui/scroll-area"
import { EditStudentDialog } from "./edit-student-dialog"
import { PromoteStudentsDialog } from "./promote-students-dialog"
import {
 AlertDialog,
 AlertDialogAction,
 AlertDialogCancel,
 AlertDialogContent,
 AlertDialogDescription,
 AlertDialogFooter,
 AlertDialogHeader,
 AlertDialogTitle,
} from"@/components/ui/alert-dialog"
import {
 Select,
 SelectContent,
 SelectItem,
 SelectTrigger,
 SelectValue,
} from"@/components/ui/select"
import { PageHeader } from"@/components/layout/page-header"
import { getImageUrl, cn } from "@/lib/utils"
import { PROGRAM_BRANCH_OPTIONS, LEGACY_BRANCH_OPTIONS } from "@/data/programs"

// Constants
const BRANCHES = Array.from(
  new Set([
    ...PROGRAM_BRANCH_OPTIONS.map((b) => b.value),
    ...LEGACY_BRANCH_OPTIONS.map((b) => b.value),
  ])
)

const getYearOptions = () => {
 const currentYear = new Date().getFullYear()
 return Array.from({ length: 5 }, (_, i) => (currentYear + i).toString())
}

const getSemesterOptions = () => Array.from({ length: 8 }, (_, i) => i + 1)

export default function StudentsClient() {
 const router = useRouter()
 const searchParams = useSearchParams()
 const [students, setStudents] = useState<any[]>([])
 const [itemsPerPage, setItemsPerPage] = useState<number |"all">(15)
 const [currentPage, setCurrentPage] = useState(1)
 const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [branchFilter, setBranchFilter] = useState("all")
  const [semesterFilter, setSemesterFilter] = useState("all")
  const [yearFilter, setYearFilter] = useState("all")
  const [statusFilter, setStatusFilter] = useState("all")
  const [lockFilter, setLockFilter] = useState("all")
  const [sortBy, setSortBy] = useState("name-asc")
  const { toast } = useToast()
  const { user: currentUser } = useAuth()
  const { client: ablyClient } = useRealtime()
  const canCreateStudent = hasStaffActionPermission(currentUser, "manage_students", "create")
  const canUpdateStudent = hasStaffActionPermission(currentUser, "manage_students", "update")
  const canDeleteStudent = hasStaffActionPermission(currentUser, "manage_students", "delete")

  // Dynamic Additional Filters State (added on-demand)
  const [activeExtraFilters, setActiveExtraFilters] = useState<string[]>([])
  const [cgpaMin, setCgpaMin] = useState("")
  const [cgpaMax, setCgpaMax] = useState("")
  const [attendanceMin, setAttendanceMin] = useState("")
  const [class10Min, setClass10Min] = useState("")
  const [class12Min, setClass12Min] = useState("")
  const [profilePresence, setProfilePresence] = useState("all")
  const [genderFilter, setGenderFilter] = useState("all")
  const [policyStudent, setPolicyStudent] = useState<any | null>(null)
  const [policyReason, setPolicyReason] = useState("")
  const [policyUntil, setPolicyUntil] = useState("")
  const [savingPolicy, setSavingPolicy] = useState(false)
  const [bulkLockOpen, setBulkLockOpen] = useState(false)
  const [bulkLockYear, setBulkLockYear] = useState("all")
  const [bulkLocking, setBulkLocking] = useState<string | null>(null)

  const handleBulkSectionLock = async (section: "personal" | "family" | "address", locked: boolean) => {
    setBulkLocking(`${section}-${locked ? "lock" : "unlock"}`)
    try {
      const res = await api.post("/students/bulk-section-lock", {
        section,
        locked,
        year: bulkLockYear === "all" ? null : bulkLockYear,
      })
      toast({
        title: locked ? "Section Locked for Students" : "Section Unlocked for Students",
        description: res?.message || "Bulk section lock updated successfully.",
      })
      await fetchStudents()
    } catch (error: any) {
      toast({
        title: "Bulk Update Failed",
        description: error?.message || "Could not update section locks.",
        variant: "destructive",
      })
    } finally {
      setBulkLocking(null)
    }
  }

  // Reset page when filters or search change
  useEffect(() => {
    setCurrentPage(1)
  }, [
    searchQuery,
    branchFilter,
    semesterFilter,
    yearFilter,
    statusFilter,
    lockFilter,
    cgpaMin,
    cgpaMax,
    attendanceMin,
    class10Min,
    class12Min,
    profilePresence,
    genderFilter,
    itemsPerPage
  ])

 // Import state
 const [importOpen, setImportOpen] = useState(false)
 const [importFile, setImportFile] = useState<File | null>(null)
 const [importLoading, setImportLoading] = useState(false)
 const [importProgress, setImportProgress] = useState({ step: '', progress: 0, details: '' })
 const [importResults, setImportResults] = useState<{ success: number, failed: number, errors: string[], emailsQueued?: number, emailWarning?: string | null } | null>(null)

 // Create student state
 const [createOpen, setCreateOpen] = useState(false)
 const [createTab, setCreateTab] = useState("single")
 const [createLoading, setCreateLoading] = useState(false)
 const [formData, setFormData] = useState({
    email: "",
  })

 useEffect(() => {
   const action = searchParams?.get("action")
   if (action === "new") {
     setCreateOpen(true)
     setCreateTab("single")
   } else if (action === "import") {
     setCreateOpen(true)
     setCreateTab("bulk")
   }
 }, [searchParams])

  // Edit student state
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null)
  const [editOpen, setEditOpen] = useState(false)
  const [promoteOpen, setPromoteOpen] = useState(false)

 // Delete student state
 const [deleteConfirmation, setDeleteConfirmation] = useState<{ open: boolean, id: string | null, name: string | null, admissionId: string | null }>({
 open: false,
 id: null,
 name: null,
 admissionId: null
 })
 const [deleteLoading, setDeleteLoading] = useState(false)

 // Reset password state
 const [resetPasswordConfirmation, setResetPasswordConfirmation] = useState<{ open: boolean, id: string | null, name: string | null }>({
 open: false,
 id: null,
 name: null
 })
 const [resetPasswordLoading, setResetPasswordLoading] = useState(false)

 // Multi-select and Notification state
 const [selectedStudents, setSelectedStudents] = useState<string[]>([])
 const [isNotificationDialogOpen, setIsNotificationDialogOpen] = useState(false)
 const [notificationData, setNotificationData] = useState({
 title:"",
 message:"",
 type:"info" as"info" |"warning" |"success" |"urgent",
 sendEmail: true
 })
 const [sendingNotification, setSendingNotification] = useState(false)

 // Locks Management state
 const [manageLocksOpen, setManageLocksOpen] = useState(false)
 const [lockingAction, setLockingAction] = useState<string | null>(null)

 // Portfolio View State
 const [portfolioOpen, setPortfolioOpen] = useState(false)

 const isCreateFormDirty = formData.email !=="";
 const isEditFormDirty = true; // Simplified for this context

 useEffect(() => {
 fetchStudents()
 }, [])

 useEffect(() => {
   if (!ablyClient) return
   const activityChannel = ablyClient.channels.get("admin-activity")
   const updatesChannel = ablyClient.channels.get("admin_updates")
   const onLiveStudentUpdate = () => {
     void fetchStudents(true)
   }
   activityChannel.subscribe("student-update", onLiveStudentUpdate)
   updatesChannel.subscribe("students_updated", onLiveStudentUpdate)
   return () => {
     activityChannel.unsubscribe("student-update", onLiveStudentUpdate)
     updatesChannel.unsubscribe("students_updated", onLiveStudentUpdate)
   }
 }, [ablyClient])

 const fetchStudents = async (silent = false) => {
 try {
 if (!silent) setLoading(true)
 const data = await api.get('/students', { fresh: silent })
 setStudents(data)
 } catch (error) {
 console.error("Failed to fetch students:", error)
 toast({
 title:"Error",
 description:"Failed to load student records.",
 variant:"destructive"
 })
 } finally {
 setLoading(false)
 }
 }

 const handleImportStudents = async (e: React.FormEvent) => {
 e.preventDefault()
 if (!importFile) return

 try {
 setImportLoading(true)
 setImportProgress({ step: 'Uploading', progress: 10, details: 'Sending file to server...' })

 const formData = new FormData()
 formData.append('file', importFile)

 const response: any = await api.post('/students/bulk-import', formData)
    setImportResults(response.results || null)
    setImportProgress({ step: 'Completed', progress: 100, details: 'Students imported successfully' })
    fetchStudents()
    toast({
      title: 'Import Processed',
      description: response.results ? `Imported ${response.results.success} students. Failed: ${response.results.failed}.` : response.message || 'Students imported successfully.',
    })
 } catch (error: any) {
 toast({
 title:"Import Failed",
 description: error.message ||"An error occurred during import.",
 variant:"destructive"
 })
 } finally {
 setImportLoading(false)
 }
 }

  const handleDownloadTemplate = () => {
    const sampleRows = [
      {
        email: "student1@glbitm.ac.in",
      },
      {
        email: "student2@glbitm.ac.in",
      },
      {
        email: "student3@glbitm.ac.in",
      }
    ]
    exportToCSV(sampleRows, "student_email_import_template", [
      { key: "email", label: "Email" },
    ])
  }

  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault()

    const cleanEmail = formData.email.trim().toLowerCase()
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(cleanEmail)) {
      toast({
        title: "Invalid Email",
        description: "Please enter a valid student email address.",
        variant: "destructive"
      })
      return
    }

    try {
      setCreateLoading(true)
      await api.post('/students', { email: cleanEmail })
      toast({ title: "Success", description: "Student account created and induction credentials generated." })
      setCreateOpen(false)
      setFormData({
        email: "",
      })
      fetchStudents()
    } catch (error: any) {
      toast({ title: "Error", description: error.message || "Failed to create student", variant: "destructive" })
    } finally {
      setCreateLoading(false)
    }
  }

  const handleToggleProfileLock = async (id: string, name: string, currentStatus: boolean) => {
 const newStatus = !currentStatus;
 const action = newStatus ?"Locked" :"Unlocked";
 setLockingAction(`profile-${id}`);

 try {
 await api.put(`/students/${id}`, { isProfileLocked: newStatus })
 toast({ title:"Success", description: `${action} profile for ${name}.` })
 fetchStudents()
 } catch (error: any) {
 toast({ title:"Error", description: error.message || `Failed to ${action.toLowerCase()} profile`, variant:"destructive" })
 } finally {
 setLockingAction(null);
 }
 }

 const handleLockSection = async (section: string) => {
 if (!editingStudentId) return;
 setLockingAction(`section-${section}`);
 try {
 await api.post(`/students/${editingStudentId}/lock-section`, { section });
 await fetchStudents();
 toast({ title:"Success", description: `${section} section locked.` });
 } catch (error: any) {
 toast({ title:"Error", description: error.message ||"Failed to lock", variant:"destructive" });
 } finally {
 setLockingAction(null);
 }
 }

 const handleUnlockSection = async (section: string) => {
 if (!editingStudentId) return;
 setLockingAction(`section-${section}`);
 try {
 await api.post(`/students/${editingStudentId}/unlock-section`, { section });
 await fetchStudents();
 toast({ title:"Success", description: `${section} section unlocked.` });
 } catch (error: any) {
 toast({ title:"Error", description: error.message ||"Failed to unlock", variant:"destructive" });
 } finally {
 setLockingAction(null);
 }
 }

 const handleUnlockSemester = async (semester: number) => {
 if (!editingStudentId) return;
 setLockingAction(`sem-${semester}`);
 try {
 await api.post(`/students/${editingStudentId}/unlock-semester`, { semester });
 await fetchStudents();
 toast({ title:"Success", description: `Semester ${semester} unlocked.` });
 } catch (error: any) {
 toast({ title:"Error", description: error.message ||"Failed to unlock", variant:"destructive" });
 } finally {
 setLockingAction(null);
 }
 }

 const handleLockSemester = async (semester: number) => {
 if (!editingStudentId) return;
 setLockingAction(`sem-${semester}`);
 try {
 await api.post(`/students/${editingStudentId}/lock-semester`, { semester });
 await fetchStudents();
 toast({ title:"Success", description: `Semester ${semester} locked.` });
 } catch (error: any) {
 toast({ title:"Error", description: error.message ||"Failed to lock", variant:"destructive" });
 } finally {
 setLockingAction(null);
 }
 }

 const handleResetPassword = (id: string, name: string) => {
 setResetPasswordConfirmation({ open: true, id, name })
 }

 const confirmResetPassword = async () => {
 if (!resetPasswordConfirmation.id) return
 setResetPasswordLoading(true)
 try {
 await api.post(`/students/${resetPasswordConfirmation.id}/reset-password`, {})
 toast({ title:"Success", description: `Password reset and sent to ${resetPasswordConfirmation.name}.` })
 setResetPasswordConfirmation({ open: false, id: null, name: null })
 } catch (error: any) {
 toast({ title:"Error", description: error.message ||"Failed to reset password", variant:"destructive" })
 } finally {
 setResetPasswordLoading(false)
 }
 }

 const handleDeleteClick = (id: string, name: string, admissionId: string) => {
 setDeleteConfirmation({ open: true, id, name, admissionId })
 }

 const confirmDeleteStudent = async () => {
 if (!deleteConfirmation.id) return
 setDeleteLoading(true)
 try {
 await api.delete(`/students/${deleteConfirmation.id}`)
 toast({ title:"Success", description:"Student deleted successfully" })
 fetchStudents()
 setDeleteConfirmation({ open: false, id: null, name: null, admissionId: null })
 } catch (error: any) {
 toast({ title:"Error", description: error.message ||"Failed to delete student", variant:"destructive" })
 } finally {
 setDeleteLoading(false)
 }
 }

 const STUDENT_COLUMNS = [
 { key:"admissionId", label:"Student ID" },
 { key:"name", label:"Name" },
 { key:"branch", label:"Branch" },
 { key:"year", label:"Year" },
 { key:"cgpa", label:"CGPA" },
 { key:"personalEmail", label:"Email" }
 ]

  const filterStats = useMemo(() => {
    const total = students.length
    const eligible = students.filter(s => (s.cgpa || 0) >= 7.0).length
    const star = students.filter(s => (s.cgpa || 0) >= 8.5).length
    const backlogs = students.filter(s => (s.semesterResults || []).some((sr: any) => (parseInt(sr.backlogs) || 0) > 0)).length
    const placed = students.filter(s => (s.applications || []).some((a: any) => ["offered", "placed", "OFFERED", "PLACED", "ACCEPTED", "accepted"].includes(a.status))).length
    const locked = students.filter(s => s.isProfileLocked === true).length

    return { total, eligible, star, backlogs, placed, locked }
  }, [students])

  const processedStudents = useMemo(() => {
    let result = students.filter(student => {
      const studentEmail = student.user?.email || student.personalEmail || ""
      const matchesSearch =
        (student.name || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (student.admissionId || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (student.rollNo || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        studentEmail.toLowerCase().includes(searchQuery.toLowerCase())

      const matchesBranch = branchFilter === "all" || student.branch === branchFilter
      const matchesSemester = semesterFilter === "all" || student.currentSemester?.toString() === semesterFilter
      const matchesYear = yearFilter === "all" || student.year === yearFilter || student.year?.toString() === yearFilter

      const totalBacklogs = (student.semesterResults || []).reduce((acc: number, s: any) => acc + (parseInt(s.backlogs) || 0), 0)
      const isPlaced = (student.applications || []).some((a: any) => ["offered", "placed", "OFFERED", "PLACED", "ACCEPTED", "accepted"].includes(a.status))

      let matchesStatus = true
      if (statusFilter === "eligible") {
        matchesStatus = (student.cgpa || 0) >= 7.0
      } else if (statusFilter === "star") {
        matchesStatus = (student.cgpa || 0) >= 8.5
      } else if (statusFilter === "needs-attention") {
        matchesStatus = (student.cgpa || 0) < 7.0
      } else if (statusFilter === "has-backlogs") {
        matchesStatus = totalBacklogs > 0
      } else if (statusFilter === "no-backlogs") {
        matchesStatus = totalBacklogs === 0
      } else if (statusFilter === "placed") {
        matchesStatus = isPlaced
      } else if (statusFilter === "unplaced") {
        matchesStatus = !isPlaced
      } else if (statusFilter === "active") {
        matchesStatus = !student.isAlumni
      } else if (statusFilter === "alumni") {
        matchesStatus = Boolean(student.isAlumni)
      }

      const matchesLock =
        lockFilter === "all" ||
        (lockFilter === "locked" ? student.isProfileLocked === true : student.isProfileLocked !== true)

      // 1. Exact CGPA Range Filter
      const studentCgpa = student.cgpa !== null && student.cgpa !== undefined ? Number(student.cgpa) : null
      let matchesCgpaRange = true
      if (cgpaMin !== "" && !isNaN(Number(cgpaMin))) {
        matchesCgpaRange = matchesCgpaRange && studentCgpa !== null && studentCgpa >= Number(cgpaMin)
      }
      if (cgpaMax !== "" && !isNaN(Number(cgpaMax))) {
        matchesCgpaRange = matchesCgpaRange && studentCgpa !== null && studentCgpa <= Number(cgpaMax)
      }

      // 2. Attendance Filter
      let matchesAttendance = true
      if (attendanceMin !== "" && !isNaN(Number(attendanceMin))) {
        const studentAtt = student.attendancePercentage !== null && student.attendancePercentage !== undefined ? Number(student.attendancePercentage) : null
        matchesAttendance = studentAtt !== null && studentAtt >= Number(attendanceMin)
      }

      // 3. Schooling Filter (10th & 12th)
      let matchesSchooling = true
      if (class10Min !== "" && !isNaN(Number(class10Min))) {
        const s10 = student.class10Percentage !== null && student.class10Percentage !== undefined ? Number(student.class10Percentage) : null
        matchesSchooling = matchesSchooling && s10 !== null && s10 >= Number(class10Min)
      }
      if (class12Min !== "" && !isNaN(Number(class12Min))) {
        const s12 = student.class12Percentage !== null && student.class12Percentage !== undefined 
          ? Number(student.class12Percentage) 
          : (student.diplomaPercentage !== null && student.diplomaPercentage !== undefined ? Number(student.diplomaPercentage) : null)
        matchesSchooling = matchesSchooling && s12 !== null && s12 >= Number(class12Min)
      }

      // 4. Online Coding Profiles Presence
      let matchesProfiles = true
      if (profilePresence === "has_leetcode") {
        matchesProfiles = !!student.leetcodeId
      } else if (profilePresence === "has_github") {
        matchesProfiles = !!student.githubId
      } else if (profilePresence === "has_linkedin") {
        matchesProfiles = !!student.linkedinId
      } else if (profilePresence === "has_resume") {
        matchesProfiles = !!student.resumeLink
      } else if (profilePresence === "has_all") {
        matchesProfiles = !!(student.leetcodeId && student.githubId && student.linkedinId && student.resumeLink)
      }

      // 5. Gender Filter
      const matchesGender = genderFilter === "all" || student.gender?.toLowerCase() === genderFilter.toLowerCase()

      return (
        matchesSearch &&
        matchesBranch &&
        matchesSemester &&
        matchesYear &&
        matchesStatus &&
        matchesLock &&
        matchesCgpaRange &&
        matchesAttendance &&
        matchesSchooling &&
        matchesProfiles &&
        matchesGender
      )
    })

    // Sorting logic
    result.sort((a, b) => {
      switch (sortBy) {
        case "name-asc":
          return (a.name || "").localeCompare(b.name || "")
        case "name-desc":
          return (b.name || "").localeCompare(a.name || "")
        case "admissionId-asc":
          return (a.admissionId || "").localeCompare(b.admissionId || "")
        case "admissionId-desc":
          return (b.admissionId || "").localeCompare(a.admissionId || "")
        case "cgpa-desc":
          return (b.cgpa || 0) - (a.cgpa || 0)
        case "cgpa-asc":
          return (a.cgpa || 0) - (b.cgpa || 0)
        default:
          return 0
      }
    })

    return result
  }, [
    students,
    searchQuery,
    branchFilter,
    semesterFilter,
    yearFilter,
    statusFilter,
    lockFilter,
    cgpaMin,
    cgpaMax,
    attendanceMin,
    class10Min,
    class12Min,
    profilePresence,
    genderFilter,
    sortBy
  ])

  const ALL_EXTRA_FILTERS = [
    { id: "cgpaRange", title: "Exact CGPA Range (Min / Max)", icon: <Award className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" /> },
    { id: "attendance", title: "Minimum Attendance %", icon: <Calendar className="h-3.5 w-3.5 text-brown-800 dark:text-amber-400" /> },
    { id: "schooling", title: "10th & 12th Board Cutoffs (%)", icon: <GraduationCap className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" /> },
    { id: "profiles", title: "Coding Profiles & Portfolio Presence", icon: <Code className="h-3.5 w-3.5 text-brown-700 dark:text-amber-400" /> },
    { id: "gender", title: "Student Gender", icon: <User className="h-3.5 w-3.5 text-rose-500" /> },
  ]

  const availableExtraFilters = useMemo(() => {
    return ALL_EXTRA_FILTERS.filter(f => !activeExtraFilters.includes(f.id))
  }, [activeExtraFilters])

  const extraFiltersConfig = useMemo(() => {
    const list: any[] = []

    if (activeExtraFilters.includes("cgpaRange")) {
      list.push({
        id: "cgpaRange",
        title: "Exact CGPA Range",
        icon: <Award className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" />,
        isActive: cgpaMin !== "" || cgpaMax !== "",
        onReset: () => {
          setCgpaMin("")
          setCgpaMax("")
        },
        onRemove: () => {
          setActiveExtraFilters(prev => prev.filter(id => id !== "cgpaRange"))
          setCgpaMin("")
          setCgpaMax("")
        },
        render: () => (
          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-bold text-muted-foreground">Min CGPA (0-10)</span>
              <Input
                type="number"
                step="0.1"
                min="0"
                max="10"
                placeholder="e.g. 7.5"
                value={cgpaMin}
                onChange={e => setCgpaMin(e.target.value)}
                className="h-8.5 text-xs font-mono"
              />
            </div>
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-bold text-muted-foreground">Max CGPA (0-10)</span>
              <Input
                type="number"
                step="0.1"
                min="0"
                max="10"
                placeholder="e.g. 10.0"
                value={cgpaMax}
                onChange={e => setCgpaMax(e.target.value)}
                className="h-8.5 text-xs font-mono"
              />
            </div>
          </div>
        )
      })
    }

    if (activeExtraFilters.includes("attendance")) {
      list.push({
        id: "attendance",
        title: "Minimum Attendance Percentage",
        icon: <Calendar className="h-3.5 w-3.5 text-brown-800 dark:text-amber-400" />,
        isActive: attendanceMin !== "",
        onReset: () => setAttendanceMin(""),
        onRemove: () => {
          setActiveExtraFilters(prev => prev.filter(id => id !== "attendance"))
          setAttendanceMin("")
        },
        render: () => (
          <div className="space-y-1">
            <span className="text-[10px] uppercase font-bold text-muted-foreground">Threshold (%)</span>
            <Input
              type="number"
              step="1"
              min="0"
              max="100"
              placeholder="e.g. 75 (%)"
              value={attendanceMin}
              onChange={e => setAttendanceMin(e.target.value)}
              className="h-8.5 text-xs font-mono"
            />
          </div>
        )
      })
    }

    if (activeExtraFilters.includes("schooling")) {
      list.push({
        id: "schooling",
        title: "Schooling Cutoffs (10th & 12th %)",
        icon: <GraduationCap className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" />,
        isActive: class10Min !== "" || class12Min !== "",
        onReset: () => {
          setClass10Min("")
          setClass12Min("")
        },
        onRemove: () => {
          setActiveExtraFilters(prev => prev.filter(id => id !== "schooling"))
          setClass10Min("")
          setClass12Min("")
        },
        render: () => (
          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-bold text-muted-foreground">Min 10th %</span>
              <Input
                type="number"
                step="1"
                min="0"
                max="100"
                placeholder="e.g. 60"
                value={class10Min}
                onChange={e => setClass10Min(e.target.value)}
                className="h-8.5 text-xs font-mono"
              />
            </div>
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-bold text-muted-foreground">Min 12th / Dip %</span>
              <Input
                type="number"
                step="1"
                min="0"
                max="100"
                placeholder="e.g. 60"
                value={class12Min}
                onChange={e => setClass12Min(e.target.value)}
                className="h-8.5 text-xs font-mono"
              />
            </div>
          </div>
        )
      })
    }

    if (activeExtraFilters.includes("profiles")) {
      list.push({
        id: "profiles",
        title: "Coding Profiles & Portfolio",
        icon: <Code className="h-3.5 w-3.5 text-brown-700 dark:text-amber-400" />,
        isActive: profilePresence !== "all",
        onReset: () => setProfilePresence("all"),
        onRemove: () => {
          setActiveExtraFilters(prev => prev.filter(id => id !== "profiles"))
          setProfilePresence("all")
        },
        render: () => (
          <Select value={profilePresence} onValueChange={setProfilePresence}>
            <SelectTrigger className="h-8.5 text-xs">
              <SelectValue placeholder="Select requirement" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all" className="text-xs">Any (No Requirement)</SelectItem>
              <SelectItem value="has_leetcode" className="text-xs">Must have LeetCode</SelectItem>
              <SelectItem value="has_github" className="text-xs">Must have GitHub</SelectItem>
              <SelectItem value="has_linkedin" className="text-xs">Must have LinkedIn</SelectItem>
              <SelectItem value="has_resume" className="text-xs">Must have Resume PDF</SelectItem>
              <SelectItem value="has_all" className="text-xs">Has Complete Profiles (All 4)</SelectItem>
            </SelectContent>
          </Select>
        )
      })
    }

    if (activeExtraFilters.includes("gender")) {
      list.push({
        id: "gender",
        title: "Student Gender",
        icon: <User className="h-3.5 w-3.5 text-rose-500" />,
        isActive: genderFilter !== "all",
        onReset: () => setGenderFilter("all"),
        onRemove: () => {
          setActiveExtraFilters(prev => prev.filter(id => id !== "gender"))
          setGenderFilter("all")
        },
        render: () => (
          <Select value={genderFilter} onValueChange={setGenderFilter}>
            <SelectTrigger className="h-8.5 text-xs">
              <SelectValue placeholder="Select Gender" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all" className="text-xs">All Genders</SelectItem>
              <SelectItem value="Male" className="text-xs">Male</SelectItem>
              <SelectItem value="Female" className="text-xs">Female</SelectItem>
              <SelectItem value="Other" className="text-xs">Other</SelectItem>
            </SelectContent>
          </Select>
        )
      })
    }

    return list
  }, [activeExtraFilters, cgpaMin, cgpaMax, attendanceMin, class10Min, class12Min, profilePresence, genderFilter])

  const extraBadges = useMemo(() => {
    const badges: any[] = []
    if (cgpaMin || cgpaMax) {
      badges.push({
        id: "cgpaRange",
        title: "CGPA",
        label: `${cgpaMin || '0'} - ${cgpaMax || '10'}`,
        onRemove: () => {
          setCgpaMin("")
          setCgpaMax("")
        }
      })
    }
    if (attendanceMin) {
      badges.push({
        id: "attendance",
        title: "Attendance",
        label: `≥ ${attendanceMin}%`,
        onRemove: () => setAttendanceMin("")
      })
    }
    if (class10Min || class12Min) {
      badges.push({
        id: "schooling",
        title: "Schooling",
        label: `10th ≥ ${class10Min || '0'}%, 12th ≥ ${class12Min || '0'}%`,
        onRemove: () => {
          setClass10Min("")
          setClass12Min("")
        }
      })
    }
    if (profilePresence !== "all") {
      const labels: Record<string, string> = {
        has_leetcode: "Has LeetCode",
        has_github: "Has GitHub",
        has_linkedin: "Has LinkedIn",
        has_resume: "Has Resume",
        has_all: "Has All Profiles"
      }
      badges.push({
        id: "profiles",
        title: "Profiles",
        label: labels[profilePresence] || profilePresence,
        onRemove: () => setProfilePresence("all")
      })
    }
    if (genderFilter !== "all") {
      badges.push({
        id: "gender",
        title: "Gender",
        label: genderFilter,
        onRemove: () => setGenderFilter("all")
      })
    }
    return badges
  }, [cgpaMin, cgpaMax, attendanceMin, class10Min, class12Min, profilePresence, genderFilter])

  const rowsPerPage = itemsPerPage === "all" ? processedStudents.length || 1 : itemsPerPage
  const totalPages = Math.ceil(processedStudents.length / rowsPerPage)
  const paginatedStudents = processedStudents.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage)

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manage Students"
        action={
          <div className="flex items-center gap-2">
            {canUpdateStudent && (
              <>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 gap-1.5 px-2.5 text-xs font-medium border-border/80 bg-card text-foreground cursor-pointer"
                    >
                      Actions
                      <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    <DropdownMenuItem
                      onClick={() => setBulkLockOpen(true)}
                      className="cursor-pointer gap-2 text-xs font-medium"
                    >
                      <Lock className="h-3.5 w-3.5 text-muted-foreground" />
                      Section Locks
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => setPromoteOpen(true)}
                      className="cursor-pointer gap-2 text-xs font-medium"
                    >
                      <GraduationCap className="h-3.5 w-3.5 text-muted-foreground" />
                      Promote Cohort
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                <PromoteStudentsDialog
                  branches={BRANCHES}
                  onSuccess={fetchStudents}
                  open={promoteOpen}
                  onOpenChange={setPromoteOpen}
                  hideTrigger
                />
              </>
            )}
            <Dialog
              open={createOpen}
              onOpenChange={(open) => {
                setCreateOpen(open)
                if (!open) {
                  setImportResults(null)
                  setImportFile(null)
                  setImportProgress({ step: '', progress: 0, details: '' })
                }
              }}
            >
              {canCreateStudent && (
                <DialogTrigger asChild>
                  <Button size="sm" className="h-8 px-3 text-xs font-semibold shadow-sm shadow-primary/20">
                    <Plus className="mr-1.5 h-3.5 w-3.5" /> Add Students
                  </Button>
                </DialogTrigger>
              )}
              <DialogContent className="max-w-[calc(100vw-2rem)] md:max-w-2xl max-h-[90vh] overflow-y-auto p-0 gap-0 border-border/80 shadow-xl overflow-hidden">
                <DialogHeader className="p-6 pb-4 border-b border-border/50 bg-muted/20">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-sm bg-brown-800/10 text-brown-800 border border-brown-800/20 shrink-0">
                      <UserPlus className="h-5 w-5" />
                    </div>
                    <div>
                      <DialogTitle className="text-xl font-bold font-display text-foreground">
                        Add Students
                      </DialogTitle>
                      <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                        Add a single student by email or bulk import from a CSV or Excel file.
                      </DialogDescription>
                    </div>
                  </div>
                </DialogHeader>
                <Tabs value={createTab} onValueChange={setCreateTab} className="w-full p-6 space-y-5">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="single">Single Student</TabsTrigger>
                    <TabsTrigger value="bulk">Bulk Import</TabsTrigger>
                  </TabsList>
                  
                  <TabsContent value="single">
                    <form onSubmit={handleCreateStudent} className="space-y-4 pt-4">
                      <div className="p-4 rounded-lg bg-card border border-border/80 shadow-xs space-y-3">
                        <div className="space-y-1">
                          <Label htmlFor="create-email" className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                            <Mail className="h-3.5 w-3.5 text-brown-800 dark:text-amber-400" /> Student Email Address <span className="text-rose-500">*</span>
                          </Label>
                          <p className="text-[11px] text-muted-foreground">
                            Enter the student&apos;s institute or personal email. An account will be initialized and induction invite credentials will be generated and dispatched automatically.
                          </p>
                        </div>

                        <div className="space-y-1.5">
                          <Input
                            id="create-email"
                            type="email"
                            placeholder="e.g. student@glbitm.ac.in"
                            value={formData.email}
                            onChange={e => setFormData({ ...formData, email: e.target.value })}
                            required
                            autoFocus
                            className="h-10 text-sm"
                          />
                        </div>
                      </div>

                      <DialogFooter className="pt-4 border-t border-border/50 flex items-center justify-end gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setCreateOpen(false)}
                          disabled={createLoading}
                          className="cursor-pointer"
                        >
                          Cancel
                        </Button>
                        <Button
                          type="submit"
                          disabled={createLoading || !formData.email.trim()}
                          className="min-w-[140px] font-semibold cursor-pointer"
                        >
                          {createLoading ? (
                            <span className="flex items-center gap-2">
                              <Loader2 className="h-4 w-4 animate-spin" /> Adding Student...
                            </span>
                          ) : (
                            <span className="flex items-center gap-2">
                              <UserPlus className="h-4 w-4" /> Add Student
                            </span>
                          )}
                        </Button>
                      </DialogFooter>
                    </form>
                  </TabsContent>
                  
                  <TabsContent value="bulk">
                    {importResults ? (
                      <div className="space-y-4 pt-4">
                        <div className="rounded-md bg-muted p-4 space-y-3 border">
                          <div className="flex flex-wrap gap-4 items-center justify-between">
                            <div className="space-y-1">
                              <p className="text-sm font-medium leading-none">Successful Imports</p>
                              <p className="text-2xl font-bold text-success">{importResults.success}</p>
                            </div>
                            <div className="space-y-1">
                              <p className="text-sm font-medium leading-none">Invites Queued</p>
                              <p className="text-2xl font-bold text-foreground">{importResults.emailsQueued ?? importResults.success}</p>
                            </div>
                            <div className="space-y-1">
                              <p className="text-sm font-medium leading-none">Failed Rows</p>
                              <p className="text-2xl font-bold text-destructive">{importResults.failed}</p>
                            </div>
                          </div>
                          {importResults.emailWarning && (
                            <div className="rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
                              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                              <span>{importResults.emailWarning}</span>
                            </div>
                          )}
                          {importResults.errors && importResults.errors.length > 0 && (
                            <div className="mt-4 border-t pt-4">
                              <p className="text-sm font-bold mb-2 flex items-center gap-2"><AlertCircle className="h-4 w-4 text-destructive" /> Error Details</p>
                              <ScrollArea className="h-[200px] w-full rounded-md border p-4 bg-background">
                                <ul className="list-disc pl-4 space-y-1 text-sm text-muted-foreground">
                                  {importResults.errors.map((err: string, i: number) => (
                                    <li key={i}>{err}</li>
                                  ))}
                                </ul>
                              </ScrollArea>
                            </div>
                          )}
                        </div>
                        <DialogFooter>
                          <Button onClick={() => { setCreateOpen(false); setImportResults(null); setImportFile(null); }} className="w-full sm:w-auto">
                            Done
                          </Button>
                        </DialogFooter>
                      </div>
                    ) : (
                      <form onSubmit={handleImportStudents} className="space-y-4 pt-4">
                        <div className="flex items-center justify-between p-3 rounded-md bg-muted/40 border border-border/80 text-xs">
                          <div className="space-y-0.5">
                            <span className="font-semibold text-foreground">Need the Excel (.xlsx) template?</span>
                            <p className="text-[11px] text-muted-foreground">Only student email IDs are required in the file.</p>
                          </div>
                          <Button type="button" variant="outline" size="sm" onClick={handleDownloadTemplate} className="h-8 gap-1.5 font-semibold text-xs shrink-0">
                            <Download className="h-3.5 w-3.5" /> Download Template
                          </Button>
                        </div>
                        <div className="grid gap-4 py-2">
                          <div className="grid gap-2">
                            <Label htmlFor="file">Select File (CSV, XLSX, or XLS)</Label>
                            <Input id="file" type="file" accept=".xlsx,.xls,.csv" onChange={(e) => setImportFile(e.target.files?.[0] || null)} />
                            <p className="text-[11px] text-muted-foreground">
                              Only student email IDs are needed — each student receives a password-setup link and fills in their own profile. For free Gmail SMTP / QStash, keep batches around 150–200 emails (up to 500 with Google Workspace).
                            </p>
                          </div>
                        </div>
                        <DialogFooter>
                          <Button type="submit" disabled={importLoading || !importFile} className="w-full sm:w-auto">
                            {importLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Uploading...</> : "Import Students"}
                          </Button>
                        </DialogFooter>
                      </form>
                    )}
                  </TabsContent>
                </Tabs>
              </DialogContent>
            </Dialog>
          </div>
        }
      />

      {selectedStudents.length > 0 && (
        <div className="flex items-center justify-between rounded-md border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs font-semibold text-amber-900 animate-fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-amber-600" />
            <span>{selectedStudents.length} student{selectedStudents.length > 1 ? "s" : ""} selected</span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                const selectedData = students.filter((s) => selectedStudents.includes(s.id))
                exportToCSV(selectedData, "selected_students", STUDENT_COLUMNS)
              }}
              className="h-7 text-xs font-bold gap-1 bg-white text-brown-900 border-amber-500/30 hover:bg-amber-50"
            >
              <Download className="h-3.5 w-3.5" /> Export Selected
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setSelectedStudents([])}
              className="h-7 text-xs font-bold text-muted-foreground hover:text-foreground"
            >
              Deselect All
            </Button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        <DataTableToolbar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          searchPlaceholder="Search name, ID, roll no or email..."
          filterTitle="Student Filters"
          filterDescription="Filter by semester, year, standing, and lock state."
          exportLabel="Export XLSX"
          inlineFacets={[
            {
              id: "branch",
              title: "Branch",
              options: [
                { label: "All Branches", value: "all" },
                ...BRANCHES.map((b) => ({ label: b, value: b })),
              ],
              value: branchFilter,
              onChange: setBranchFilter,
            },
          ]}
          facets={[
            {
              id: "semester",
              title: "Current Semester",
              options: [
                { label: "All Semesters", value: "all" },
                ...getSemesterOptions().map((s) => ({ label: `Semester ${s}`, value: s.toString() })),
              ],
              value: semesterFilter,
              onChange: setSemesterFilter,
            },
            {
              id: "year",
              title: "Graduation Year",
              options: [
                { label: "All Years", value: "all" },
                ...getYearOptions().map((y) => ({ label: `Year ${y}`, value: y })),
              ],
              value: yearFilter,
              onChange: setYearFilter,
            },
            {
              id: "status",
              title: "Academic & Placement",
              options: [
                { label: "All Status", value: "all" },
                { label: "Eligible (≥ 7.0 CGPA)", value: "eligible" },
                { label: "Star Performers (≥ 8.5 CGPA)", value: "star" },
                { label: "Needs Attention (< 7.0 CGPA)", value: "needs-attention" },
                { label: "Active Backlogs (> 0)", value: "has-backlogs" },
                { label: "Clean Record (0 Backlogs)", value: "no-backlogs" },
                { label: "Placed / Offered", value: "placed" },
                { label: "Unplaced", value: "unplaced" },
              ],
              value: statusFilter,
              onChange: setStatusFilter,
            },
            {
              id: "lock",
              title: "Profile Lock State",
              options: [
                { label: "All Profiles", value: "all" },
                { label: "Locked Profiles", value: "locked" },
                { label: "Unlocked Profiles", value: "unlocked" },
              ],
              value: lockFilter,
              onChange: setLockFilter,
            },
          ]}
          extraFilters={extraFiltersConfig}
          availableExtraFilters={availableExtraFilters}
          onAddExtraFilter={(id) => setActiveExtraFilters(prev => [...prev, id])}
          extraBadges={extraBadges}
          sortOptions={[
            { label: "Name (A-Z)", value: "name-asc" },
            { label: "Name (Z-A)", value: "name-desc" },
            { label: "Student ID (Asc)", value: "admissionId-asc" },
            { label: "Student ID (Desc)", value: "admissionId-desc" },
            { label: "CGPA (High-Low)", value: "cgpa-desc" },
            { label: "CGPA (Low-High)", value: "cgpa-asc" }
          ]}
          selectedSort={sortBy}
          onSortChange={setSortBy}
          onExport={() => exportToCSV(processedStudents, "students_records", STUDENT_COLUMNS)}
          onClear={() => {
            setSearchQuery("")
            setBranchFilter("all")
            setSemesterFilter("all")
            setYearFilter("all")
            setStatusFilter("all")
            setLockFilter("all")
            setActiveExtraFilters([])
            setCgpaMin("")
            setCgpaMax("")
            setAttendanceMin("")
            setClass10Min("")
            setClass12Min("")
            setProfilePresence("all")
            setGenderFilter("all")
            setSortBy("name-asc")
            setSelectedStudents([])
          }}
        />

        {/* Quick Filter Presets Bar */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => { setStatusFilter("all"); setLockFilter("all"); }}
            className={cn(
              "px-2.5 py-1 text-[11px] font-semibold rounded-full border transition-colors flex items-center gap-1 cursor-pointer",
              statusFilter === "all" && lockFilter === "all"
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-card text-muted-foreground border-border/80 hover:bg-muted hover:text-foreground"
            )}
          >
            All <span className="opacity-75 font-mono">({filterStats.total})</span>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter(statusFilter === "eligible" ? "all" : "eligible")}
            className={cn(
              "px-2.5 py-1 text-[11px] font-semibold rounded-full border transition-colors flex items-center gap-1 cursor-pointer",
              statusFilter === "eligible"
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-card text-muted-foreground border-border/80 hover:bg-muted hover:text-foreground"
            )}
          >
            Eligible ≥7.0 <span className="opacity-75 font-mono">({filterStats.eligible})</span>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter(statusFilter === "star" ? "all" : "star")}
            className={cn(
              "px-2.5 py-1 text-[11px] font-semibold rounded-full border transition-colors flex items-center gap-1 cursor-pointer",
              statusFilter === "star"
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-card text-muted-foreground border-border/80 hover:bg-muted hover:text-foreground"
            )}
          >
            Star ≥8.5 <span className="opacity-75 font-mono">({filterStats.star})</span>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter(statusFilter === "has-backlogs" ? "all" : "has-backlogs")}
            className={cn(
              "px-2.5 py-1 text-[11px] font-semibold rounded-full border transition-colors flex items-center gap-1 cursor-pointer",
              statusFilter === "has-backlogs"
                ? "bg-destructive text-destructive-foreground border-destructive"
                : "bg-card text-muted-foreground border-border/80 hover:bg-muted hover:text-foreground"
            )}
          >
            Backlogs <span className="opacity-75 font-mono">({filterStats.backlogs})</span>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter(statusFilter === "placed" ? "all" : "placed")}
            className={cn(
              "px-2.5 py-1 text-[11px] font-semibold rounded-full border transition-colors flex items-center gap-1 cursor-pointer",
              statusFilter === "placed"
                ? "bg-success text-success-foreground border-success"
                : "bg-card text-muted-foreground border-border/80 hover:bg-muted hover:text-foreground"
            )}
          >
            Placed <span className="opacity-75 font-mono">({filterStats.placed})</span>
          </button>

          <button
            type="button"
            onClick={() => setLockFilter(lockFilter === "locked" ? "all" : "locked")}
            className={cn(
              "px-2.5 py-1 text-[11px] font-semibold rounded-full border transition-colors flex items-center gap-1 cursor-pointer",
              lockFilter === "locked"
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-card text-muted-foreground border-border/80 hover:bg-muted hover:text-foreground"
            )}
          >
            Locked <span className="opacity-75 font-mono">({filterStats.locked})</span>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter(statusFilter === "active" ? "all" : "active")}
            className={cn(
              "px-2.5 py-1 text-[11px] font-semibold rounded-full border transition-colors cursor-pointer",
              statusFilter === "active"
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-card text-muted-foreground border-border/80 hover:bg-muted hover:text-foreground"
            )}
          >
            Active
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter(statusFilter === "alumni" ? "all" : "alumni")}
            className={cn(
              "px-2.5 py-1 text-[11px] font-semibold rounded-full border transition-colors cursor-pointer",
              statusFilter === "alumni"
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-card text-muted-foreground border-border/80 hover:bg-muted hover:text-foreground"
            )}
          >
            Alumni
          </button>

          <div className="ml-auto text-xs text-muted-foreground font-medium flex items-center gap-1.5">
            Showing <strong className="text-foreground font-mono">{processedStudents.length}</strong> of <span className="font-mono">{students.length}</span> students
          </div>
        </div>
      </div>

      {loading ? (
        <LoadingTable rows={8} cols={7} />
      ) : (
        <div className="premium-muted overflow-hidden overflow-x-auto rounded-md border border-border/60 shadow-sm">
            <Table>
              <TableHeader>
                <TableRow className="bg-transparent hover:bg-transparent">
                  <TableHead className="w-[44px] px-3">
                    <input
                      type="checkbox"
                      checked={paginatedStudents.length > 0 && paginatedStudents.every(s => selectedStudents.includes(s.id))}
                      onChange={() => {
                        if (paginatedStudents.every(s => selectedStudents.includes(s.id))) {
                          setSelectedStudents(prev => prev.filter(id => !paginatedStudents.some(ps => ps.id === id)))
                        } else {
                          const newIds = paginatedStudents.map(s => s.id)
                          setSelectedStudents(prev => Array.from(new Set([...prev, ...newIds])))
                        }
                      }}
                      className="h-4 w-4 rounded border-border text-amber-500 focus:ring-amber-500 cursor-pointer"
                      aria-label="Select all rows"
                    />
                  </TableHead>
                  <TableHead className="w-[250px]">Student</TableHead>
                  <TableHead>Student ID</TableHead>
                  <TableHead>Branch</TableHead>
                  <TableHead>Year</TableHead>
                  <TableHead>CGPA</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedStudents.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-[400px]">
                      <EmptyState
                        icon={User}
                        title="No students found"
                        description="Try adjusting your search query or clear the active filters."
                        action={{
                          label: "Clear all filters",
                          onClick: () => {
                            setSearchQuery("")
                            setBranchFilter("all")
                            setYearFilter("all")
                            setStatusFilter("all")
                            setSortBy("name-asc")
                            setSelectedStudents([])
                          },
                          icon: Filter
                        }}
                      />
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedStudents.map((student) => (
                    <TableRow
                      key={student.id}
                      className={cn(
                        "group border-b border-border/40 hover:bg-muted/30 transition-colors cursor-pointer",
                        selectedStudents.includes(student.id) && "bg-amber-500/5"
                      )}
                      onDoubleClick={() => router.push(`/admin/students/${student.id}/profile`)}
                    >
                      <TableCell className="w-[44px] px-3" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={selectedStudents.includes(student.id)}
                          onChange={() => {
                            setSelectedStudents(prev =>
                              prev.includes(student.id) ? prev.filter(id => id !== student.id) : [...prev, student.id]
                            )
                          }}
                          className="h-4 w-4 rounded border-border text-amber-500 focus:ring-amber-500 cursor-pointer"
                          aria-label={`Select ${student.name || 'student'}`}
                        />
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-9 w-9 border border-brown-800/10 shadow-sm">
                            <AvatarImage src={getImageUrl(student.photoUrl)} />
                            <AvatarFallback className="bg-brown-800/5 text-brown-800 text-xs font-bold">
                              {getInitials(student.name || "Student")}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex flex-col">
                            <span className="font-semibold text-sm group-hover:text-brown-800 transition-colors">
                              {student.name || "N/A"}
                            </span>
                            <span className="text-[11px] text-muted-foreground">
                              {student.user?.email || student.personalEmail || "No email"}
                            </span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <code className="rounded bg-card-hover px-1.5 py-0.5 text-[11px] font-mono font-bold text-brown-800">
                          {student.admissionId || "N/A"}
                        </code>
                      </TableCell>
                      <TableCell className="text-xs font-medium">
                        {student.branch || "N/A"}
                      </TableCell>
                      <TableCell className="text-xs">
                        Year {student.year || "N/A"}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap items-center gap-1">
                          <Badge variant="secondary" className="font-bold text-[10px] bg-brown-800/5 text-brown-800 border-brown-800/10 uppercase tabular-nums">
                            {student.cgpa !== null && student.cgpa !== undefined && Number(student.cgpa) > 0 ? `${Number(student.cgpa).toFixed(2)} CGPA` : "N/A"}
                          </Badge>
                          {student.isDebarred && (
                            <Badge variant="outline" className="text-[9px] font-bold uppercase border-destructive/40 bg-destructive/10 text-destructive">
                              Debarred
                            </Badge>
                          )}
                          {student.isAlumni && (
                            <Badge variant="outline" className="text-[9px] font-bold uppercase border-brown-800/30 bg-brown-800/5 text-brown-800 dark:text-amber-400">
                              Alumni
                            </Badge>
                          )}
                          {student.isOptedOut && (
                            <Badge variant="outline" className="text-[9px] font-bold uppercase border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400">
                              Opted Out
                            </Badge>
                          )}
                          {(student.noShowCount || 0) > 0 && (
                            <Badge variant="outline" className="text-[9px] font-bold uppercase border-border text-muted-foreground">
                              {student.noShowCount} No-Show
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 transition-opacity">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-[180px]">
                            <DropdownMenuLabel className="text-[10px] uppercase tracking-widest text-muted-foreground font-black">Actions</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => { startNavigationProgress(); router.push(`/admin/students/${student.id}/profile`) }} className="text-xs font-bold gap-2 cursor-pointer">
                              <Eye className="h-3.5 w-3.5 text-brown-600" /> View Profile
                            </DropdownMenuItem>
                            {canUpdateStudent && (
                              <>
                                <DropdownMenuItem onClick={() => { setEditingStudentId(student.id); setEditOpen(true); }} className="text-xs font-bold gap-2 cursor-pointer">
                                  <Edit className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" /> Edit Record
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => { setEditingStudentId(student.id); setManageLocksOpen(true); }} className="text-xs font-bold gap-2 cursor-pointer">
                                  <Lock className="h-3.5 w-3.5 text-rose-500" /> Lock Management
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => { setPolicyStudent(student); setPolicyReason(student.debarReason || ""); setPolicyUntil(student.debarredUntil ? new Date(student.debarredUntil).toISOString().slice(0, 10) : ""); }} className="text-xs font-bold gap-2 cursor-pointer">
                                  <AlertTriangle className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" /> Placement Policy
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleResetPassword(student.id, student.name)} className="text-xs font-bold gap-2 cursor-pointer">
                                  <Send className="h-3.5 w-3.5 text-amber-700" /> Send Password
                                </DropdownMenuItem>
                              </>
                            )}
                            {canDeleteStudent && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={() => handleDeleteClick(student.id, student.name, student.admissionId)}
                                  className="text-xs font-bold gap-2 text-rose-500 focus:text-rose-500 cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" /> Delete Student
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>

          {/* Pagination */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border/60 bg-card/50 px-4 py-3">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest whitespace-nowrap">
                  Rows per page
                </span>
                <Select
                  value={itemsPerPage.toString()}
                  onValueChange={(value) => {
                    setItemsPerPage(value === "all" ? "all" : parseInt(value))
                    setCurrentPage(1)
                  }}
                >
                  <SelectTrigger className="h-8 w-[70px] bg-card text-xs font-bold border-border/60">
                    <SelectValue placeholder="8" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="8" className="text-xs font-bold">8</SelectItem>
                    <SelectItem value="10" className="text-xs font-bold">10</SelectItem>
                    <SelectItem value="20" className="text-xs font-bold">20</SelectItem>
                    <SelectItem value="50" className="text-xs font-bold">50</SelectItem>
                    <SelectItem value="100" className="text-xs font-bold">100</SelectItem>
                    <SelectItem value="all" className="text-xs font-bold">All</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest">
                {processedStudents.length} Students Total
              </p>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center gap-4">
                <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest">
                  Page {currentPage} of {totalPages}
                </p>
                <Pagination className="w-auto mx-0">
                  <PaginationContent>
                    <PaginationPrevious
                      href="#"
                      onClick={(e) => { e.preventDefault(); setCurrentPage(Math.max(1, currentPage - 1)) }}
                      className={currentPage === 1 ? "pointer-events-none opacity-50" : "cursor-pointer"}
                    />
                    <PaginationItem>
                      <PaginationNext
                        href="#"
                        onClick={(e) => { e.preventDefault(); setCurrentPage(Math.min(totalPages, currentPage + 1)) }}
                        className={currentPage === totalPages ? "pointer-events-none opacity-50" : "cursor-pointer"}
                      />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Edit Student Dialog */}
      <EditStudentDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        studentId={editingStudentId}
        onSuccess={() => {
          fetchStudents();
        }}
      />

      {/* Manage Locks Dialog */}
 <Dialog open={manageLocksOpen} onOpenChange={setManageLocksOpen}>
 <DialogContent className="sm:max-w-md max-h-[90dvh] overflow-y-auto p-0 gap-0 border-border/80 shadow-xl">
 <PrestigeDialogHeader
 icon={<ShieldAlert className="h-5 w-5" />}
 title="Profile Access Management"
 description="Control which sections of the profile a student can edit."
 />
 {(() => {
 const student = students.find(s => s.id === editingStudentId);
 if (!student) return null;

 return (
 <div className="p-6 space-y-5">
 <div className="space-y-3">
 <h4 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground px-1">Section Specific Controls</h4>
 {[
 { id: 'personal', label: 'Direct Contact Info', locked: student.isPersonalInfoLocked },
 { id: 'family', label: "Parents' Contact Details", locked: student.isFamilyInfoLocked },
 { id: 'address', label: 'Permanent Address', locked: student.isAddressInfoLocked }
 ].map(section => (
 <div key={section.id} className="flex items-center justify-between p-3 rounded-md border border-border/50 hover:bg-muted/30 transition-colors">
 <div className="flex items-center gap-3">
 <div className={`h-1.5 w-1.5 rounded-full ${section.locked ? 'bg-destructive' : 'bg-success'}`} />
 <span className="text-xs font-bold">{section.label}</span>
 </div>
 <Button
 size="sm"
 variant="ghost"
 className={`h-7 px-3 text-[10px] font-bold uppercase tracking-tight ${section.locked ? 'text-success' : 'text-destructive'}`}
 onClick={() => section.locked ? handleUnlockSection(section.id) : handleLockSection(section.id)}
 disabled={lockingAction === `section-${section.id}`}
 >
 {lockingAction === `section-${section.id}` ? <Loader2 className="h-3 w-3 animate-spin" /> : section.locked ?"Unlock" :"Lock"}
 </Button>
 </div>
 ))}
 </div>
 </div>
 );
 })()}
 </DialogContent>
 </Dialog >

 {/* Universal Bulk Section Locks Dialog */}
 <Dialog open={bulkLockOpen} onOpenChange={setBulkLockOpen}>
   <DialogContent className="max-w-md max-h-[90dvh] overflow-y-auto p-0 gap-0 border-border/80 shadow-xl">
     <DialogHeader className="p-6 pb-4 border-b border-border/50 bg-muted/20">
       <div className="flex items-center gap-3">
         <div className="flex h-10 w-10 items-center justify-center rounded-sm bg-brown-800/10 text-brown-800 border border-brown-800/20 shrink-0">
           <Lock className="h-5 w-5" />
         </div>
         <div>
           <DialogTitle className="text-lg font-bold font-display text-foreground">
             Universal Section Locks
           </DialogTitle>
           <DialogDescription className="text-xs text-muted-foreground mt-0.5">
             Lock or unlock a specific profile section for all active students at once.
           </DialogDescription>
         </div>
       </div>
     </DialogHeader>
     <div className="p-6 space-y-4">
       <div className="space-y-1.5">
         <Label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
           Target Batch Year
         </Label>
         <Select value={bulkLockYear} onValueChange={setBulkLockYear}>
           <SelectTrigger className="h-9 bg-card">
             <SelectValue placeholder="All Active Students" />
           </SelectTrigger>
           <SelectContent>
             <SelectItem value="all">All Active Students (Non-Alumni)</SelectItem>
             {getYearOptions().map((yr) => (
               <SelectItem key={yr} value={yr}>Batch {yr}</SelectItem>
             ))}
           </SelectContent>
         </Select>
       </div>

       <div className="space-y-2.5">
         {[
           { id: "personal" as const, label: "Direct Contact Info", desc: "Student mobile & personal email" },
           { id: "family" as const, label: "Parents' Contact Details", desc: "Father & mother occupation, mobile & email" },
           { id: "address" as const, label: "Permanent Address", desc: "Home / native address (Present stays editable)" },
         ].map((sec) => (
           <div key={sec.id} className="rounded-md border border-border/60 bg-muted/15 p-3 space-y-2.5">
             <div>
               <p className="text-xs font-bold text-foreground">{sec.label}</p>
               <p className="text-[11px] text-muted-foreground">{sec.desc}</p>
             </div>
             <div className="flex items-center gap-2">
               <Button
                 size="sm"
                 variant="outline"
                 disabled={!!bulkLocking}
                 onClick={() => handleBulkSectionLock(sec.id, false)}
                 className="h-8 flex-1 text-xs font-semibold gap-1.5 cursor-pointer"
               >
                 {bulkLocking === `${sec.id}-unlock` ? (
                   <Loader2 className="h-3.5 w-3.5 animate-spin" />
                 ) : (
                   <Unlock className="h-3.5 w-3.5 text-success" />
                 )}
                 Unlock All
               </Button>
               <Button
                 size="sm"
                 variant="destructive"
                 disabled={!!bulkLocking}
                 onClick={() => handleBulkSectionLock(sec.id, true)}
                 className="h-8 flex-1 text-xs font-semibold gap-1.5 cursor-pointer"
               >
                 {bulkLocking === `${sec.id}-lock` ? (
                   <Loader2 className="h-3.5 w-3.5 animate-spin" />
                 ) : (
                   <Lock className="h-3.5 w-3.5" />
                 )}
                 Lock All
               </Button>
             </div>
           </div>
         ))}
       </div>
     </div>
   </DialogContent>
 </Dialog>

 {/* Delete Confirmation */}
 < AlertDialog
 open={deleteConfirmation.open}
 onOpenChange={(open) => !deleteLoading && setDeleteConfirmation(prev => ({ ...prev, open }))
 }
 >
 <AlertDialogContent>
 <AlertDialogHeader>
 <AlertDialogTitle className="text-rose-500 flex items-center gap-2">
 <Trash2 className="h-5 w-5" /> Delete Student Record
 </AlertDialogTitle>
 <AlertDialogDescription>
 This will permanently delete <strong>{deleteConfirmation.name}</strong> ({deleteConfirmation.admissionId}) and all associated data. This action cannot be undone.
 </AlertDialogDescription>
 </AlertDialogHeader>
 <AlertDialogFooter>
 <AlertDialogCancel disabled={deleteLoading}>Cancel</AlertDialogCancel>
 <AlertDialogAction
 onClick={(e) => { e.preventDefault(); confirmDeleteStudent(); }}
 className="bg-rose-500 hover:bg-rose-600"
 disabled={deleteLoading}
 >
 {deleteLoading ? <Loader2 className="h-4 w-4 animate-spin" /> :"Delete Permanently"}
 </AlertDialogAction>
 </AlertDialogFooter>
 </AlertDialogContent>
 </AlertDialog >

 {/* Reset Password Confirmation */}
 < AlertDialog
 open={resetPasswordConfirmation.open}
 onOpenChange={(open) => !resetPasswordLoading && setResetPasswordConfirmation(prev => ({ ...prev, open }))}
 >
 <AlertDialogContent>
 <AlertDialogHeader>
 <AlertDialogTitle className="text-amber-700 dark:text-amber-400 flex items-center gap-2">
 <Lock className="h-5 w-5" /> Reset Password?
 </AlertDialogTitle>
 <AlertDialogDescription>
 Generate a new password for <strong>{resetPasswordConfirmation.name}</strong> and send it to their institutional email.
 </AlertDialogDescription>
 </AlertDialogHeader>
 <AlertDialogFooter>
 <AlertDialogCancel disabled={resetPasswordLoading}>Cancel</AlertDialogCancel>
 <AlertDialogAction
 onClick={(e) => { e.preventDefault(); confirmResetPassword(); }}
 className="bg-amber-500 hover:bg-amber-600"
 disabled={resetPasswordLoading}
 >
 {resetPasswordLoading ? <Loader2 className="h-4 w-4 animate-spin" /> :"Reset & Send Email"}
 </AlertDialogAction>
 </AlertDialogFooter>
 </AlertDialogContent>
 </AlertDialog >

 {/* Portfolio View Dialog */}
 < Dialog open={portfolioOpen} onOpenChange={setPortfolioOpen} >
 <DialogContent className="max-w-[calc(100vw-2rem)] md:max-w-4xl max-h-[90vh] overflow-hidden p-0 rounded-md border-none shadow-2xl">
 <DialogHeader>
 <DialogTitle>Student Portfolio</DialogTitle>
 <DialogDescription>View academic and professional achievements.</DialogDescription>
 </DialogHeader>
 <div className="flex-1 overflow-hidden">
 <ScrollArea className="h-full">
 <div className="p-4 text-center text-muted-foreground py-20">
 <BookOpen className="h-12 w-12 mx-auto mb-4 opacity-20" />
 <p className="font-bold uppercase tracking-widest text-xs">Portfolio Viewer</p>
 <p className="text-xs">Detailed portfolio data is available in the Student Profile page.</p>
 <Button
 variant="outline"
 className="mt-6 font-bold"
 onClick={() => { startNavigationProgress(); router.push(`/admin/students/${editingStudentId}/profile`) }}
 >
 Go to Full Profile
 </Button>
 </div>
 </ScrollArea>
 </div>
 </DialogContent>
 </Dialog>

 {/* Placement Policy / Debar / Reinstate Dialog */}
 <Dialog open={!!policyStudent} onOpenChange={(open) => { if (!open && !savingPolicy) setPolicyStudent(null) }}>
   <DialogContent className="sm:max-w-md">
     <DialogHeader>
       <DialogTitle className="font-display">Placement Policy — {policyStudent?.name}</DialogTitle>
       <DialogDescription className="text-xs">
         Debar or reinstate placement eligibility, clear opt-out status, or reset no-show count ({policyStudent?.noShowCount || 0} recorded).
       </DialogDescription>
     </DialogHeader>
     <div className="space-y-3 py-2 text-xs">
       <div className="space-y-1">
         <Label className="text-[11px] font-bold uppercase tracking-wider">Reason / Remarks</Label>
         <Input value={policyReason} onChange={(e) => setPolicyReason(e.target.value)} placeholder="e.g. Missed drive OA without prior notice" className="h-9 text-xs" />
       </div>
       <div className="space-y-1">
         <Label className="text-[11px] font-bold uppercase tracking-wider">Debar Until (Optional)</Label>
         <Input type="date" value={policyUntil} onChange={(e) => setPolicyUntil(e.target.value)} className="h-9 text-xs" />
       </div>
       <div className="flex flex-wrap gap-2 pt-2">
         <Button
           type="button"
           variant={policyStudent?.isDebarred ? "outline" : "destructive"}
           size="sm"
           disabled={savingPolicy}
           onClick={async () => {
             if (!policyStudent) return
             setSavingPolicy(true)
             try {
               await api.patch("/students/placement-policy", {
                 studentId: policyStudent.id,
                 isDebarred: !policyStudent.isDebarred,
                 debarReason: policyReason,
                 debarredUntil: policyUntil || null,
               })
               toast({ title: policyStudent.isDebarred ? "Debarment Cleared" : "Student Debarred" })
               setPolicyStudent(null)
               fetchStudents(true)
             } catch (err: any) {
               toast({ title: "Failed", description: err?.message, variant: "destructive" })
             } finally {
               setSavingPolicy(false)
             }
           }}
           className="cursor-pointer"
         >
           {savingPolicy && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
           {policyStudent?.isDebarred ? "Clear Debarment" : "Debar Student"}
         </Button>
         {policyStudent?.isOptedOut && (
           <Button
             type="button"
             variant="outline"
             size="sm"
             disabled={savingPolicy}
             onClick={async () => {
               setSavingPolicy(true)
               try {
                 await api.patch("/students/placement-policy", { studentId: policyStudent.id, isOptedOut: false })
                 toast({ title: "Opt-Out Cleared", description: "Student reinstated into placement pool." })
                 setPolicyStudent(null)
                 fetchStudents(true)
               } finally {
                 setSavingPolicy(false)
               }
             }}
             className="cursor-pointer"
           >
             Reinstate from Opt-Out
           </Button>
         )}
         {(policyStudent?.noShowCount || 0) > 0 && (
           <Button
             type="button"
             variant="ghost"
             size="sm"
             disabled={savingPolicy}
             onClick={async () => {
               setSavingPolicy(true)
               try {
                 await api.patch("/students/placement-policy", { studentId: policyStudent.id, resetNoShow: true })
                 toast({ title: "No-Show Reset" })
                 setPolicyStudent(null)
                 fetchStudents(true)
               } finally {
                 setSavingPolicy(false)
               }
             }}
             className="cursor-pointer"
           >
             Reset No-Shows
           </Button>
         )}
       </div>
     </div>
   </DialogContent>
 </Dialog>
 </div>
 );
};
