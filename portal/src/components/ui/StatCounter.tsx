'use client'
import { useEffect, useRef } from 'react'

export function StatCounter({ value, suffix = '', decimals = 0 }: { value: number; suffix?: string; decimals?: number }) {
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    let rafId = 0
    let hasAnimated = false

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting || hasAnimated) return
        hasAnimated = true
        observer.disconnect()

        const duration = 1800
        const start = performance.now()

        const tick = (now: number) => {
          const progress = Math.min((now - start) / duration, 1)
          const eased = 1 - Math.pow(1 - progress, 3)
          const current = value * eased
          el.textContent = current.toFixed(decimals) + suffix
          if (progress < 1) {
            rafId = requestAnimationFrame(tick)
          }
        }

        rafId = requestAnimationFrame(tick)
      },
      { rootMargin: '-50px' }
    )

    observer.observe(el)

    return () => {
      observer.disconnect()
      if (rafId) cancelAnimationFrame(rafId)
    }
  }, [value, suffix, decimals])

  return <span ref={ref} className="tabular-nums">0{suffix}</span>
}
