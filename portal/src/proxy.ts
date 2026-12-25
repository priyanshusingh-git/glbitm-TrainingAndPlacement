import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { parseRoleClaim } from "@/lib/auth-claims"
import { applyRateLimitHeaders, generalApiLimiter } from "@/lib/auth-rate-limit"
import { getDashboardPath, SESSION_COOKIE_NAME } from "@/lib/role-cookie"
import { clearSessionCookies, verifyServerSession } from "@/lib/session"
import { validateAuthSecrets } from "@/lib/auth-secrets"

function getIpAddress(request: NextRequest) {
  return (request.headers.get("x-forwarded-for") ?? "127.0.0.1")
    .split(",")[0]
    .trim()
}

function applySecurityHeaders(response: NextResponse) {
  response.headers.set("X-Frame-Options", "SAMEORIGIN")
  response.headers.set("X-Content-Type-Options", "nosniff")
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin")
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
  response.headers.set("X-DNS-Prefetch-Control", "on")

  if (process.env.NODE_ENV === "production") {
    response.headers.set(
      "Strict-Transport-Security",
      "max-age=63072000; includeSubDomains; preload"
    )
  }

  return response
}

function buildContentSecurityPolicy() {
  const scriptSrc = [
    "'self'",
    "'unsafe-inline'",
    "https://hcaptcha.com",
    "https://*.hcaptcha.com",
    "https://va.vercel-scripts.com",
  ]

  if (process.env.NODE_ENV !== "production") {
    scriptSrc.push("'unsafe-eval'")
  }

  return [
    "default-src 'self'",
    // Next.js prerendered pages emit inline hydration scripts without a nonce.
    // Requiring one here blocks the entire client bundle in production.
    `script-src ${scriptSrc.join(" ")}`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: blob: https://res.cloudinary.com https://lh3.googleusercontent.com",
    "connect-src 'self' https://*.googleapis.com https://*.upstash.io https://api.pwnedpasswords.com https://hcaptcha.com https://*.hcaptcha.com https://vitals.vercel-insights.com https://*.ably.io wss://*.ably.io https://*.ably-realtime.com wss://*.ably-realtime.com",
    "frame-src 'self' https://hcaptcha.com https://*.hcaptcha.com",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ")
}

function applyContentSecurityPolicy(
  response: NextResponse
) {
  response.headers.set("Content-Security-Policy", buildContentSecurityPolicy())
  return response
}

function finalizeResponse(response: NextResponse, requestId: string) {
  applySecurityHeaders(response)
  applyContentSecurityPolicy(response)
  response.headers.set("x-request-id", requestId)
  return response
}

let authSecretsValidated = false

// Fast per-instance in-memory limiter for authenticated read-only GET/HEAD requests
// (avoids a cross-region Upstash Redis RTT on every single API fetch).
const LOCAL_GET_WINDOW_MS = 60_000
const LOCAL_GET_LIMIT = 180
const localGetHits = new Map<string, { count: number; resetAt: number }>()

function checkLocalGetLimit(key: string): { success: boolean; remaining: number; reset: number } {
  const now = Date.now()
  if (localGetHits.size > 5000) {
    for (const [k, v] of localGetHits) {
      if (v.resetAt <= now) localGetHits.delete(k)
    }
  }
  const existing = localGetHits.get(key)
  if (!existing || existing.resetAt <= now) {
    const reset = now + LOCAL_GET_WINDOW_MS
    localGetHits.set(key, { count: 1, resetAt: reset })
    return { success: true, remaining: LOCAL_GET_LIMIT - 1, reset }
  }
  existing.count += 1
  return {
    success: existing.count <= LOCAL_GET_LIMIT,
    remaining: Math.max(0, LOCAL_GET_LIMIT - existing.count),
    reset: existing.resetAt,
  }
}

export async function proxy(request: NextRequest) {
  if (!authSecretsValidated) {
    try {
      validateAuthSecrets()
      authSecretsValidated = true
    } catch (err) {
      console.error("[proxy] Auth secrets validation warning:", err)
    }
  }

  const url = request.nextUrl.clone()
  const path = url.pathname
  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID()

  try {

  const protectedRoutes = [
    { prefix: "/student", role: "STUDENT" },
    { prefix: "/admin", role: "ADMIN" },
    { prefix: "/trainer", role: "TRAINER" },
    { prefix: "/recruiter", role: "RECRUITER" },
  ] as const
  const sessionCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value

  let session: {
    uid: string
    role: "ADMIN" | "STUDENT" | "TRAINER" | "RECRUITER"
    mustChangePassword: boolean
  } | null = null

  if (sessionCookie) {
    try {
      const decoded = await verifyServerSession(sessionCookie)
      const role = parseRoleClaim(decoded.role)

      if (!role) {
        throw new Error("Missing role claim")
      }

      session = {
        uid: decoded.uid,
        role,
        mustChangePassword: Boolean(decoded.mustChangePassword),
      }
    } catch {
      if (!path.startsWith("/api") && path !== "/login") {
        const redirectUrl = new URL("/login", request.url)
        if (
          path.startsWith("/student") ||
          path.startsWith("/admin") ||
          path.startsWith("/trainer") ||
          path.startsWith("/recruiter")
        ) {
          redirectUrl.searchParams.set("redirect", path)
        }

        const redirectResponse = NextResponse.redirect(redirectUrl)
        clearSessionCookies(redirectResponse)
        return finalizeResponse(redirectResponse, requestId)
      }

      const response =
        path.startsWith("/api") || path === "/login"
          ? NextResponse.next()
          : NextResponse.redirect(new URL("/login", request.url))
      clearSessionCookies(response)
      return finalizeResponse(response, requestId)
    }
  }

  // Session-aware API rate limiting to support campus Wi-Fi NAT
  try {
    const isRateLimitExempt =
      path.startsWith("/api/auth/") ||
      path === "/api/auth/csrf" ||
      path === "/api/ably/auth" ||
      path.startsWith("/api/ably/")

    const isHeavyEndpoint =
      path.startsWith("/api/students/bulk-import") ||
      path.startsWith("/api/upload") ||
      path.startsWith("/api/search")
    const isReadOnlyMethod = request.method === "GET" || request.method === "HEAD"

    if (path.startsWith("/api") && !isRateLimitExempt) {
      const rateLimitKey = session ? `user:${session.uid}` : `ip:${getIpAddress(request)}`
      const useFastLocalLimiter = Boolean(session && isReadOnlyMethod && !isHeavyEndpoint)
      const result = useFastLocalLimiter
        ? checkLocalGetLimit(rateLimitKey)
        : await generalApiLimiter.limit(rateLimitKey)
      if (!result.success) {
        const retryAfter = Math.max(
          1,
          Math.ceil((Number(result.reset ?? Date.now()) - Date.now()) / 1000)
        )
        const response = NextResponse.json(
          { error: "Too Many Requests", retryAfter },
          { status: 429 }
        )
        if (!useFastLocalLimiter) {
          applyRateLimitHeaders(response, result, retryAfter)
        } else {
          response.headers.set("Retry-After", String(retryAfter))
        }
        return finalizeResponse(response, requestId)
      }
    }
  } catch (error) {
    console.error("[middleware] Rate limiter unavailable:", error)
  }

  // Break any redirect loop if the client explicitly flagged a revoked/expired session on /login
  if (path === "/login" && url.searchParams.get("expired") === "1") {
    const response = NextResponse.next()
    clearSessionCookies(response)
    return finalizeResponse(response, requestId)
  }

  if (session && (path === "/" || path === "/login")) {
    url.pathname = session.mustChangePassword ? "/change-password" : getDashboardPath(session.role)
    return finalizeResponse(NextResponse.redirect(url), requestId)
  }

  if (path === "/change-password") {
    if (!session) {
      url.pathname = "/login"
      return finalizeResponse(NextResponse.redirect(url), requestId)
    }

    if (!session.mustChangePassword) {
      url.pathname = getDashboardPath(session.role)
      return finalizeResponse(NextResponse.redirect(url), requestId)
    }
  }

  const matchedProtectedRoute = protectedRoutes.find((route) => path === route.prefix || path.startsWith(`${route.prefix}/`))
  if (matchedProtectedRoute) {
    if (!session) {
      url.pathname = "/login"
      url.searchParams.set("redirect", path)
      return finalizeResponse(NextResponse.redirect(url), requestId)
    }

    if (session.mustChangePassword && path !== "/change-password") {
      url.pathname = "/change-password"
      return finalizeResponse(NextResponse.redirect(url), requestId)
    }

    if (session.role !== matchedProtectedRoute.role) {
      url.pathname = getDashboardPath(session.role)
      return finalizeResponse(NextResponse.redirect(url), requestId)
    }
  }

  if (path.startsWith("/admin/login") || path.startsWith("/student/login")) {
    url.pathname = "/login"
    return finalizeResponse(NextResponse.redirect(url), requestId)
  }

  const requestHeaders = new Headers(request.headers)
  requestHeaders.set("x-request-id", requestId)

  return finalizeResponse(
    NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    }),
    requestId
  )
  } catch (error) {
    console.error("[proxy] Middleware unhandled error:", error)
    return NextResponse.next()
  }
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sw.js|manifest.webmanifest|icons/|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico|woff|woff2|ttf|css|map)$).*)",
  ],
}
