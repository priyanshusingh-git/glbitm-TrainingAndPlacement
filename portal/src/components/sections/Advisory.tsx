"use client"

import { advisoryMembers } from "@/data/landing"
import { AnimatedSection } from "@/components/ui/AnimatedSection"

export default function Advisory() {
  return (
    <section
      id="advisory"
      className="bg-brown-100 px-4 py-16 sm:px-6 md:px-8 md:py-20 lg:px-[clamp(28px,5vw,80px)] lg:py-24"
    >
      <div className="mx-auto max-w-[1240px]">
        <div className="mb-10 grid gap-4 lg:mb-12 lg:grid-cols-2 lg:items-end lg:gap-10">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-amber-700">
              <span className="h-0.5 w-5 rounded-full bg-gradient-to-r from-amber-700 to-amber-400" />
              Corporate Advisory Board
            </div>
            <h2 className="section-h2">
              Industry Leaders
              <br />
              <span className="text-brown-700 italic">Guide Our Curriculum</span>
            </h2>
          </div>
          <p className="max-w-[33rem] text-sm leading-[1.8] text-muted-foreground lg:justify-self-end">
            Senior engineering and talent acquisition leaders across product and consulting enterprises keep our training roadmap calibrated to current hiring standards.
          </p>
        </div>

        <AnimatedSection className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {advisoryMembers.map((member, index) => (
            <article
              key={member.name}
              className="group relative flex flex-col items-center overflow-hidden rounded-md border border-border bg-card px-4 py-6 text-center shadow-[var(--shadow-sm)] transition-all duration-200 hover:-translate-y-1 hover:border-brown-700/35 hover:shadow-[var(--shadow-md)] sm:px-5 sm:py-7"
            >
              <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-brown-800 to-amber-500 opacity-75 transition-opacity group-hover:opacity-100" />

              <span className="mb-4 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Advisor 0{index + 1}
              </span>

              <div className="mb-4 grid h-14 w-14 place-items-center rounded-md bg-gradient-to-br from-brown-800 to-brown-700 font-display text-lg font-bold text-amber-400 shadow-[var(--shadow-sm)] transition-transform duration-200 group-hover:scale-105">
                {member.initial}
              </div>

              <h3 className="font-display text-[17px] font-bold leading-tight text-brown-900 sm:text-[18px]">
                {member.name}
              </h3>
              <p className="mt-1.5 text-[11.5px] leading-[1.55] text-muted-foreground sm:text-xs">
                {member.role}
              </p>

              <div className="mt-auto pt-4">
                <span className="inline-flex rounded-sm border border-border bg-brown-50 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-brown-800">
                  {member.company}
                </span>
              </div>
            </article>
          ))}
        </AnimatedSection>
      </div>
    </section>
  )
}
