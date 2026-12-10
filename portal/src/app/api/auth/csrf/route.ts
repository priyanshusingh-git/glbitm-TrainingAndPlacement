import { NextRequest, NextResponse } from "next/server"
import { getOrCreateCsrfToken, setCsrfCookie } from "@/lib/csrf"
import { isCaptchaRequired } from "@/lib/auth-rate-limit"
import { logger } from "@/lib/logger"
import { attachRequestContextHeaders, getIpAddress } from "@/lib/request-context"

export async function GET(req: NextRequest) {
  const csrf = await getOrCreateCsrfToken(req)
  const captchaConfigured = Boolean(
    process.env.HCAPTCHA_SECRET_KEY && process.env.NEXT_PUBLIC_HCAPTCHA_SITE_KEY
  )

  let captchaRequired = false
  if (captchaConfigured) {
    try {
      captchaRequired = await isCaptchaRequired(getIpAddress(req))
    } catch (error) {
      logger.warn("Failed to check CAPTCHA requirement for CSRF endpoint", {
        event: "auth.csrf.captcha_check_failed",
        error,
      })
    }
  }

  const response = NextResponse.json({
    csrfToken: csrf.token,
    captchaRequired,
  })

  response.headers.set("Cache-Control", "no-store")
  setCsrfCookie(response, csrf.signedCookie)

  return attachRequestContextHeaders(req, response)
}
