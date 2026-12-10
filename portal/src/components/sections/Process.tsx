"use client"

import { useState } from "react"
import { ChevronRight } from "lucide-react"
import { processSteps } from "@/data/landing"
import { AnimatedSection } from "@/components/ui/AnimatedSection"
import { LandingIcon } from "@/components/sections/LandingIcon"
import { cn } from "@/lib/utils"

export default function Process() {
  const [expandedId, setExpandedId] = useState<string | null>(processSteps[0]?.n ?? null)

  return (
    <section
      id="process"
      className="relative overflow-hidden bg-brown-50 px-4 py-16 sm:px-6 md:px-8 md:py-20 lg:px-[clamp(28px,5vw,80px)] lg:py-24"
    >
      <div className="relative z-10 mx-auto max-w-[1240px]">
        <div className="mb-10 grid gap-4 lg:mb-12 lg:grid-cols-2 lg:items-end lg:gap-10">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-amber-700">
              <span className="h-0.5 w-5 rounded-full bg-gradient-to-r from-amber-700 to-amber-400" />
              Step-by-Step
            </div>
            <h2 className="section-h2">
              The Placement
              <br />
              <span className="text-brown-700 italic">Process</span>
            </h2>
          </div>
          <p className="max-w-[33rem] text-sm leading-[1.8] text-muted-foreground lg:justify-self-end">
            A transparent, year-round journey from eligibility verification to offer acceptance — engineered around student readiness, recruiter coordination, and clarity at every stage.
          </p>
        </div>

        {/* Connected Architectural Stepper Bar (Desktop) */}
        <div className="mb-6 hidden items-center justify-between gap-2 rounded-md border border-border bg-card px-5 py-3 shadow-[var(--shadow-sm)] lg:flex">
          {processSteps.map((step, index) => (
            <div key={step.n} className="flex flex-1 items-center gap-2">
              <div className="flex items-center gap-2">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-sm bg-brown-800 font-mono text-[10px] font-bold text-amber-400">
                  {step.n}
                </span>
                <span className="whitespace-nowrap font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-brown-800">
                  {step.phase}
                </span>
              </div>
              {index < processSteps.length - 1 && (
                <div className="h-px flex-1 bg-gradient-to-r from-amber-500/40 to-border" />
              )}
            </div>
          ))}
        </div>

        {/* Mobile 2-Col Compact Grid + Desktop 3-Col Editorial Cards */}
        <AnimatedSection className="grid grid-cols-2 gap-3 md:grid-cols-2 md:gap-4 lg:grid-cols-3">
          {processSteps.map((step) => {
            const isExpanded = expandedId === step.n
            return (
              <article
                key={step.n}
                className={cn(
                  "group relative overflow-hidden rounded-md border border-border bg-card p-3.5 shadow-[var(--shadow-sm)] transition-all duration-200 hover:-translate-y-1 hover:border-brown-700/35 hover:shadow-[var(--shadow-md)] sm:p-4 md:p-6",
                  isExpanded && "border-brown-700/45 shadow-[var(--shadow-md)]"
                )}
              >
                <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-brown-800 via-brown-700 to-amber-500" />

                {/* Mobile Interactive Header */}
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  onClick={() => setExpandedId(isExpanded ? null : step.n)}
                  className="flex min-h-11 w-full cursor-pointer flex-col text-left md:hidden"
                >
                  <div className="mb-3 flex w-full items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="grid h-8 w-8 shrink-0 place-items-center rounded-sm bg-brown-800 text-amber-400">
                        <LandingIcon name={step.icon} className="h-4 w-4" />
                      </div>
                      <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-amber-700">
                        {step.n}
                      </span>
                    </div>
                    <ChevronRight
                      aria-hidden="true"
                      className={cn(
                        "h-4 w-4 shrink-0 text-amber-700 transition-transform duration-200",
                        isExpanded && "rotate-90"
                      )}
                    />
                  </div>
                  <h3 className="font-display text-[15.5px] font-bold leading-[1.18] tracking-[-0.02em] text-brown-900">
                    {step.t}
                  </h3>
                </button>

                {/* Tablet & Desktop Header */}
                <div className="hidden md:block">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-sm bg-brown-800 text-amber-400 transition-transform duration-200 group-hover:scale-105">
                      <LandingIcon name={step.icon} className="h-4.5 w-4.5" />
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-sm bg-brown-100 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-brown-800">
                        {step.phase}
                      </span>
                      <span className="font-display text-lg font-bold text-amber-700 tabular-nums">
                        {step.n}
                      </span>
                    </div>
                  </div>
                  <h3 className="font-display text-[20px] font-bold leading-[1.15] tracking-[-0.02em] text-brown-900">
                    {step.t}
                  </h3>
                </div>

                <p
                  className={cn(
                    "mt-2.5 text-[12px] leading-[1.72] text-muted-foreground md:text-[13px]",
                    isExpanded ? "block" : "hidden md:block"
                  )}
                >
                  {step.d}
                </p>
              </article>
            )
          })}
        </AnimatedSection>
      </div>
    </section>
  )
}
