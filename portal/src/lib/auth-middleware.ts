import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/db"
import { parseRoleClaim } from "@/lib/auth-claims"
import {
  hasStaffActionPermission,
  hasStaffPermission,
  type StaffAction,
  type StaffPermission,
} from "@/lib/staff-permissions"
import { logger } from "@/lib/logger"
import { createProblemResponse } from "@/lib/problem-details"
import { getIpAddress, getRequestId, getUserAgent } from "@/lib/request-context"
import { SESSION_COOKIE_NAME } from "@/lib/role-cookie"
import { clearSessionCookies, verifyServerSession } from "@/lib/session"

export type AuthUser = {
 id: string
 email: string
 role: string
 mustChangePassword: boolean
 sessionVersion: number
}

type CachedDbUser = {
  id: string
  email: string
  role: string
  mustChangePassword: boolean
  sessionVersion: number
  isSuspended: boolean
  suspendedReason: string | null
}

const AUTH_USER_CACHE_TTL_MS = 30_000
const authUserCache = new Map<string, { user: CachedDbUser; expiresAt: number }>()

export function invalidateAuthUserCache(userId: string) {
  authUserCache.delete(userId)
}

export async function authenticate(req: NextRequest): Promise<AuthUser | NextResponse> {
  const sessionCookie = req.cookies.get(SESSION_COOKIE_NAME)?.value

  if (!sessionCookie) {
    return createProblemResponse(req, {
      status: 401,
      code: "UNAUTHORIZED",
      title: "Authentication failed",
      detail: "You need to sign in to access this resource.",
    })
  }

  let decodedToken: Awaited<ReturnType<typeof verifyServerSession>>
  try {
    decodedToken = await verifyServerSession(sessionCookie)
  } catch (error) {
    logger.warn("Rejected invalid or expired session", {
      event: "auth.session.invalid",
      requestId: getRequestId(req),
      path: req.nextUrl.pathname,
      method: req.method,
      ip: getIpAddress(req),
      userAgent: getUserAgent(req),
      error,
    })
    const response = createProblemResponse(req, {
      status: 401,
      code: "INVALID_SESSION",
      title: "Authentication failed",
      detail: "Your session is invalid or has expired.",
    })
    clearSessionCookies(response)
    return response
  }

  const userId = decodedToken.uid
  const role = parseRoleClaim(decodedToken.role)

  if (!role) {
    logger.warn("Rejected session with missing role claim", {
      event: "auth.session.invalid_claims",
      requestId: getRequestId(req),
      path: req.nextUrl.pathname,
      method: req.method,
      ip: getIpAddress(req),
      userAgent: getUserAgent(req),
      uid: userId,
    })
    const response = createProblemResponse(req, {
      status: 401,
      code: "INVALID_SESSION",
      title: "Authentication failed",
      detail: "Your session is invalid or has expired.",
    })
    clearSessionCookies(response)
    return response
  }

  let dbUser: CachedDbUser | null = null
  try {
    const now = Date.now()
    const cached = authUserCache.get(userId)

    if (cached && cached.expiresAt > now && cached.user.sessionVersion === decodedToken.sessionVersion) {
      dbUser = cached.user
    } else {
      dbUser = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, email: true, role: true, mustChangePassword: true, sessionVersion: true, isSuspended: true, suspendedReason: true },
      })
      if (dbUser) {
        if (authUserCache.size > 1000) {
          authUserCache.clear()
        }
        authUserCache.set(userId, { user: dbUser, expiresAt: now + AUTH_USER_CACHE_TTL_MS })
      }
    }
  } catch (error) {
    logger.error("Failed to verify session against database", {
      event: "auth.session.db_unavailable",
      requestId: getRequestId(req),
      path: req.nextUrl.pathname,
      method: req.method,
      ip: getIpAddress(req),
      userAgent: getUserAgent(req),
      uid: userId,
      error,
    })
    return createProblemResponse(req, {
      status: 503,
      code: "SERVICE_UNAVAILABLE",
      title: "Service temporarily unavailable",
      detail: "Service is temporarily unavailable. Please try again in a moment.",
    })
  }

  if (!dbUser) {
    logger.warn("Rejected session for missing database user", {
      event: "auth.session.user_missing",
      requestId: getRequestId(req),
      path: req.nextUrl.pathname,
      method: req.method,
      ip: getIpAddress(req),
      userAgent: getUserAgent(req),
      uid: userId,
    })
    const response = createProblemResponse(req, {
      status: 401,
      code: "INVALID_SESSION",
      title: "Authentication failed",
      detail: "Your session is invalid or has expired.",
    })
    clearSessionCookies(response)
    return response
  }

  if (dbUser.isSuspended) {
    return createProblemResponse(req, {
      status: 403,
      code: "ACCOUNT_SUSPENDED",
      title: "Access denied",
      detail:
        dbUser.suspendedReason || "Your account has been suspended. Contact the T&P office.",
    })
  }

  if (decodedToken.sessionVersion !== dbUser.sessionVersion) {
    const response = createProblemResponse(req, {
      status: 401,
      code: "INVALID_SESSION",
      title: "Authentication failed",
      detail: "Your session is invalid or has expired.",
    })
    clearSessionCookies(response)
    return response
  }

  return {
    id: dbUser.id,
    email: decodedToken.email || dbUser.email,
    role: dbUser.role,
    mustChangePassword: dbUser.mustChangePassword,
    sessionVersion: dbUser.sessionVersion,
  }
}

export async function authorize(req: NextRequest, roles: string[]): Promise<AuthUser | NextResponse> {
 const authResult = await authenticate(req)

 if (authResult instanceof NextResponse) {
 return authResult
 }

 if (!roles.includes(authResult.role)) {
 return createProblemResponse(req, {
  status: 403,
  code: "FORBIDDEN",
  title: "Access denied",
  detail: "You do not have permission to access this resource.",
 })
 }

 return authResult
}

/**
 * Authorizes an ADMIN user who holds a specific granular staff permission
 * (SUPER_ADMIN / legacy main admins with no staffRole always pass).
 */
export async function authorizeStaffPermission(
  req: NextRequest,
  permission: StaffPermission
): Promise<AuthUser | NextResponse> {
  return authorizeStaffPermissionAny(req, [permission])
}

/**
 * Authorizes an ADMIN user who holds at least one of the listed granular staff permissions
 * (SUPER_ADMIN / legacy main admins with no staffRole always pass).
 */
export async function authorizeStaffPermissionAny(
  req: NextRequest,
  permissions: StaffPermission[]
): Promise<AuthUser | NextResponse> {
  const authResult = await authorize(req, ["ADMIN"])
  if (authResult instanceof NextResponse) return authResult

  const dbStaff = await prisma.user.findUnique({
    where: { id: authResult.id },
    select: { role: true, staffRole: true, staffPermissions: true },
  })

  if (!permissions.some((p) => hasStaffPermission(dbStaff, p))) {
    return createProblemResponse(req, {
      status: 403,
      code: "FORBIDDEN",
      title: "Access denied",
      detail: `Missing required permission: ${permissions.join(" or ")}.`,
    })
  }

  return authResult
}

/**
 * Authorizes an ADMIN user who holds a granular CRUD action permission
 * (`create` | `update` | `delete`) on a given staff module.
 * Legacy profiles with only the base module token still pass; configured
 * profiles enforce exact action flags.
 */
export async function authorizeStaffAction(
  req: NextRequest,
  permission: StaffPermission,
  action: StaffAction
): Promise<AuthUser | NextResponse> {
  const authResult = await authorize(req, ["ADMIN"])
  if (authResult instanceof NextResponse) return authResult

  const dbStaff = await prisma.user.findUnique({
    where: { id: authResult.id },
    select: { role: true, staffRole: true, staffPermissions: true },
  })

  if (!hasStaffActionPermission(dbStaff, permission, action)) {
    const actionLabel = action === "create" ? "add" : action === "update" ? "modify" : "delete"
    return createProblemResponse(req, {
      status: 403,
      code: "FORBIDDEN",
      title: "Action not permitted",
      detail: `Your role does not have permission to ${actionLabel} records in ${permission}.`,
    })
  }

  return authResult
}
