"use client"

import React, { useState, useEffect, useCallback } from "react"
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
import { LogOut, Loader2, ChevronLeft, ChevronRight } from "lucide-react"

const ROUTE_PREFETCH_APIS: Record<string, string[]> = {
  "/admin": ["/dashboard/admin"],
  "/admin/students": ["/students"],
  "/admin/placements": ["/placements", "/companies", "/placements/stats"],
  "/admin/coordinators": ["/placements/coordinators", "/placements", "/students"],
  "/admin/venues": ["/admin/venues"],
  "/admin/training": ["/training/groups", "/training/stats"],
  "/admin/trainers": ["/training/trainers"],
  "/admin/companies": ["/companies"],
  "/admin/recruiters": ["/recruiters"],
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

interface SidebarProps {
  role: "student" | "admin" | "trainer" | "recruiter"
}

interface NavContentProps {
  role: "student" | "admin" | "trainer" | "recruiter"
  navItems: any[]
  isCollapsed: boolean
  activePathname: string
  pendingPathname: string | null
  activeLoggingOut: boolean
  onLinkClick: (href: string) => void
  onLogout: () => void
}

function NavContent({
  role,
  navItems,
  isCollapsed,
  activePathname,
  pendingPathname,
  activeLoggingOut,
  onLinkClick,
  onLogout,
}: NavContentProps) {
  const homeHref = `/${role}`

  return (
    <div className="flex h-full w-full flex-col bg-brown-900 text-white select-none overflow-hidden">
      {/* Brand Header — exact h-16 to align hairline border with top Header */}
      <div className="flex h-16 shrink-0 items-center border-b border-white/10 px-3.5">
        <Link
          href={homeHref}
          onClick={() => onLinkClick(homeHref)}
          className="flex min-w-0 items-center gap-2.5 overflow-hidden group"
        >
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] ring-1 ring-white/10 transition-colors group-hover:bg-white/10">
            <Image
              src="/glbitm-logo.png"
              alt="GL Bajaj Logo"
              fill
              sizes="40px"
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
        <nav className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-3 custom-scrollbar space-y-0.5" aria-label="Main Navigation">
          {navItems.map((item: any, index: number) => {
            if (item.hideInSidebar) return null

            if (item.type === "header") {
              return (
                <div
                  key={`header-${index}`}
                  className={cn(
                    "relative flex items-center overflow-hidden transition-all duration-300",
                    index === 0 ? "h-6 mt-0.5 mb-0.5" : "h-7 mt-3 mb-0.5"
                  )}
                >
                  {/* Expanded section label */}
                  <h4
                    className={cn(
                      "px-2.5 text-[10px] font-bold uppercase tracking-[0.16em] text-white/45 whitespace-nowrap transition-all duration-200",
                      isCollapsed ? "opacity-0 -translate-x-2 pointer-events-none" : "opacity-100 translate-x-0"
                    )}
                  >
                    {item.label}
                  </h4>
                  {/* Collapsed centered hairline divider */}
                  <div
                    aria-hidden="true"
                    className={cn(
                      "absolute left-1/2 -translate-x-1/2 h-px w-6 bg-white/15 transition-opacity duration-200",
                      isCollapsed && index !== 0 ? "opacity-100" : "opacity-0 pointer-events-none"
                    )}
                  />
                </div>
              )
            }

            const isRootPath = item.href === "/student" || item.href === "/admin" || item.href === "/trainer" || item.href === "/recruiter"
            const isActive = isRootPath
              ? activePathname === item.href
              : activePathname === item.href ||
                activePathname.startsWith(`${item.href}/`) ||
                (item.items && item.items.some((subItem: any) => activePathname.startsWith(item.href) || activePathname === subItem.href))

            const linkContent = (
              <Link
                href={item.href}
                prefetch={true}
                onMouseEnter={() => prefetchRouteData(item.href)}
                onFocus={() => prefetchRouteData(item.href)}
                onClick={() => onLinkClick(item.href)}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "group relative flex h-9.5 items-center rounded-lg pl-3 pr-2.5 text-[13px] font-medium transition-all duration-150 overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-amber-400/50",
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
                    isActive ? "h-5 opacity-100 shadow-[0_0_8px_rgba(245,187,64,0.6)]" : "h-0 opacity-0"
                  )}
                />
                <item.icon
                  className={cn(
                    "h-[18px] w-[18px] shrink-0 transition-colors duration-150",
                    isActive ? "text-amber-400" : "text-white/65 group-hover:text-amber-300"
                  )}
                />
                <span
                  className={cn(
                    "ml-3 truncate whitespace-nowrap transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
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

export function Sidebar({ role }: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const [pendingNav, setPendingNav] = useState<{ from: string; target: string } | null>(null)
  const [isSigningOut, setIsSigningOut] = useState(false)
  const [isPeeking, setIsPeeking] = useState(false)
  const { collapsed, setCollapsed, mobileOpen, setMobileOpen, expandOnHover } = useSidebar()
  const { user: authUser, logout, isLoggingOut: authLoggingOut } = useAuth()
  const activeLoggingOut = isSigningOut || authLoggingOut

  const rawNavItems = role === "student"
    ? studentNavItems
    : role === "admin"
      ? adminNavItems
      : role === "recruiter"
        ? recruiterNavItems
        : trainerNavItems

  const navItems = rawNavItems.filter((item: any) => {
    if (item.coordinatorOnly && !authUser?.isCoordinator) return false
    if (item.requiredPermission && authUser && !hasStaffPermission(authUser, item.requiredPermission)) return false
    return true
  })

  // Proactively pre-fetch all sidebar routes into browser memory on mount
  useEffect(() => {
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
          "fixed inset-y-0 left-0 z-40 hidden h-dvh flex-col border-r border-white/10 bg-brown-900 shadow-2xl transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] md:flex",
          effectiveCollapsed ? "w-[72px]" : "w-60",
          isPeeking && "shadow-[8px_0_32px_rgba(0,0,0,0.35)]"
        )}
      >
        <NavContent
          role={role}
          navItems={navItems}
          isCollapsed={effectiveCollapsed}
          activePathname={activePathname}
          pendingPathname={pendingPathname}
          activeLoggingOut={activeLoggingOut}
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
          className="absolute -right-3 top-[22px] z-50 flex h-6 w-6 items-center justify-center rounded-full border border-border bg-background text-muted-foreground shadow-md transition-all duration-150 hover:scale-110 hover:border-amber-500/60 hover:text-brown-900 dark:hover:text-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/50 cursor-pointer"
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
            activePathname={activePathname}
            pendingPathname={pendingPathname}
            activeLoggingOut={activeLoggingOut}
            onLinkClick={handleLinkClick}
            onLogout={handleLogout}
          />
        </SheetContent>
      </Sheet>
    </>
  )
}
