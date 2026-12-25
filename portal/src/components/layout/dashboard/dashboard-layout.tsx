"use client"

import React, { useState, createContext, useContext, useEffect, useCallback, useRef, useSyncExternalStore } from "react"
import { usePathname } from "next/navigation"
import { Sidebar } from "@/components/layout/dashboard/sidebar"
import { Header } from "@/components/layout/dashboard/header"
import { DashboardBottomNav } from "@/components/layout/dashboard/bottom-nav"
import { cn } from "@/lib/utils"
import { PageHeader } from "@/components/layout/page-header"
import type { ServerAuthUser } from "@/lib/server-auth"
import { LoadingGrid, LoadingTable, LoadingProfile, HeroBannerSkeleton, AnalyticsSkeleton } from "@/components/ui/loading-states"

interface SidebarContextType {
  collapsed: boolean
  setCollapsed: (value: boolean) => void
  mobileOpen: boolean
  setMobileOpen: (value: boolean) => void
  expandOnHover: boolean
  setExpandOnHover: (value: boolean) => void
  navigatingPath: string | null
  setNavigatingPath: (path: string | null) => void
}

const SidebarContext = createContext<SidebarContextType>({
  collapsed: false,
  setCollapsed: () => { },
  mobileOpen: false,
  setMobileOpen: () => { },
  expandOnHover: false,
  setExpandOnHover: () => { },
  navigatingPath: null,
  setNavigatingPath: () => { },
})

export const useSidebar = () => useContext(SidebarContext)

const routeMetadata: Record<string, { title: string; description: string; type: "grid" | "table" | "profile" | "analytics" }> = {
  "/student": { title: "Overview", description: "Welcome back! Here is a summary of your placement & training progress.", type: "grid" },
  "/student/training": { title: "Training", description: "View your training sessions, attendance, and schedules.", type: "grid" },
  "/student/bootcamps": { title: "Bootcamps", description: "Intensive training programs to accelerate your skills.", type: "grid" },
  "/student/tests": { title: "Tests & Results", description: "View your performance and upcoming assessments.", type: "grid" },
  "/student/placements": { title: "Placement Drives", description: "Explore active campus drives, view job requirements, and track your applications.", type: "grid" },
  "/student/profile": { title: "My Profile", description: "Manage your personal information, academic details, and resume.", type: "profile" },
  "/student/portfolio/projects": { title: "My Projects", description: "Showcase your software engineering projects to recruiters.", type: "grid" },
  "/student/portfolio/certifications": { title: "Certifications", description: "Add professional certificates to validate your skills.", type: "grid" },
  "/student/portfolio/coding-profiles": { title: "Coding Profiles", description: "Connect LeetCode, CodeChef, and HackerRank profiles.", type: "grid" },
  "/student/portfolio/hackathons": { title: "Hackathons", description: "Log your competitive programming and hackathon achievements.", type: "grid" },
  "/student/updates": { title: "Updates", description: "Placement, training, and account activity in one focused feed.", type: "table" },
  "/admin": { title: "Overview", description: "Orchestrate placements, track performance, and manage operations across the platform.", type: "grid" },
  "/admin/analytics": { title: "Analytics & Reports", description: "Data-driven insights into placement performance and student progress.", type: "analytics" },
  "/admin/students": { title: "Manage Students", description: "Manage student records, track placement status, and academic progress.", type: "table" },
  "/admin/trainers": { title: "Manage Trainers", description: "Manage trainer assignments, schedules, and cohort allocations.", type: "table" },
  "/admin/training": { title: "Training Groups", description: "Configure student training groups and branch cohorts.", type: "grid" },
  "/admin/sessions": { title: "Manage Sessions", description: "Schedule, manage, and monitor training cohorts and sessions across departments.", type: "grid" },
  "/admin/bootcamps": { title: "Bootcamps Management", description: "Schedule and manage intensive training programs for student cohorts.", type: "table" },
  "/admin/tests": { title: "Tests & Assessments", description: "Create and publish technical and aptitude assessments.", type: "grid" },
  "/admin/companies": { title: "Companies", description: "Manage recruiting companies and corporate relationships.", type: "grid" },
  "/admin/placements": { title: "Placements", description: "Manage active recruitment drives, applications, and offers.", type: "grid" },
  "/admin/recruiters": { title: "Recruiters", description: "Manage company recruiter accounts and access credentials.", type: "table" },
  "/admin/activity": { title: "Activity Log", description: "Audit trail of system events, student actions, and admin operations.", type: "table" },
  "/admin/settings": { title: "Settings", description: "Configure system administration preferences and portal controls.", type: "grid" },
  "/admin/updates": { title: "Updates & Notices", description: "Broadcast updates and notifications to students and faculty.", type: "table" },
  "/recruiter": { title: "Company Dashboard", description: "Welcome back to your recruitment workspace.", type: "grid" },
  "/trainer": { title: "Trainer Dashboard", description: "Manage your assigned training groups, student attendance, and daily session schedules.", type: "grid" },
  "/trainer/groups": { title: "My Training Groups", description: "View student cohorts and training progress.", type: "grid" },
  "/trainer/schedule": { title: "My Schedule", description: "View upcoming training sessions and timetable.", type: "grid" },
  "/trainer/profile": { title: "Trainer Profile", description: "Manage your trainer credentials and account info.", type: "profile" },
  "/trainer/settings": { title: "Trainer Settings", description: "Configure your notification preferences and schedule availability.", type: "grid" },
};

interface DashboardLayoutProps {
  children: React.ReactNode
  role: "student" | "admin" | "trainer" | "recruiter"
  user: {
    name: string
    email: string
    avatar?: string
    initials: string
  }
  headerAction?: React.ReactNode
  defaultCollapsed?: boolean
  initialUser?: ServerAuthUser | null
}

export function DashboardLayout({ children, role, user, headerAction, defaultCollapsed = false, initialUser = null }: DashboardLayoutProps) {
  const pathname = usePathname()
  const [collapsed, setCollapsedState] = useState(defaultCollapsed)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [navigatingPath, setNavigatingPath] = useState<string | null>(null)
  const expandListenersRef = useRef(new Set<() => void>())

  const expandOnHover = useSyncExternalStore(
    useCallback((onStoreChange: () => void) => {
      expandListenersRef.current.add(onStoreChange)
      const onStorage = (e: StorageEvent) => {
        if (e.key === "sidebar-expand-on-hover") onStoreChange()
      }
      window.addEventListener("storage", onStorage)
      return () => {
        expandListenersRef.current.delete(onStoreChange)
        window.removeEventListener("storage", onStorage)
      }
    }, []),
    () => {
      try {
        return localStorage.getItem("sidebar-expand-on-hover") === "true"
      } catch {
        return false
      }
    },
    () => false
  )

  const setExpandOnHover = (value: boolean) => {
    try {
      localStorage.setItem("sidebar-expand-on-hover", String(value))
    } catch {
      // Ignore storage errors
    }
    expandListenersRef.current.forEach((listener) => listener())
  }

  const setCollapsed = (value: boolean) => {
    setCollapsedState(value)
    document.cookie = `sidebar-collapsed=${value}; path=/; max-age=31536000; SameSite=Lax`
  }

  // Global Cmd/Ctrl + B shortcut to toggle sidebar smoothly
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b") {
        const target = e.target as HTMLElement | null
        const tag = target?.tagName?.toLowerCase()
        if (tag === "input" || tag === "textarea" || tag === "select" || target?.isContentEditable) {
          return
        }
        e.preventDefault()
        setCollapsed(!collapsed)
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [collapsed])

  const isNavigating = Boolean(navigatingPath && navigatingPath !== pathname)
  const navMeta = isNavigating && navigatingPath ? routeMetadata[navigatingPath] : null

  return (
    <SidebarContext.Provider
      value={{
        collapsed,
        setCollapsed,
        mobileOpen,
        setMobileOpen,
        expandOnHover,
        setExpandOnHover,
        navigatingPath,
        setNavigatingPath,
      }}
    >
      <div className="dashboard-canvas min-h-dvh">
        <Sidebar role={role} initialUser={initialUser} />
        <div
          className={cn(
            "transition-[margin-left] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
            collapsed ? "lg:ml-[72px]" : "lg:ml-60",
            "ml-0"
          )}
        >
          <Header role={role} user={user} headerAction={headerAction} />
          <main className="page-shell pb-[calc(4.75rem+env(safe-area-inset-bottom))] pt-3.5 text-sm leading-normal sm:pt-4 lg:pb-5 lg:pt-4">
            {children}
          </main>
        </div>

        <DashboardBottomNav role={role} />
      </div>
    </SidebarContext.Provider>
  )
}
