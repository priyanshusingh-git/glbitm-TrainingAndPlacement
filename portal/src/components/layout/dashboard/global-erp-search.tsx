"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import {
  Briefcase,
  Building2,
  Calendar,
  GraduationCap,
  LayoutDashboard,
  Loader2,
  Search,
  Users,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command"
import { api } from "@/lib/api"
import { useAuth } from "@/contexts/auth-context"
import { getRequiredPermissionForAdminPath, hasStaffPermission } from "@/lib/staff-permissions"
import { startNavigationProgress } from "@/components/layout/navigation-progress"

interface GlobalErpSearchProps {
  role: "student" | "admin" | "trainer" | "recruiter"
}

interface SearchResults {
  students: Array<{
    id: string
    name: string | null
    admissionId: string | null
    rollNo: string | null
    branch: string | null
    currentSemester: number | null
  }>
  groups: Array<{
    id: string
    name: string
    branch: string
    year: number | null
    _count: { students: number }
  }>
  drives: Array<{
    id: string
    role: string
    status: string
    ctc: string
    company: { name: string }
  }>
  companies: Array<{
    id: string
    name: string
    industry: string | null
    status: string
  }>
}

const QUICK_LINKS: Record<
  GlobalErpSearchProps["role"],
  Array<{ label: string; href: string; icon: typeof LayoutDashboard }>
> = {
  admin: [
    { label: "Manage Students", href: "/admin/students", icon: GraduationCap },
    { label: "Training Groups", href: "/admin/training", icon: Users },
    { label: "Placement Drives", href: "/admin/placements", icon: Briefcase },
    { label: "Companies", href: "/admin/companies", icon: Building2 },
    { label: "Manage Sessions", href: "/admin/sessions", icon: Calendar },
    { label: "Admin Profile", href: "/admin/profile", icon: LayoutDashboard },
  ],
  trainer: [
    { label: "Trainer Dashboard", href: "/trainer", icon: LayoutDashboard },
    { label: "My Training Groups", href: "/trainer/groups", icon: Users },
    { label: "Attendance", href: "/trainer/attendance", icon: GraduationCap },
    { label: "Schedule", href: "/trainer/schedule", icon: Calendar },
  ],
  student: [
    { label: "Student Dashboard", href: "/student", icon: LayoutDashboard },
    { label: "Placement Drives", href: "/student/placements", icon: Briefcase },
    { label: "My Training", href: "/student/training", icon: Users },
    { label: "My Profile", href: "/student/profile", icon: GraduationCap },
  ],
  recruiter: [
    { label: "Recruiter Dashboard", href: "/recruiter", icon: LayoutDashboard },
  ],
}

export function GlobalErpSearch({ role }: GlobalErpSearchProps) {
  const router = useRouter()
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState<SearchResults>({
    students: [],
    groups: [],
    drives: [],
    companies: [],
  })

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setOpen((prev) => !prev)
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [])

  useEffect(() => {
    const trimmed = query.trim()
    if (!open || trimmed.length < 2) {
      setResults({ students: [], groups: [], drives: [], companies: [] })
      setLoading(false)
      return
    }

    let cancelled = false
    setLoading(true)
    const timer = setTimeout(async () => {
      try {
        const data = await api.get(`/search?q=${encodeURIComponent(trimmed)}`)
        if (!cancelled) {
          setResults({
            students: data.students || [],
            groups: data.groups || [],
            drives: data.drives || [],
            companies: data.companies || [],
          })
        }
      } catch {
        if (!cancelled) {
          setResults({ students: [], groups: [], drives: [], companies: [] })
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }, 200)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [query, open])

  const navigate = (href: string) => {
    setOpen(false)
    setQuery("")
    startNavigationProgress()
    router.push(href)
  }

  const canStudents = role !== "admin" || hasStaffPermission(user, "manage_students")
  const canGroups = role !== "admin" || hasStaffPermission(user, "manage_training")
  const canDrives = role !== "admin" || hasStaffPermission(user, "manage_drives")
  const canCompanies = role !== "admin" || hasStaffPermission(user, "manage_companies")

  const quickLinks = (QUICK_LINKS[role] || []).filter((item) => {
    if (role !== "admin") return true
    const reqPerm = getRequiredPermissionForAdminPath(item.href)
    return !reqPerm || hasStaffPermission(user, reqPerm)
  })
  const searchScopes = [
    canStudents && role === "admin" ? "students" : null,
    canGroups && (role === "admin" || role === "trainer") ? "cohorts" : null,
    canDrives ? "drives" : null,
    canCompanies && role === "admin" ? "companies" : null,
  ].filter(Boolean)
  const searchPlaceholder =
    searchScopes.length > 0
      ? `Search ${searchScopes.join(", ")}...`
      : "Search quick links..."
  const hasSearchQuery = query.trim().length >= 2

  return (
    <>
      <Button
        type="button"
        variant="outline"
        onClick={() => setOpen(true)}
        className="h-9 px-2.5 sm:px-3 gap-2 rounded-sm border-border/80 bg-card text-muted-foreground hover:bg-muted/60 hover:text-foreground hover:border-brown-800/40 cursor-pointer"
        aria-label="Global ERP Search"
      >
        <Search className="h-4 w-4 shrink-0" />
        <span className="hidden md:inline text-xs font-medium">Search ERP...</span>
        <kbd className="hidden lg:inline-flex h-5 items-center gap-0.5 rounded-sm border border-border/70 bg-muted/50 px-1.5 font-mono text-[10px] font-semibold text-muted-foreground">
          ⌘K
        </kbd>
      </Button>

      <CommandDialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next)
          if (!next) setQuery("")
        }}
        title="Global ERP Search"
        description="Jump to permitted records and modules."
      >
        <CommandInput
          placeholder={searchPlaceholder}
          value={query}
          onValueChange={setQuery}
        />
        <CommandList className="max-h-[380px]">
          {loading && (
            <div className="flex items-center justify-center gap-2 py-6 text-xs text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Searching ERP...
            </div>
          )}

          {!loading && hasSearchQuery &&
            results.students.length === 0 &&
            results.groups.length === 0 &&
            results.drives.length === 0 &&
            results.companies.length === 0 && (
              <CommandEmpty>No matching ERP records found.</CommandEmpty>
            )}

          {!loading && results.students.length > 0 && canStudents && (
            <CommandGroup heading="Students">
              {results.students.map((s) => (
                <CommandItem
                  key={s.id}
                  value={`student-${s.id}-${s.name}-${s.admissionId}-${s.rollNo}`}
                  onSelect={() => navigate(`/admin/students/${s.id}/profile`)}
                  className="cursor-pointer"
                >
                  <GraduationCap className="h-4 w-4 text-brown-800 dark:text-amber-400" />
                  <div className="flex flex-1 items-center justify-between gap-2 min-w-0">
                    <span className="truncate font-medium">{s.name || "Unnamed Student"}</span>
                    <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                      {s.rollNo || s.admissionId || "—"} {s.currentSemester ? `· Sem ${s.currentSemester}` : ""}
                    </span>
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          )}

          {!loading && results.groups.length > 0 && canGroups && (
            <CommandGroup heading="Training Cohorts">
              {results.groups.map((g) => (
                <CommandItem
                  key={g.id}
                  value={`group-${g.id}-${g.name}-${g.branch}`}
                  onSelect={() =>
                    navigate(role === "admin" ? `/admin/training/groups/${g.id}` : "/trainer/groups")
                  }
                  className="cursor-pointer"
                >
                  <Users className="h-4 w-4 text-brown-800 dark:text-amber-400" />
                  <div className="flex flex-1 items-center justify-between gap-2 min-w-0">
                    <span className="truncate font-medium">{g.name}</span>
                    <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                      {g.branch === "ALL" ? "All Branches" : g.branch} · {g._count.students} students
                    </span>
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          )}

          {!loading && results.drives.length > 0 && canDrives && (
            <CommandGroup heading="Placement Drives">
              {results.drives.map((d) => (
                <CommandItem
                  key={d.id}
                  value={`drive-${d.id}-${d.company.name}-${d.role}`}
                  onSelect={() =>
                    navigate(
                      role === "admin"
                        ? `/admin/placements/${d.id}`
                        : role === "student"
                          ? "/student/placements"
                          : "/recruiter"
                    )
                  }
                  className="cursor-pointer"
                >
                  <Briefcase className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  <div className="flex flex-1 items-center justify-between gap-2 min-w-0">
                    <span className="truncate font-medium">
                      {d.company.name} — {d.role}
                    </span>
                    <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                      {d.ctc}
                    </span>
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          )}

          {!loading && results.companies.length > 0 && canCompanies && (
            <CommandGroup heading="Companies">
              {results.companies.map((c) => (
                <CommandItem
                  key={c.id}
                  value={`company-${c.id}-${c.name}`}
                  onSelect={() => navigate(`/admin/companies/${c.id}`)}
                  className="cursor-pointer"
                >
                  <Building2 className="h-4 w-4 text-brown-800 dark:text-amber-400" />
                  <div className="flex flex-1 items-center justify-between gap-2 min-w-0">
                    <span className="truncate font-medium">{c.name}</span>
                    <span className="shrink-0 text-[11px] text-muted-foreground">
                      {c.industry || c.status}
                    </span>
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          )}

          {!hasSearchQuery && (
            <>
              <CommandSeparator />
              <CommandGroup heading="Quick Navigation">
                {quickLinks.map((item) => {
                  const Icon = item.icon
                  return (
                    <CommandItem
                      key={item.href}
                      value={`nav-${item.label}`}
                      onSelect={() => navigate(item.href)}
                      className="cursor-pointer"
                    >
                      <Icon className="h-4 w-4 text-brown-800 dark:text-amber-400" />
                      <span>{item.label}</span>
                    </CommandItem>
                  )
                })}
              </CommandGroup>
            </>
          )}
        </CommandList>
      </CommandDialog>
    </>
  )
}
