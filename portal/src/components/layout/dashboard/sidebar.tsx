"use client"

import React, { useState, useEffect, useCallback, useMemo, useRef, useSyncExternalStore } from "react"
import Link from "next/link"
import Image from "next/image"
import { usePathname, useRouter } from "next/navigation"
import { cn } from "@/lib/utils"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { useSidebar } from "@/components/layout/dashboard/dashboard-layout"
import { studentNavItems, adminNavItems, trainerNavItems, recruiterNavItems } from "@/config/nav-items"
import { Sheet, SheetContent, SheetTitle, SheetDescription } from "@/components/ui/sheet"
import { useAuth } from "@/contexts/auth-context"
import { api } from "@/lib/api"
import { hasStaffPermission } from "@/lib/staff-permissions"
import { LogOut, Loader2, ChevronLeft, ChevronRight, ChevronDown } from "lucide-react"

const ROUTE_PREFETCH_APIS: Record<string, string[]> = {
  "/admin": ["/dashboard/admin"],
  "/admin/students": ["/students"],
  "/admin/placements": ["/placements", "/companies", "/placements/stats"],
  "/admin/coordinators": ["/placements/coordinators", "/placements", "/students"],
  "/admin/venues": ["/admin/venues"],
  "/admin/training": ["/training/groups", "/training/stats"],
  "/admin/trainers": ["/training/trainers"],
  "/admin/companies": ["/companies"],
  "/admin/sessions": ["/training/sessions"],
  "/admin/staff": ["/admin/staff"],
  "/student": ["/dashboard/student"],
  "/student/placements": ["/placements", "/students/profile"],
  "/student/coordinator": ["/coordinator/drives"],
  "/student/profile": ["/students/profile"],
  "/trainer": ["/training/dashboard/trainer"],
  "/trainer/groups": ["/training/dashboard/trainer"],
  "/trainer/schedule": ["/training/dashboard/trainer"],
  "/recruiter": ["/recruiter/dashboard"],
}

function prefetchRouteData(href?: string) {
  if (!href) return
  const endpoints = ROUTE_PREFETCH_APIS[href]
  if (!endpoints) return
  endpoints.forEach((ep) => api.prefetch(ep))
}

import type { ServerAuthUser } from "@/lib/server-auth"

interface SidebarProps {
  role: "student" | "admin" | "trainer" | "recruiter"
  initialUser?: ServerAuthUser | null
}

interface NavContentProps {
  role: "student" | "admin" | "trainer" | "recruiter"
  navItems: any[]
  isCollapsed: boolean
  isLoadingPermissions: boolean
  activePathname: string
  pendingPathname: string | null
  activeLoggingOut: boolean
  onLinkClick: (href: string) => void
  onLogout: () => void
}

interface NavSection {
  label: string
  items: any[]
}

function groupNavItems(items: any[]): NavSection[] {
  const sections: NavSection[] = []
  let current: NavSection = { label: "", items: [] }

  items.forEach((item) => {
    if (item.type === "header") {
      if (current.items.length > 0) sections.push(current)
      current = { label: item.label, items: [] }
    } else if (!item.hideInSidebar) {
      current.items.push(item)
    }
  })

  if (current.items.length > 0) sections.push(current)
  return sections
}

function isNavItemActive(item: any, activePathname: string) {
  const isRootPath =
    item.href === "/student" ||
    item.href === "/admin" ||
    item.href === "/trainer" ||
    item.href === "/recruiter"
  return isRootPath
    ? activePathname === item.href
    : activePathname === item.href ||
        activePathname.startsWith(`${item.href}/`) ||
        (item.items &&
          item.items.some(
            (subItem: any) =>
              activePathname.startsWith(item.href) || activePathname === subItem.href
          ))
}

function NavContent({
  role,
  navItems,
  isCollapsed,
  isLoadingPermissions,
  activePathname,
  pendingPathname,
  activeLoggingOut,
  collapsedGroups,
  onToggleGroup,
  onLinkClick,
  onLogout,
}: NavContentProps & {
  collapsedGroups: Record<string, boolean>
  onToggleGroup: (label: string) => void
}) {
  const homeHref = `/${role}`
  const sections = useMemo(() => groupNavItems(navItems), [navItems])

  return (
    <div className="flex h-full w-full flex-col bg-brown-900 text-white select-none overflow-hidden">
      {/* Brand Header — exact h-14 to align hairline border with top Header */}
      <div className="flex h-14 shrink-0 items-center border-b border-white/10 px-3.5">
        <Link
          href={homeHref}
          onClick={() => onLinkClick(homeHref)}
          className="flex min-w-0 items-center gap-2.5 overflow-hidden group"
        >
          <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] ring-1 ring-white/10 transition-colors group-hover:bg-white/10">
            <Image
              src="/glbitm-logo.png"
              alt="GL Bajaj Logo"
              fill
              sizes="36px"
              className="object-contain p-1 transition-transform duration-300 group-hover:scale-105"
              priority
            />
          </div>
          <div
            className={cn(
              "flex min-w-0 flex-col justify-center overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
              isCollapsed ? "w-0 opacity-0 -translate-x-2 pointer-events-none" : "w-40 opacity-100 translate-x-0"
            )}
          >
            <span className="truncate whitespace-nowrap text-[15px] font-bold tracking-tight leading-none text-white">
              GL Bajaj
            </span>
            <span className="mt-1 truncate whitespace-nowrap text-[9px] font-bold uppercase tracking-[0.18em] text-amber-400 leading-none">
              Training &amp; Placement
            </span>
          </div>
        </Link>
      </div>

      {/* Navigation Links (Scrollable Container) */}
      <TooltipProvider delayDuration={80}>
        <nav className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-3 custom-scrollbar space-y-2" aria-label="Main Navigation">
          {sections.map((section, sectionIdx) => {
            const hasActiveChild = section.items.some((i) =>
              isNavItemActive(i, activePathname)
            )
            const isCollapsible = sectionIdx > 0 && Boolean(section.label)
            const isGroupOpen =
              isCollapsed || !isCollapsible || hasActiveChild || !collapsedGroups[section.label]

            return (
              <div key={section.label || `section-${sectionIdx}`} className="space-y-0.5">
                {section.label && (
                  <div className={cn("relative flex items-center overflow-hidden", sectionIdx === 0 ? "h-5 mb-0.5" : "h-6 mt-1 mb-0.5")}>
                    {isCollapsible && !isCollapsed ? (
                      <button
                        type="button"
                        onClick={() => onToggleGroup(section.label)}
                        aria-expanded={isGroupOpen}
                        className="flex w-full items-center justify-between rounded px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.15em] text-white/45 transition-colors hover:text-white/75 cursor-pointer"
                      >
                        <span className="truncate">{section.label}</span>
                        <ChevronDown
                          className={cn(
                            "h-3 w-3 shrink-0 transition-transform duration-150",
                            !isGroupOpen && "-rotate-90"
                          )}
                        />
                      </button>
                    ) : (
                      <h4
                        className={cn(
                          "px-2.5 text-[10px] font-bold uppercase tracking-[0.15em] text-white/45 whitespace-nowrap transition-all duration-200",
                          isCollapsed ? "opacity-0 -translate-x-2 pointer-events-none" : "opacity-100 translate-x-0"
                        )}
                      >
                        {section.label}
                      </h4>
                    )}
                    {/* Collapsed centered hairline divider */}
                    <div
                      aria-hidden="true"
                      className={cn(
                        "absolute left-1/2 -translate-x-1/2 h-px w-6 bg-white/15 transition-opacity duration-200",
                        isCollapsed && sectionIdx !== 0 ? "opacity-100" : "opacity-0 pointer-events-none"
                      )}
                    />
                  </div>
                )}

                {isGroupOpen &&
                  section.items.map((item: any) => {
                    const isActive = isNavItemActive(item, activePathname)
                    const linkContent = (
                      <Link
                        href={item.href}
                        prefetch={true}
                        onMouseEnter={() => prefetchRouteData(item.href)}
                        onFocus={() => prefetchRouteData(item.href)}
                        onClick={() => onLinkClick(item.href)}
                        aria-current={isActive ? "page" : undefined}
                        className={cn(
                          "group relative flex h-8.5 items-center rounded-lg pl-3 pr-2.5 text-[13px] font-medium transition-all duration-150 overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-amber-400/50",
                          isActive
                            ? "bg-amber-500/15 text-white font-semibold ring-1 ring-inset ring-amber-500/30 shadow-xs"
                            : "text-white/75 hover:bg-white/[0.08] hover:text-white"
                        )}
                      >
                        {/* Left active pill indicator */}
                        <span
                          aria-hidden="true"
                          className={cn(
                            "absolute left-0 top-1/2 -translate-y-1/2 w-[3px] rounded-r-full bg-amber-400 transition-all duration-200",
                            isActive ? "h-4.5 opacity-100 shadow-[0_0_8px_rgba(245,187,64,0.6)]" : "h-0 opacity-0"
                          )}
                        />
                        <item.icon
                          className={cn(
                            "h-[17px] w-[17px] shrink-0 transition-colors duration-150",
                            isActive ? "text-amber-400" : "text-white/65 group-hover:text-amber-300"
                          )}
                        />
                        <span
                          className={cn(
                            "ml-2.5 truncate whitespace-nowrap transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
                            isCollapsed ? "w-0 opacity-0 -translate-x-1 pointer-events-none" : "flex-1 opacity-100 translate-x-0"
                          )}
                        >
                          {item.label}
                        </span>
                        {pendingPathname === item.href && !isCollapsed && (
                          <Loader2 className="ml-auto h-3.5 w-3.5 shrink-0 animate-spin text-amber-400" />
                        )}
                        {item.count && !isCollapsed && pendingPathname !== item.href && (
                          <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-500 px-1.5 text-[10px] font-bold text-brown-950">
                            {item.count}
                          </span>
                        )}
                      </Link>
                    )

                    if (isCollapsed) {
                      return (
                        <Tooltip key={item.label}>
                          <TooltipTrigger asChild>{linkContent}</TooltipTrigger>
                          <TooltipContent
                            side="right"
                            sideOffset={12}
                            className="bg-brown-950 text-white font-semibold text-xs border border-white/15 shadow-xl px-2.5 py-1.5 rounded-md"
                          >
                            {item.label}
                          </TooltipContent>
                        </Tooltip>
                      )
                    }

                    return <div key={item.label}>{linkContent}</div>
                  })}
              </div>
            )
          })}

          {/* Subtle shimmer placeholders while staff permissions hydrate on reload (prevents unauthorized tab flash) */}
          {isLoadingPermissions && (
            <div className="space-y-2 pt-3 px-1" aria-hidden="true">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="flex h-9 items-center gap-3 rounded-lg px-2.5">
                  <div className="h-[18px] w-[18px] shrink-0 rounded bg-white/10 animate-pulse" />
                  {!isCollapsed && (
                    <div
                      className="h-3 rounded bg-white/10 animate-pulse"
                      style={{ width: `${60 + (i % 2) * 20}%` }}
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </nav>
      </TooltipProvider>

      {/* Sign Out Footer */}
      <div className="mt-auto shrink-0 border-t border-white/10 p-3">

        <TooltipProvider delayDuration={80}>
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={onLogout}
                disabled={activeLoggingOut}
                className={cn(
                  "group relative flex h-9 w-full items-center rounded-lg pl-3 pr-2.5 text-[13px] font-medium text-white/75 transition-colors hover:bg-destructive/20 hover:text-red-200 disabled:opacity-70 disabled:cursor-not-allowed overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-destructive/40",
                  activeLoggingOut && "bg-destructive/20 text-red-200 font-semibold"
                )}
              >
                {activeLoggingOut ? (
                  <Loader2 className="h-[18px] w-[18px] shrink-0 animate-spin text-amber-400" />
                ) : (
                  <LogOut className="h-[18px] w-[18px] shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" />
                )}
                <span
                  className={cn(
                    "ml-3 truncate whitespace-nowrap transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
                    isCollapsed ? "w-0 opacity-0 pointer-events-none" : "opacity-100"
                  )}
                >
                  {activeLoggingOut ? "Signing Out..." : "Sign Out"}
                </span>
              </button>
            </TooltipTrigger>
            {isCollapsed && (
              <TooltipContent
                side="right"
                sideOffset={12}
                className="bg-destructive text-destructive-foreground font-semibold text-xs border border-destructive shadow-xl px-2.5 py-1.5 rounded-md"
              >
                {activeLoggingOut ? "Signing Out..." : "Sign Out"}
              </TooltipContent>
            )}
          </Tooltip>
        </TooltipProvider>
      </div>
    </div>
  )
}

export function Sidebar({ role, initialUser = null }: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const [pendingNav, setPendingNav] = useState<{ from: string; target: string } | null>(null)
  const [isSigningOut, setIsSigningOut] = useState(false)
  const [isPeeking, setIsPeeking] = useState(false)
  const storageKey = `sidebar_groups_${role}`
  const groupListenersRef = useRef(new Set<() => void>())

  const rawCollapsedGroups = useSyncExternalStore(
    useCallback((onStoreChange: () => void) => {
      groupListenersRef.current.add(onStoreChange)
      const onStorage = (e: StorageEvent) => {
        if (e.key === storageKey) onStoreChange()
      }
      window.addEventListener("storage", onStorage)
      return () => {
        groupListenersRef.current.delete(onStoreChange)
        window.removeEventListener("storage", onStorage)
      }
    }, [storageKey]),
    useCallback(() => {
      try {
        return window.localStorage.getItem(storageKey) || "{}"
      } catch {
        return "{}"
      }
    }, [storageKey]),
    () => "{}"
  )

  const collapsedGroups = useMemo<Record<string, boolean>>(() => {
    try {
      return JSON.parse(rawCollapsedGroups)
    } catch {
      return {}
    }
  }, [rawCollapsedGroups])

  const handleToggleGroup = useCallback((label: string) => {
    const next = { ...collapsedGroups, [label]: !collapsedGroups[label] }
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next))
    } catch {
      // Ignore storage errors
    }
    groupListenersRef.current.forEach((listener) => listener())
  }, [collapsedGroups, storageKey])
  const prefetchedKeyRef = useRef<string>("")
  const { collapsed, setCollapsed, mobileOpen, setMobileOpen, expandOnHover } = useSidebar()
  const { user: authUser, isLoading: authLoading, logout, isLoggingOut: authLoggingOut } = useAuth()
  const activeLoggingOut = isSigningOut || authLoggingOut
  const effectiveUser = authUser ?? initialUser
  const isLoadingPermissions = role === "admin" && !effectiveUser && authLoading

  const rawNavItems = role === "student"
    ? studentNavItems
    : role === "admin"
      ? adminNavItems
      : role === "recruiter"
        ? recruiterNavItems
        : trainerNavItems

  const navItems = useMemo(() => {
    const filteredItems = rawNavItems.filter((item: any) => {
      if (item.hideInSidebar) return false
      if (item.coordinatorOnly && !(authUser?.isCoordinator)) return false
      if (item.requiredPermission && !hasStaffPermission(effectiveUser, item.requiredPermission)) return false
      return true
    })

    // Drop any section header that has no visible links before the next header (or end of list)
    return filteredItems.filter((item: any, index: number) => {
      if (item.type !== "header") return true
      for (let i = index + 1; i < filteredItems.length; i++) {
        if (filteredItems[i].type === "header") return false
        return true
      }
      return false
    })
  }, [rawNavItems, authUser?.isCoordinator, effectiveUser])

  // Proactively pre-fetch permitted sidebar routes once per permission set
  useEffect(() => {
    const key = navItems.map((i: any) => i.href || i.label).join("|")
    if (prefetchedKeyRef.current === key) return
    prefetchedKeyRef.current = key
    navItems.forEach((item: any) => {
      if (item.href) {
        router.prefetch(item.href)
      }
    })
  }, [navItems, router])

  // Close mobile nav on Escape key (accessibility)
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && mobileOpen) {
        setMobileOpen(false)
      }
    }
    document.addEventListener("keydown", handleEscape)
    return () => document.removeEventListener("keydown", handleEscape)
  }, [mobileOpen, setMobileOpen])

  const handleMouseEnter = useCallback(() => {
    if (expandOnHover && collapsed) {
      setIsPeeking(true)
    }
  }, [expandOnHover, collapsed])

  const handleMouseLeave = useCallback(() => {
    if (isPeeking) {
      setIsPeeking(false)
    }
  }, [isPeeking])

  const handleLogout = useCallback(async () => {
    if (activeLoggingOut) return
    setIsSigningOut(true)
    try {
      await logout()
    } catch {
      setIsSigningOut(false)
    }
  }, [activeLoggingOut, logout])

  const handleLinkClick = useCallback((href: string) => {
    setPendingNav(href !== pathname ? { from: pathname, target: href } : null)
    setMobileOpen(false)
  }, [pathname, setMobileOpen])

  const pendingPathname = pendingNav && pendingNav.from === pathname ? pendingNav.target : null
  const activePathname = pendingPathname || pathname
  const effectiveCollapsed = collapsed && !isPeeking

  return (
    <>
      {/* Desktop Collapsible Sidebar Rail */}
      <aside
        onMouseEnter={expandOnHover ? handleMouseEnter : undefined}
        onMouseLeave={expandOnHover ? handleMouseLeave : undefined}
        className={cn(
          "fixed inset-y-0 left-0 z-40 hidden h-dvh flex-col border-r border-white/10 bg-brown-900 shadow-2xl transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] lg:flex",
          effectiveCollapsed ? "w-[72px]" : "w-60",
          isPeeking && "shadow-[8px_0_32px_rgba(0,0,0,0.35)]"
        )}
      >
        <NavContent
          role={role}
          navItems={navItems}
          isCollapsed={effectiveCollapsed}
          isLoadingPermissions={isLoadingPermissions}
          activePathname={activePathname}
          pendingPathname={pendingPathname}
          activeLoggingOut={activeLoggingOut}
          collapsedGroups={collapsedGroups}
          onToggleGroup={handleToggleGroup}
          onLinkClick={handleLinkClick}
          onLogout={handleLogout}
        />

        {/* Sleek Floating Edge Collapse/Expand Toggle Button */}
        <button
          type="button"
          onClick={() => {
            setIsPeeking(false)
            setCollapsed(!collapsed)
          }}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!collapsed}
          title={collapsed ? "Expand sidebar (Ctrl/⌘ + B)" : "Collapse sidebar (Ctrl/⌘ + B)"}
          className="absolute -right-3 top-[16px] z-50 flex h-6 w-6 items-center justify-center rounded-full border border-border bg-background text-muted-foreground shadow-md transition-all duration-150 hover:scale-110 hover:border-amber-500/60 hover:text-brown-900 dark:hover:text-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/50 cursor-pointer"
        >
          {collapsed ? (
            <ChevronRight className="h-3.5 w-3.5" />
          ) : (
            <ChevronLeft className="h-3.5 w-3.5" />
          )}
        </button>
      </aside>

      {/* Mobile Slide-Out Navigation Drawer */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-64 p-0 border-r border-white/10 bg-brown-900 text-white">
          <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
          <SheetDescription className="sr-only">Portal navigation links and account controls</SheetDescription>
          <NavContent
            role={role}
            navItems={navItems}
            isCollapsed={false}
            isLoadingPermissions={isLoadingPermissions}
            activePathname={activePathname}
            pendingPathname={pendingPathname}
            activeLoggingOut={activeLoggingOut}
            collapsedGroups={collapsedGroups}
            onToggleGroup={handleToggleGroup}
            onLinkClick={handleLinkClick}
            onLogout={handleLogout}
          />
        </SheetContent>
      </Sheet>
    </>
  )
}
