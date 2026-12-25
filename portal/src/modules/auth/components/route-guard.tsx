"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/contexts/auth-context";
import { Loader2 } from "lucide-react";

interface RouteGuardProps {
  children: React.ReactNode;
  allowedRoles: ("STUDENT" | "ADMIN" | "TRAINER" | "RECRUITER")[];
  initialUser?: {
    id: string;
    email: string;
    role: "STUDENT" | "ADMIN" | "TRAINER" | "RECRUITER";
    mustChangePassword?: boolean;
  } | null;
}

function getDashboardPath(role: string) {
  switch (role) {
    case "STUDENT": return "/student";
    case "ADMIN": return "/admin";
    case "TRAINER": return "/trainer";
    case "RECRUITER": return "/recruiter";
    default: return "/";
  }
}

export function RouteGuard({ children, allowedRoles, initialUser = null }: RouteGuardProps) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const effectiveUser = user ?? initialUser;
  const effectiveAuthenticated = isAuthenticated || Boolean(initialUser);
  const effectiveLoading = isLoading && !initialUser;

  useEffect(() => {
    if (effectiveLoading) return;
    if (!effectiveAuthenticated) {
      router.replace("/login");
      return;
    }
    if (effectiveUser && !allowedRoles.includes(effectiveUser.role)) {
      router.replace(getDashboardPath(effectiveUser.role));
      return;
    }
    if (effectiveUser?.mustChangePassword && pathname !== "/change-password") {
      router.replace("/change-password");
      return;
    }
  }, [effectiveLoading, effectiveAuthenticated, effectiveUser, router, pathname, allowedRoles]);

  if (effectiveLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" aria-label="Loading" />
      </div>
    );
  }

  if (!effectiveAuthenticated || !effectiveUser || !allowedRoles.includes(effectiveUser.role) || (effectiveUser.mustChangePassword && pathname !== "/change-password")) {
    return null;
  }

  return <>{children}</>;
}
