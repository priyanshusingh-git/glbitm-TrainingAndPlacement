"use client"

import { Award } from "lucide-react"
import { certificationTracks, trainingModules } from "@/data/landing"
import { AnimatedSection } from "@/components/ui/AnimatedSection"
import { LandingIcon } from "@/components/sections/LandingIcon"

export default function ForYou() {
  return (
    <section
      id="training"
      className="bg-brown-50 px-4 py-16 sm:px-6 md:px-8 md:py-20 lg:px-[clamp(28px,5vw,80px)] lg:py-24"
    >
      <div className="mx-auto max-w-[1240px]">
        <div className="mb-10 grid gap-4 lg:mb-12 lg:grid-cols-2 lg:items-end lg:gap-10">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-amber-700">
              <span className="h-0.5 w-5 rounded-full bg-gradient-to-r from-amber-700 to-amber-400" />
              T&amp;P Training Cell
            </div>
            <h2 className="section-h2">
              Year-Round Training
              <br />
              <span className="text-brown-700 italic">For Placement Success</span>
            </h2>
          </div>
          <p className="max-w-[33rem] text-sm leading-[1.8] text-muted-foreground lg:justify-self-end">
            Not last-minute pre-season cramming. A structured four-year curriculum across aptitude, core engineering, and executive communication anchored to real recruiter scorecards.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1.08fr_0.92fr] lg:items-start lg:gap-10">
          {/* Left Column: Training Curriculum Rows */}
          <AnimatedSection className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
            {trainingModules.map((module) => (
              <article
                key={module.title}
                className="group flex items-start gap-3.5 rounded-md border border-border bg-card p-4 shadow-[var(--shadow-sm)] transition-all duration-200 hover:translate-x-1 hover:border-brown-700/35 hover:shadow-[var(--shadow-md)]"
              >
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-sm bg-brown-800 text-amber-400 transition-transform duration-200 group-hover:scale-105">
                  <LandingIcon name={module.icon} className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-[17px] font-bold leading-snug tracking-[-0.015em] text-brown-900">
                      {module.title}
                    </h3>
                    <span className="rounded-sm bg-brown-100 px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.08em] text-brown-800">
                      {module.tag}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[12px] leading-[1.68] text-muted-foreground">
                    {module.description}
                  </p>
                </div>
              </article>
            ))}
          </AnimatedSection>

          {/* Right Column: Industry Certifications Bento Card */}
          <AnimatedSection delay={1} className="lg:sticky lg:top-24">
            <div className="rounded-lg border border-border bg-card p-5 shadow-[var(--shadow-md)] sm:p-6">
              <div className="mb-5 flex items-center justify-between gap-3 border-b border-border pb-4">
                <div>
                  <div className="inline-flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-amber-700">
                    <Award className="h-3.5 w-3.5" aria-hidden="true" />
                    Industry Credentials
                  </div>
                  <h3 className="mt-1 font-display text-2xl font-bold tracking-[-0.02em] text-brown-900">
                    Certification Tracks
                  </h3>
                </div>
                <span className="rounded-sm bg-brown-800 px-2.5 py-1 font-mono text-[10px] font-bold text-amber-400">
                  6 Tracks
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {certificationTracks.map((track) => (
                  <div
                    key={track.title}
                    className="group rounded-md border border-border/80 bg-brown-50/75 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-500/45 hover:bg-card hover:shadow-[var(--shadow-sm)]"
                  >
                    <span className="inline-flex rounded-sm bg-brown-800 px-2.5 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.08em] text-amber-400">
                      {track.badge}
                    </span>
                    <div className="mt-2.5 font-display text-[16px] font-bold leading-snug text-brown-900">
                      {track.title}
                    </div>
                    <p className="mt-1 text-[11.5px] leading-[1.6] text-muted-foreground">
                      {track.description}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-5 flex items-center justify-between rounded-md border border-amber-500/25 bg-brown-100/70 px-4 py-3 text-xs">
                <span className="font-medium text-brown-900">
                  Integrated alongside B.Tech, MCA &amp; MBA semesters
                </span>
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-amber-700">
                  Verified
                </span>
              </div>
            </div>
          </AnimatedSection>
        </div>
      </div>
    </section>
  )
}
