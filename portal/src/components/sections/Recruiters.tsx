"use client"

import { recruiterCategories, recruiterShowcase } from "@/data/landing"
import { AnimatedSection } from "@/components/ui/AnimatedSection"
import { LandingIcon } from "@/components/sections/LandingIcon"

export default function Recruiters() {
  const marqueeTrack = [...recruiterShowcase, ...recruiterShowcase]

  return (
    <section
      id="recruiters"
      className="bg-brown-50 px-4 py-16 sm:px-6 md:px-8 md:py-20 lg:px-[clamp(28px,5vw,80px)] lg:py-24"
    >
      <div className="mx-auto max-w-[1240px]">
        <div className="mb-10 grid gap-4 lg:mb-12 lg:grid-cols-2 lg:items-end lg:gap-10">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-amber-700">
              <span className="h-0.5 w-5 rounded-full bg-gradient-to-r from-amber-700 to-amber-400" />
              Our Recruiters
            </div>
            <h2 className="section-h2">
              600+ Companies
              <br />
              <span className="text-brown-700 italic">Recruit From GLBITM</span>
            </h2>
          </div>
          <p className="max-w-[33rem] text-sm leading-[1.8] text-muted-foreground lg:justify-self-end">
            From global product engineering giants to consulting, fintech, and core industrial leaders — spanning internships, full-time roles, and super-dream drives.
          </p>
        </div>

        {/* Tiered Sector Matrix */}
        <AnimatedSection className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {recruiterCategories.map((category) => (
            <article
              key={category.title}
              className="group flex flex-col rounded-md border border-border bg-card p-5 shadow-[var(--shadow-sm)] transition-all duration-200 hover:-translate-y-1 hover:border-brown-700/35 hover:shadow-[var(--shadow-md)]"
            >
              <div className="mb-4 flex items-center justify-between gap-2 border-b border-border pb-3.5">
                <div className="flex items-center gap-2.5">
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-sm bg-brown-800 text-amber-400">
                    <LandingIcon name={category.icon} className="h-4 w-4" />
                  </div>
                  <h3 className="font-display text-[17px] font-bold leading-tight text-brown-900">
                    {category.title}
                  </h3>
                </div>
              </div>

              <div className="mb-3 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-amber-700">
                {category.count}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {category.companies.map((company) => (
                  <span
                    key={company}
                    className="rounded-sm border border-border/80 bg-brown-50 px-2.5 py-1 text-[11.5px] font-medium text-brown-900 transition-colors group-hover:border-brown-700/20"
                  >
                    {company}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </AnimatedSection>

        {/* Continuous Marquee Employer Strip */}
        <AnimatedSection delay={1} className="mt-8">
          <div className="pause-on-hover relative overflow-hidden rounded-lg border border-border bg-card py-5 shadow-[var(--shadow-sm)] [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]">
            <div className="flex w-max animate-ticker gap-3 px-4">
              {marqueeTrack.map((company, idx) => (
                <div
                  key={`${company.initial}-${company.name}-${idx}`}
                  className="flex min-w-[165px] items-center gap-3 rounded-md border border-border bg-brown-50/75 px-3.5 py-2.5 transition-colors hover:border-amber-500/45 hover:bg-card"
                >
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-sm bg-brown-800 font-display text-xs font-bold text-amber-400">
                    {company.initial}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-brown-900">{company.name}</div>
                    <div className="font-mono text-[9.5px] uppercase tracking-[0.06em] text-muted-foreground">
                      {company.sector}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </AnimatedSection>

        <p className="mt-5 text-center text-[13px] text-muted-foreground">
          and{" "}
          <strong className="font-display text-[19px] font-bold text-brown-900">588+ more companies</strong>{" "}
          across product engineering, IT services, core manufacturing, consulting, and finance
        </p>
      </div>
    </section>
  )
}
