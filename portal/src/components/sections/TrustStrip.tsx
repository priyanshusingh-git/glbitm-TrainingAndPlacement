"use client"

import { ArrowUpRight, Phone } from "lucide-react"
import { campusCard, teamMembers } from "@/data/landing"
import { AnimatedSection } from "@/components/ui/AnimatedSection"
import { LandingIcon } from "@/components/sections/LandingIcon"

export default function TrustStrip() {
  return (
    <section
      id="team"
      className="bg-brown-50 px-4 py-16 sm:px-6 md:px-8 md:py-20 lg:px-[clamp(28px,5vw,80px)] lg:py-24"
    >
      <div className="mx-auto max-w-[1240px]">
        <div className="mb-10 grid gap-4 lg:mb-12 lg:grid-cols-2 lg:items-end lg:gap-10">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-amber-700">
              <span className="h-0.5 w-5 rounded-full bg-gradient-to-r from-amber-700 to-amber-400" />
              Meet the Team
            </div>
            <h2 className="section-h2">
              The People Behind
              <br />
              <span className="text-brown-700 italic">Every Placement</span>
            </h2>
          </div>
          <p className="max-w-[33rem] text-sm leading-[1.8] text-muted-foreground lg:justify-self-end">
            The T&amp;P Cell works year-round to orchestrate campus drives, align training tracks, nurture corporate alliances, and guide students through onboarding.
          </p>
        </div>

        <AnimatedSection className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
          {teamMembers.map((member) => (
            <article
              key={member.name}
              className="group flex items-start gap-4 rounded-md border border-border bg-card p-5 shadow-[var(--shadow-sm)] transition-all duration-200 hover:-translate-y-0.5 hover:border-brown-700/35 hover:shadow-[var(--shadow-md)]"
            >
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-md bg-gradient-to-br from-brown-800 to-amber-700 font-display text-base font-bold text-white shadow-[var(--shadow-sm)] transition-transform duration-200 group-hover:scale-105">
                {member.initial}
              </div>

              <div className="min-w-0 flex-1">
                <div className="font-mono text-[9.5px] font-bold uppercase tracking-[0.16em] text-amber-700">
                  {member.role}
                </div>
                <h3 className="mt-1 font-display text-[19px] font-bold leading-tight tracking-[-0.02em] text-brown-900">
                  {member.name}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{member.detail}</p>

                <a
                  href={`tel:${member.phone.replace(/\s+/g, "")}`}
                  className="mt-2 inline-flex min-h-10 items-center gap-1.5 font-mono text-xs font-semibold text-brown-800 transition-colors hover:text-amber-700"
                >
                  <Phone className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
                  <span>{member.phone}</span>
                </a>
              </div>
            </article>
          ))}

          {/* Campus Headquarters Card */}
          <article className="flex items-start gap-4 rounded-md border border-amber-500/25 bg-gradient-to-br from-brown-900 to-brown-800 p-5 text-white shadow-[var(--shadow-md)]">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-md border border-amber-500/30 bg-amber-500/15 text-amber-400">
              <LandingIcon name={campusCard.icon} className="h-5 w-5" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="font-mono text-[9.5px] font-bold uppercase tracking-[0.16em] text-amber-400">
                {campusCard.role}
              </div>
              <h3 className="mt-1 font-display text-[19px] font-bold leading-tight tracking-[-0.02em] text-white">
                {campusCard.name}
              </h3>
              <p className="mt-1.5 text-xs leading-[1.65] text-white/75">{campusCard.description}</p>

              <a
                href={campusCard.website}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex min-h-10 items-center gap-1 font-mono text-xs font-semibold text-amber-400 transition-colors hover:text-amber-300"
              >
                <span>www.glbitm.org</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </article>
        </AnimatedSection>
      </div>
    </section>
  )
}
