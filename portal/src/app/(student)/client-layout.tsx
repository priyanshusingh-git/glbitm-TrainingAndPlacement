"use client";

import React from"react"
import { DashboardLayout } from"@/components/layout/dashboard/dashboard-layout"
import { useAuth } from"@/contexts/auth-context"
import { RouteGuard } from"@/modules/auth/components/route-guard"
import { Toaster } from"@/components/ui/toaster"
import { getImageUrl } from"@/lib/utils"
import { PWAInstallBanner } from"@/components/shared/PWAInstallBanner"

import type { ServerAuthUser } from "@/lib/server-auth"

export default function StudentClientLayout({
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
 name: user?.name ||"Student",
 email: activeUser?.email ||"",
 initials: user?.name ? user.name.split("").map((n) => n[0]).join("").substring(0, 2) :"ST",
 avatar: getImageUrl(user?.photoUrl),
 };

 return (
 <RouteGuard allowedRoles={["STUDENT"]} initialUser={initialUser}>
 <DashboardLayout role="student" user={adaptedUser} defaultCollapsed={defaultCollapsed}>
 {children}
 </DashboardLayout>
 <PWAInstallBanner />
 <Toaster />
 </RouteGuard>
 )
}
