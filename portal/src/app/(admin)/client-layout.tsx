"use client";

import React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { ShieldAlert, ArrowLeft } from "lucide-react"
import { DashboardLayout } from "@/components/layout/dashboard/dashboard-layout"
import { useAuth } from "@/contexts/auth-context"
import { RouteGuard } from "@/modules/auth/components/route-guard"
import { LoadingGrid } from "@/components/ui/loading-states"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { getImageUrl } from "@/lib/utils"
import {
  ALL_STAFF_PERMISSIONS,
  getRequiredPermissionForAdminPath,
  getStaffRoleMeta,
  hasStaffPermission,
} from "@/lib/staff-permissions"
import type { ServerAuthUser } from "@/lib/server-auth"

function AdminPermissionGuard({ children, initialUser }: { children: React.ReactNode; initialUser?: ServerAuthUser | null }) {
  const { user, isLoading } = useAuth()
  const pathname = usePathname()
  const requiredPermission = getRequiredPermissionForAdminPath(pathname)
  const effectiveUser = user ?? initialUser

  // Dashboard, own profile, and updates are always accessible to signed-in staff/admin
  if (!requiredPermission) {
    return <>{children}</>
  }

  // Wait only if neither client auth nor SSR initialUser has hydrated staff permissions
  if (!effectiveUser && isLoading) {
    return (
      <div className="space-y-6 pb-10">
        <LoadingGrid items={4} />
      </div>
    )
  }

  if (!effectiveUser || !hasStaffPermission(effectiveUser, requiredPermission)) {
    const roleMeta = getStaffRoleMeta(effectiveUser?.staffRole)
    const permMeta = ALL_STAFF_PERMISSIONS.find((p) => p.id === requiredPermission)

    return (
      <div className="flex min-h-[60vh] items-center justify-center p-4">
        <Card className="w-full max-w-md border-border/70 bg-card shadow-md">
          <CardContent className="p-6 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md border border-destructive/30 bg-destructive/10 text-destructive">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-lg font-bold text-foreground">Access Restricted</h2>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Your current role does not have permission to open{" "}
                <span className="font-semibold text-foreground">{permMeta?.label || "this section"}</span>.
                Contact the Main T&amp;P Head if you need access.
              </p>
            </div>
            <div className="flex justify-center">
              <Badge variant="outline" className="text-[11px] font-semibold">
                {effectiveUser?.staffPost ? `${effectiveUser.staffPost} · ${roleMeta.shortLabel}` : `Role: ${roleMeta.shortLabel}`}
              </Badge>
            </div>
            <Button asChild size="sm" className="gap-1.5 bg-brown-800 hover:bg-brown-900 text-cream">
              <Link href="/admin">
                <ArrowLeft className="h-3.5 w-3.5" /> Back to Dashboard
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return <>{children}</>
}

export default function AdminClientLayout({
  children,
  defaultCollapsed = false,
  initialUser = null,
}: {
  children: React.ReactNode
  defaultCollapsed?: boolean
  initialUser?: ServerAuthUser | null
}) {
  const { user } = useAuth();
  const activeUser = user ?? initialUser;

  const adaptedUser = {
    name: user?.name || "Admin",
    email: activeUser?.email || "",
    initials: user?.name
      ? user.name
          .trim()
          .split(/\s+/)
          .map((n) => n[0])
          .join("")
          .toUpperCase()
          .substring(0, 2)
      : "AD",
    avatar: getImageUrl(user?.photoUrl),
  };

  return (
    <RouteGuard allowedRoles={["ADMIN"]} initialUser={initialUser}>
      <DashboardLayout role="admin" user={adaptedUser} defaultCollapsed={defaultCollapsed} initialUser={initialUser}>
        <AdminPermissionGuard initialUser={initialUser}>{children}</AdminPermissionGuard>
      </DashboardLayout>
    </RouteGuard>
  )
}
