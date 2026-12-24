"use client"

import React, { useEffect, useRef, useState } from "react"
import { usePathname, useSearchParams } from "next/navigation"

const NAV_START_EVENT = "tnp:navigation-start"

/**
 * Triggers the global top navigation progress bar immediately on programmatic
 * navigations (e.g. router.push calls or button click handlers).
 */
export function startNavigationProgress() {
  if (typeof window === "undefined") return
  window.dispatchEvent(new Event(NAV_START_EVENT))
}

export function NavigationProgress() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const routeKey = `${pathname}?${searchParams?.toString() || ""}`

  const [visible, setVisible] = useState(false)
  const [progress, setProgress] = useState(0)

  const trickleRef = useRef<number | null>(null)
  const finishRef = useRef<number | null>(null)
  const safetyRef = useRef<number | null>(null)
  const prevRouteRef = useRef(routeKey)
  const activeRef = useRef(false)

  const clearTimers = () => {
    if (trickleRef.current) {
      window.clearInterval(trickleRef.current)
      trickleRef.current = null
    }
    if (finishRef.current) {
      window.clearTimeout(finishRef.current)
      finishRef.current = null
    }
    if (safetyRef.current) {
      window.clearTimeout(safetyRef.current)
      safetyRef.current = null
    }
  }

  const complete = () => {
    if (!activeRef.current) return
    clearTimers()
    activeRef.current = false
    setProgress(100)
    finishRef.current = window.setTimeout(() => {
      setVisible(false)
      setProgress(0)
    }, 240)
  }

  const start = () => {
    clearTimers()
    activeRef.current = true
    setVisible(true)
    setProgress(22)

    trickleRef.current = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 88) return prev
        const step = prev < 50 ? 9 : prev < 75 ? 4 : 1.5
        return Math.min(88, prev + step)
      })
    }, 220)

    // Safety cap so the bar never stays stuck if a navigation is cancelled
    safetyRef.current = window.setTimeout(() => {
      complete()
    }, 12000)
  }

  // Complete progress bar as soon as the route changes
  useEffect(() => {
    if (prevRouteRef.current !== routeKey) {
      prevRouteRef.current = routeKey
      complete()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeKey])

  useEffect(() => {
    const onCustomStart = () => start()

    const onDocumentClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0) return
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return

      const anchor = (e.target as HTMLElement | null)?.closest("a[href]") as HTMLAnchorElement | null
      if (!anchor) return
      if (anchor.target && anchor.target !== "_self") return
      if (anchor.hasAttribute("download")) return

      const rawHref = anchor.getAttribute("href")
      if (!rawHref || rawHref.startsWith("#") || rawHref.startsWith("mailto:") || rawHref.startsWith("tel:")) {
        return
      }

      try {
        const targetUrl = new URL(anchor.href, window.location.href)
        if (targetUrl.origin !== window.location.origin) return

        const currentUrl = new URL(window.location.href)
        if (targetUrl.pathname === currentUrl.pathname && targetUrl.search === currentUrl.search) {
          return
        }

        start()
      } catch {
        // Ignore malformed URLs
      }
    }

    window.addEventListener(NAV_START_EVENT, onCustomStart)
    document.addEventListener("click", onDocumentClick, true)

    return () => {
      clearTimers()
      window.removeEventListener(NAV_START_EVENT, onCustomStart)
      document.removeEventListener("click", onDocumentClick, true)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!visible && progress === 0) return null

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-[3px] overflow-hidden bg-transparent"
    >
      <div
        className="h-full bg-gradient-to-r from-brown-800 via-amber-500 to-amber-400 shadow-[0_0_10px_rgba(245,187,64,0.75)] transition-[width,opacity] duration-200 ease-out"
        style={{
          width: `${progress}%`,
          opacity: visible ? 1 : 0,
        }}
      />
    </div>
  )
}
