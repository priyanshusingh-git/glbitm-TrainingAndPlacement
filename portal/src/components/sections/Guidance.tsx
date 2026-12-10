"use client"

import { useState } from "react"
import { ArrowUpRight, ChevronRight } from "lucide-react"
import { guidanceFeatures } from "@/data/landing"
import { AnimatedSection } from "@/components/ui/AnimatedSection"
import { LandingIcon } from "@/components/sections/LandingIcon"
import { cn } from "@/lib/utils"

export default function Guidance() {
  const [expandedId, setExpandedId] = useState<string | null>(guidanceFeatures[1]?.title ?? null)

  return (
    <section
      id="guidance"
      className="bg-brown-50 px-4 py-16 sm:px-6 md:px-8 md:py-20 lg:px-[clamp(28px,5vw,80px)] lg:py-24"
    >
      <div className="mx-auto max-w-[1240px]">
        <div className="mb-10 grid gap-4 lg:mb-12 lg:grid-cols-2 lg:items-end lg:gap-10">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-amber-700">
              <span className="h-0.5 w-5 rounded-full bg-gradient-to-r from-amber-700 to-amber-400" />
              Student Guidance &amp; Support
            </div>
            <h2 className="section-h2">
              Beyond Placement
              <br />
              <span className="text-brown-700 italic">Lifelong Mentorship &amp; Support</span>
            </h2>
          </div>
          <p className="max-w-[33rem] text-sm leading-[1.8] text-muted-foreground lg:justify-self-end">
            The T&amp;P Cell does not stop at the offer letter. Guidance spans higher studies, global alumni mentoring, competitive exam clinics, and venture incubation.
          </p>
        </div>

        <AnimatedSection className="grid grid-cols-2 gap-3 md:grid-cols-2 md:gap-4 lg:grid-cols-3">
          {guidanceFeatures.map((feature) => {
            const isExpanded = expandedId === feature.title
            return (
              <article
                key={feature.title}
                className={cn(
                  "group relative flex flex-col justify-between rounded-md border p-4 shadow-[var(--shadow-sm)] transition-all duration-200 hover:-translate-y-1 hover:shadow-[var(--shadow-md)] md:p-6",
                  feature.highlight
                    ? "border-amber-500/40 bg-brown-100/55 hover:border-amber-500/70"
                    : "border-border bg-card hover:border-brown-700/35",
                  isExpanded && "border-brown-700/45 shadow-[var(--shadow-md)]"
                )}
              >
                <div>
                  {/* Mobile Progressive Disclosure Trigger */}
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => setExpandedId(isExpanded ? null : feature.title)}
                    className="flex min-h-11 w-full cursor-pointer flex-col text-left md:hidden"
                  >
                    <div className="mb-3 flex w-full items-center justify-between gap-2">
                      <div className="grid h-8 w-8 shrink-0 place-items-center rounded-sm bg-brown-800 text-amber-400">
                        <LandingIcon name={feature.icon} className="h-4 w-4" />
                      </div>
                      <ChevronRight
                        aria-hidden="true"
                        className={cn(
                          "h-4 w-4 shrink-0 text-amber-700 transition-transform duration-200",
                          isExpanded && "rotate-90"
                        )}
                      />
                    </div>
                    <h3 className="font-display text-[15.5px] font-bold leading-snug tracking-[-0.02em] text-brown-900">
                      {feature.title}
                    </h3>
                  </button>

                  {/* Desktop & Tablet Header */}
                  <div className="hidden md:block">
                    <div className="mb-4 flex items-center justify-between gap-2">
                      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-sm bg-brown-800 text-amber-400 transition-transform duration-200 group-hover:scale-105">
                        <LandingIcon name={feature.icon} className="h-4.5 w-4.5" />
                      </div>
                      {feature.highlight && (
                        <span className="rounded-sm border border-amber-500/30 bg-amber-500/15 px-2.5 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.08em] text-amber-700">
                          900+ Alumni
                        </span>
                      )}
                    </div>
                    <h3 className="font-display text-[20px] font-bold leading-snug tracking-[-0.02em] text-brown-900">
                      {feature.title}
                    </h3>
                  </div>

                  <p
                    className={cn(
                      "mt-2.5 text-[12px] leading-[1.72] text-muted-foreground md:text-[13px]",
                      isExpanded ? "block" : "hidden md:block"
                    )}
                  >
                    {feature.description}
                  </p>
                </div>

                {feature.cta && (
                  <div className={cn("mt-4 pt-3 border-t border-border/70", isExpanded ? "block" : "hidden md:block")}>
                    <a
                      href={feature.cta.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-9 items-center gap-1.5 text-xs font-bold text-brown-800 transition-colors hover:text-amber-700"
                    >
                      <span>{feature.cta.label}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
                    </a>
                  </div>
                )}
              </article>
            )
          })}
        </AnimatedSection>
      </div>
    </section>
  )
}
