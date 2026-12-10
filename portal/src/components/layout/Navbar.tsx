"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { motion, useReducedMotion } from "framer-motion"
import { ArrowRight, ArrowUpRight, Menu, X } from "lucide-react"
import { navLinks } from "@/data/landing"
import { cn } from "@/lib/utils"

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false)
  const [activeSection, setActiveSection] = useState("placements")
  const [progress, setProgress] = useState(0)
  const [shadowed, setShadowed] = useState(false)
  const prefersReducedMotion = useReducedMotion()

  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight

      setShadowed(scrollTop > 24)
      setProgress(maxScroll > 0 ? (scrollTop / maxScroll) * 100 : 0)

      const current = [...navLinks]
        .reverse()
        .find(({ section }) => {
          const node = document.getElementById(section)
          if (!node) return false
          return node.getBoundingClientRect().top <= 160
        })

      setActiveSection(current?.section || "placements")
    }

    handleScroll()
    window.addEventListener("scroll", handleScroll, { passive: true })
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  useEffect(() => {
    document.body.classList.toggle("overflow-hidden", isOpen)
    return () => {
      document.body.classList.remove("overflow-hidden")
    }
  }, [isOpen])

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) setIsOpen(false)
    }
    document.addEventListener("keydown", handleEscape)
    return () => document.removeEventListener("keydown", handleEscape)
  }, [isOpen])

  return (
    <>
      <nav
        aria-label="Primary navigation"
        className={cn(
          "fixed inset-x-0 top-0 z-[600] flex h-[70px] items-center justify-between border-b transition-all duration-300 px-[clamp(16px,5vw,80px)] backdrop-blur-xl",
          shadowed
            ? "border-amber-500/20 bg-brown-900/95 shadow-[0_10px_40px_rgba(18,10,5,0.45)]"
            : "border-white/10 bg-brown-900/80"
        )}
      >
        <progress
          aria-hidden="true"
          className="nav-progress pointer-events-none absolute bottom-0 left-0 h-0.5 w-full"
          max={100}
          value={progress}
        />

        <Link href="/" className="group inline-flex min-h-11 items-center gap-3 no-underline">
          <div className="relative h-10 w-[52px] overflow-hidden rounded-sm border border-white/15 bg-white/5 shadow-[var(--shadow-sm)] transition-transform duration-200 group-hover:scale-[1.03]">
            <Image
              src="/glbitm-logo.png"
              alt="GL Bajaj logo"
              fill
              sizes="52px"
              className="object-cover object-center"
              priority
            />
          </div>
          <div>
            <div className="text-[13.5px] font-semibold leading-[1.2] text-white">GL Bajaj Institute</div>
            <div className="mt-0.5 font-mono text-[9px] font-medium uppercase tracking-[0.22em] text-amber-400">
              Training &amp; Placement
            </div>
          </div>
        </Link>

        <button
          type="button"
          aria-expanded={isOpen}
          aria-label={isOpen ? "Close menu" : "Open menu"}
          onClick={() => setIsOpen((current) => !current)}
          className="grid h-11 w-11 place-items-center rounded-sm border border-white/15 bg-white/8 text-white transition hover:border-amber-500/40 hover:bg-white/12 lg:hidden"
        >
          {isOpen ? <X size={18} /> : <Menu size={18} />}
        </button>

        <div className="hidden items-center gap-1 lg:flex">
          <div className="flex items-center rounded-sm border border-white/10 bg-white/[0.04] p-1">
            {navLinks.map((link) => {
              const isActive = activeSection === link.section
              return (
                <Link
                  key={link.section}
                  href={link.href}
                  className={cn(
                    "relative isolate rounded-sm px-3 py-1.5 text-[12.5px] font-medium transition-colors",
                    isActive ? "text-amber-400" : "text-white/75 hover:text-white"
                  )}
                >
                  {isActive && !prefersReducedMotion && (
                    <motion.span
                      layoutId="navbar-active-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      className="absolute inset-0 z-0 rounded-sm border border-amber-500/25 bg-white/12"
                    />
                  )}
                  {isActive && prefersReducedMotion && (
                    <span className="absolute inset-0 z-0 rounded-sm border border-amber-500/25 bg-white/12" />
                  )}
                  <span className="relative z-10">{link.name}</span>
                </Link>
              )
            })}
          </div>

          <a
            href="https://www.glbitm.org/placements"
            target="_blank"
            rel="noopener noreferrer"
            className="ml-2 inline-flex items-center gap-1 rounded-sm px-3 py-2 text-[12px] font-medium text-white/75 transition-colors hover:bg-white/8 hover:text-white"
          >
            Brochure
            <ArrowUpRight className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
          </a>

          <Link
            href="/login"
            className="ml-1 inline-flex items-center gap-1.5 rounded-sm bg-amber-500 px-4 py-2 text-[12.5px] font-bold text-brown-900 shadow-[var(--shadow-amber)] transition hover:-translate-y-0.5 hover:bg-amber-400"
          >
            Portal Login
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </nav>

      {isOpen && (
        <div
          aria-hidden="true"
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 top-[70px] z-[580] bg-brown-950/60 backdrop-blur-xs lg:hidden"
        />
      )}

      <div
        className={cn(
          "fixed left-0 right-0 top-[70px] z-[590] border-b border-amber-500/15 bg-brown-900/98 px-5 pb-6 pt-3 backdrop-blur-xl transition-transform duration-300 lg:hidden",
          isOpen ? "translate-y-0" : "-translate-y-[115%]"
        )}
      >
        <div className="flex flex-col">
          {navLinks.map((link) => (
            <Link
              key={link.section}
              href={link.href}
              onClick={() => setIsOpen(false)}
              className={cn(
                "flex min-h-11 items-center justify-between border-b border-white/8 py-0 text-[15px] font-medium text-white/75 transition-colors last:border-b-0 hover:text-white",
                activeSection === link.section && "text-amber-400"
              )}
            >
              <span>{link.name}</span>
              {activeSection === link.section && (
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              )}
            </Link>
          ))}

          <a
            href="https://www.glbitm.org/placements"
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setIsOpen(false)}
            className="flex min-h-11 items-center justify-between border-b border-white/8 py-0 text-[15px] font-medium text-white/75 transition-colors hover:text-white"
          >
            <span>Placement Brochure</span>
            <ArrowUpRight className="h-4 w-4 text-amber-400" aria-hidden="true" />
          </a>

          <Link
            href="/login"
            onClick={() => setIsOpen(false)}
            className="mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-sm bg-amber-500 px-4 text-sm font-bold text-brown-900 shadow-[var(--shadow-amber)] transition hover:bg-amber-400"
          >
            Portal Login
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </>
  )
}
