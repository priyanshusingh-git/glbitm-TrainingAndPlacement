"use client"

import { useState } from "react"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { ArrowRight, ArrowUpRight, ChevronDown } from "lucide-react"
import { policyGroups } from "@/data/landing"
import { AnimatedSection } from "@/components/ui/AnimatedSection"
import { LandingIcon } from "@/components/sections/LandingIcon"
import { cn } from "@/lib/utils"

export default function Policy() {
  const [activeId, setActiveId] = useState<string>(policyGroups[0].id)
  const [mobileExpandedId, setMobileExpandedId] = useState<string | null>(policyGroups[0].id)
  const prefersReducedMotion = useReducedMotion()

  const activeGroup = policyGroups.find((group) => group.id === activeId) ?? policyGroups[0]

  return (
    <section
      id="policy"
      className="bg-brown-100 px-4 py-16 sm:px-6 md:px-8 md:py-20 lg:px-[clamp(28px,5vw,80px)] lg:py-24"
    >
      <div className="mx-auto max-w-[1240px]">
        <div className="mb-10 grid gap-4 lg:mb-12 lg:grid-cols-2 lg:items-end lg:gap-10">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-amber-700">
              <span className="h-0.5 w-5 rounded-full bg-gradient-to-r from-amber-700 to-amber-400" />
              Fair &amp; Transparent
            </div>
            <h2 className="section-h2">
              Placement Policy &amp;
              <br />
              <span className="text-brown-700 italic">Guidelines</span>
            </h2>
          </div>
          <div className="max-w-[33rem] text-sm leading-[1.8] text-muted-foreground lg:justify-self-end">
            <p>
              Every eligible student receives structured placement support while the Dream Company provision protects upward career mobility.
            </p>
            <a
              href="https://www.glbitm.org/placements"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex min-h-10 items-center gap-1.5 text-xs font-bold uppercase tracking-[0.12em] text-brown-800 transition-colors hover:text-amber-700"
            >
              <span>Read full official policy</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Mobile Progressive Disclosure Accordions (< 768px) */}
        <AnimatedSection className="space-y-3 md:hidden">
          {policyGroups.map((group) => {
            const isExpanded = mobileExpandedId === group.id
            return (
              <article
                key={group.id}
                className="rounded-md border border-border bg-card shadow-[var(--shadow-sm)]"
              >
                <button
                  type="button"
                  onClick={() => setMobileExpandedId(isExpanded ? null : group.id)}
                  className="flex min-h-14 w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left"
                  aria-expanded={isExpanded}
                >
                  <div className="flex items-center gap-3">
                    <div className="grid h-9 w-9 shrink-0 place-items-center rounded-sm bg-brown-800 text-amber-400">
                      <LandingIcon name={group.icon} className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="font-display text-[17px] font-bold tracking-[-0.02em] text-brown-900">
                        {group.title}
                      </h3>
                      <p className="font-mono text-[10px] text-muted-foreground">
                        {group.items.length} guidelines
                      </p>
                    </div>
                  </div>
                  <ChevronDown
                    aria-hidden="true"
                    className={cn(
                      "h-4 w-4 shrink-0 text-amber-700 transition-transform duration-200",
                      isExpanded && "rotate-180"
                    )}
                  />
                </button>

                {isExpanded && (
                  <div className="border-t border-border px-4 pb-4 pt-3">
                    <ul className="space-y-2.5">
                      {group.items.map((item, idx) => (
                        <li
                          key={item}
                          className="flex items-start gap-2.5 text-[12px] leading-[1.65] text-muted-foreground"
                        >
                          <span className="mt-0.5 font-mono text-[10px] font-bold text-amber-700">
                            0{idx + 1}
                          </span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </article>
            )
          })}
        </AnimatedSection>

        {/* Desktop Interactive Governance Explorer (>= 768px) */}
        <AnimatedSection className="hidden gap-6 md:grid md:grid-cols-[0.88fr_1.12fr] lg:gap-8">
          <div role="tablist" aria-label="Placement policy sections" className="flex flex-col gap-2.5">
            {policyGroups.map((group) => {
              const isActive = group.id === activeId
              return (
                <button
                  key={group.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveId(group.id)}
                  className={cn(
                    "relative flex w-full cursor-pointer items-start gap-3.5 rounded-md border p-4 text-left transition-all duration-200",
                    isActive
                      ? "border-brown-800/30 bg-card shadow-[var(--shadow-md)]"
                      : "border-border/80 bg-card/65 hover:border-brown-700/30 hover:bg-card"
                  )}
                >
                  {isActive && !prefersReducedMotion && (
                    <motion.span
                      layoutId="policy-active-rail"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      className="absolute inset-y-3 left-0 w-1 rounded-r-full bg-amber-500"
                    />
                  )}
                  {isActive && prefersReducedMotion && (
                    <span className="absolute inset-y-3 left-0 w-1 rounded-r-full bg-amber-500" />
                  )}

                  <div
                    className={cn(
                      "grid h-10 w-10 shrink-0 place-items-center rounded-sm transition-colors",
                      isActive ? "bg-brown-800 text-amber-400" : "bg-brown-100 text-brown-800"
                    )}
                  >
                    <LandingIcon name={group.icon} className="h-4.5 w-4.5" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-[18px] font-bold tracking-[-0.02em] text-brown-900">
                        {group.title}
                      </h3>
                      <span className="font-mono text-[10px] font-semibold text-amber-700">
                        0{group.items.length} rules
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{group.summary}</p>
                  </div>
                </button>
              )
            })}
          </div>

          <div className="rounded-lg border border-border bg-card p-6 shadow-[var(--shadow-md)] lg:p-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeGroup.id}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-5">
                  <div className="flex items-center gap-3.5">
                    <div className="grid h-11 w-11 place-items-center rounded-sm bg-brown-800 text-amber-400">
                      <LandingIcon name={activeGroup.icon} className="h-5 w-5" />
                    </div>
                    <div>
                      <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-amber-700">
                        Policy Section
                      </span>
                      <h3 className="font-display text-2xl font-bold tracking-[-0.02em] text-brown-900">
                        {activeGroup.title}
                      </h3>
                    </div>
                  </div>
                  <span className="rounded-sm border border-border bg-brown-50 px-3 py-1 font-mono text-[10.5px] font-semibold text-brown-800">
                    {activeGroup.items.length} Active Guidelines
                  </span>
                </div>

                <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                  {activeGroup.summary}
                </p>

                <ul className="mt-6 space-y-3">
                  {activeGroup.items.map((item, idx) => (
                    <li
                      key={item}
                      className="flex items-start gap-3.5 rounded-sm border border-border/70 bg-brown-50/70 px-4 py-3 text-[13px] leading-[1.68] text-foreground"
                    >
                      <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-sm bg-brown-800 font-mono text-[10px] font-bold text-amber-400">
                        0{idx + 1}
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-6 flex items-center justify-between border-t border-border pt-4">
                  <span className="text-xs text-muted-foreground">
                    Applies to all eligible graduating cohorts
                  </span>
                  <a
                    href="#contact"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-brown-800 transition-colors hover:text-amber-700"
                  >
                    <span>Clarify with T&amp;P Office</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </AnimatedSection>
      </div>
    </section>
  )
}
