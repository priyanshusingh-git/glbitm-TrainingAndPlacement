"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { LayoutGrid, LogOut, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  adminNavItems,
  recruiterNavItems,
  studentNavItems,
  trainerNavItems,
  type NavItem,
} from "@/config/nav-items"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import { useAuth } from "@/contexts/auth-context"
import { hasStaffPermission } from "@/lib/staff-permissions"

export type DashboardRole = "student" | "admin" | "trainer" | "recruiter"

type LinkNavItem = Extract<NavItem, { href: string }>

const ROLE_NAV_MAP: Record<DashboardRole, NavItem[]> = {
  student: studentNavItems,
  admin: adminNavItems,
  trainer: trainerNavItems,
  recruiter: recruiterNavItems,
}

const ROOT_PATHS = new Set(["/student", "/admin", "/trainer", "/recruiter"])

function isRouteActive(pathname: string, href: string) {
  if (ROOT_PATHS.has(href)) {
    return pathname === href
  }
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function DashboardBottomNav({ role }: { role: DashboardRole }) {
  const pathname = usePathname()
  const { user, logout, isLoggingOut } = useAuth()
  const [moreOpen, setMoreOpen] = useState(false)

  const { primaryItems, overflowGroups, hasActiveOverflow } = useMemo(() => {
    const items = (ROLE_NAV_MAP[role] || []).filter((item) => {
      if (item.coordinatorOnly && !user?.isCoordinator) return false
      if (item.requiredPermission && !hasStaffPermission(user, item.requiredPermission)) return false
      return true
    })
    const primary: LinkNavItem[] = []
    const groups: { label: string; items: LinkNavItem[] }[] = []
    let currentHeader = "More"

    for (const item of items) {
      if (item.type === "header") {
        currentHeader = item.label
        continue
      }

      if (item.bottomNav) {
        primary.push(item)
        continue
      }

      let group = groups.find((g) => g.label === currentHeader)
      if (!group) {
        group = { label: currentHeader, items: [] }
        groups.push(group)
      }
      group.items.push(item)
    }

    const overflowActive = groups.some((group) =>
      group.items.some((item) => isRouteActive(pathname, item.href))
    )

    return {
      primaryItems: primary,
      overflowGroups: groups,
      hasActiveOverflow: overflowActive,
    }
  }, [role, pathname, user])

  const hasMoreTab = overflowGroups.length > 0
  const totalTabs = primaryItems.length + (hasMoreTab ? 1 : 0)

  if (totalTabs <= 1) {
    return null
  }

  return (
    <>
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed bottom-0 left-0 right-0 z-50 border-t border-border/60 bg-background/95 backdrop-blur-xl lg:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div
          className="grid h-16"
          style={{ gridTemplateColumns: `repeat(${totalTabs}, minmax(0, 1fr))` }}
        >
          {primaryItems.map((item) => {
            const isActive = isRouteActive(pathname, item.href)
            const label = item.bottomNavLabel || item.label
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative flex min-h-[44px] flex-col items-center justify-center gap-1 px-1 text-[10px] font-semibold transition-all active:scale-95",
                  isActive
                    ? "text-amber-600 dark:text-amber-400"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 h-0.5 w-8 rounded-full bg-amber-500"
                  />
                )}
                <item.icon className={cn("h-5 w-5 shrink-0", isActive && "text-amber-500")} />
                <span className="max-w-full truncate">{label}</span>
              </Link>
            )
          })}

          {hasMoreTab && (
            <button
              type="button"
              aria-label="More navigation options"
              aria-expanded={moreOpen}
              onClick={() => setMoreOpen(true)}
              className={cn(
                "relative flex min-h-[44px] flex-col items-center justify-center gap-1 px-1 text-[10px] font-semibold transition-all active:scale-95",
                hasActiveOverflow || moreOpen
                  ? "text-amber-600 dark:text-amber-400"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {(hasActiveOverflow || moreOpen) && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 h-0.5 w-8 rounded-full bg-amber-500"
                />
              )}
              <LayoutGrid
                className={cn(
                  "h-5 w-5 shrink-0",
                  (hasActiveOverflow || moreOpen) && "text-amber-500"
                )}
              />
              <span>More</span>
            </button>
          )}
        </div>
      </nav>

      {hasMoreTab && (
        <Drawer open={moreOpen} onOpenChange={setMoreOpen}>
          <DrawerContent className="max-h-[82vh]">
            <DrawerHeader className="border-b border-border/50 pb-3 text-left">
              <DrawerTitle className="font-display text-lg font-bold text-foreground">
                Quick Navigation
              </DrawerTitle>
              <DrawerDescription className="text-xs text-muted-foreground">
                Access all {role} workspace sections and tools.
              </DrawerDescription>
            </DrawerHeader>

            <div className="overflow-y-auto px-4 py-4 space-y-5">
              {overflowGroups.map((group) => (
                <div key={group.label}>
                  <h4 className="mb-2.5 px-1 text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
                    {group.label}
                  </h4>
                  <div className="grid grid-cols-2 gap-2.5">
                    {group.items.map((item) => {
                      const isActive = isRouteActive(pathname, item.href)
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setMoreOpen(false)}
                          className={cn(
                            "flex min-h-12 items-center gap-3 rounded-md border px-3 py-2.5 text-xs font-semibold transition-colors",
                            isActive
                              ? "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300"
                              : "border-border/70 bg-card text-foreground hover:bg-muted/50"
                          )}
                        >
                          <div
                            className={cn(
                              "flex h-8 w-8 shrink-0 items-center justify-center rounded-sm",
                              isActive
                                ? "bg-amber-500/20 text-amber-600"
                                : "bg-muted text-muted-foreground"
                            )}
                          >
                            <item.icon className="h-4 w-4" />
                          </div>
                          <span className="truncate">{item.label}</span>
                        </Link>
                      )
                    })}
                  </div>
                </div>
              ))}

              <div className="border-t border-border/60 pt-3 pb-2">
                <button
                  type="button"
                  disabled={isLoggingOut}
                  onClick={() => {
                    setMoreOpen(false)
                    logout()
                  }}
                  className="flex min-h-11 w-full items-center justify-center gap-2 rounded-md border border-destructive/25 bg-destructive/5 px-4 py-2.5 text-xs font-bold text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-50"
                >
                  {isLoggingOut ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <LogOut className="h-4 w-4" />
                  )}
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          </DrawerContent>
        </Drawer>
      )}
    </>
  )
}

export function StudentBottomNav() {
  return <DashboardBottomNav role="student" />
}
