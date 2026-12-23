"use client";

import React from"react"
import { DashboardLayout } from"@/components/layout/dashboard/dashboard-layout"
import { useAuth } from"@/contexts/auth-context"
import { RouteGuard } from"@/modules/auth/components/route-guard"
import { getImageUrl } from"@/lib/utils"

import type { ServerAuthUser } from "@/lib/server-auth"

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
 <DashboardLayout role="admin" user={adaptedUser} defaultCollapsed={defaultCollapsed}>
 {children}
 </DashboardLayout>
 </RouteGuard>
 )
}
