"use client"

import { ArrowUpRight } from "lucide-react"
import { cdcFeatures, internshipCallout } from "@/data/landing"
import { AnimatedSection } from "@/components/ui/AnimatedSection"
import { LandingIcon } from "@/components/sections/LandingIcon"

export default function CDC() {
  return (
    <section
      id="cdc"
      className="relative overflow-hidden bg-brown-900 px-4 py-16 text-white sm:px-6 md:px-8 md:py-20 lg:px-[clamp(28px,5vw,80px)] lg:py-24"
    >
      <div className="relative z-10 mx-auto max-w-[1240px]">
        <div className="mx-auto mb-10 max-w-[42rem] text-center lg:mb-14">
          <div className="mb-3 inline-flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-amber-400">
            <span className="h-0.5 w-5 rounded-full bg-gradient-to-r from-amber-700 to-amber-400" />
            Career Development Centre
          </div>
          <h2 className="section-display-inverse">
            Skill Enhancement &amp;
            <br />
            <span className="text-amber-400 italic">Training Programmes</span>
          </h2>
          <p className="mx-auto mt-4 max-w-[34rem] text-sm leading-[1.8] text-white/70">
            Hackathons, deployed engineering capstones, and intensive domain bootcamps — structured around what product and consulting hiring panels directly evaluate.
          </p>
        </div>

        <AnimatedSection className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cdcFeatures.map((feature) => (
            <article
              key={feature.title}
              className="group flex flex-col justify-between rounded-md border border-white/10 bg-white/[0.05] p-6 backdrop-blur-sm transition-all duration-200 hover:-translate-y-1 hover:border-amber-500/35 hover:bg-white/[0.08]"
            >
              <div>
                <div className="mb-4 flex items-center justify-between gap-2">
                  <div className="grid h-10 w-10 place-items-center rounded-sm border border-amber-500/25 bg-amber-500/12 text-amber-400 transition-transform duration-200 group-hover:scale-105">
                    <LandingIcon name={feature.icon} className="h-4.5 w-4.5" />
                  </div>
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-amber-300/90">
                    {feature.track}
                  </span>
                </div>

                <h3 className="font-display text-[22px] font-bold leading-[1.15] tracking-[-0.02em] text-white">
                  {feature.title}
                </h3>
                <p className="mt-2.5 text-[12.5px] leading-[1.72] text-white/75">{feature.description}</p>
              </div>

              <div className="mt-5 flex flex-wrap gap-1.5 border-t border-white/10 pt-4">
                {feature.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-sm border border-amber-500/20 bg-amber-500/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-amber-300"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </AnimatedSection>

        {/* 30% PPO Conversion Spotlight Bento */}
        <AnimatedSection
          delay={1}
          className="mt-8 grid items-center gap-6 rounded-lg border border-amber-500/20 bg-white/[0.05] p-6 backdrop-blur-md md:grid-cols-[auto_1fr] lg:mt-10 lg:grid-cols-[auto_1.2fr_0.9fr] lg:gap-8 lg:p-8"
        >
          <div className="text-center md:text-left">
            <div className="font-display text-[52px] font-bold leading-none tracking-[-0.04em] text-amber-400 tabular-nums lg:text-[62px]">
              {internshipCallout.value}
              <span className="ml-0.5 text-[0.44em]">{internshipCallout.suffix}</span>
            </div>
            <div className="mt-2 max-w-[14rem] font-mono text-[10px] uppercase tracking-[0.12em] text-white/75">
              {internshipCallout.label}
            </div>
          </div>

          <div className="border-y border-white/10 py-4 md:border-x md:border-y-0 md:px-6 md:py-0">
            <div className="mb-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-amber-400">
              Internship-to-PPO Pipeline
            </div>
            <p className="text-[13px] leading-[1.8] text-white/80">{internshipCallout.description}</p>
          </div>

          <div className="grid gap-2.5 md:col-span-2 md:grid-cols-2 lg:col-span-1 lg:grid-cols-1">
            {internshipCallout.cards.map((card) => (
              <div
                key={card.title}
                className="flex items-start justify-between gap-3 rounded-md border border-amber-500/20 bg-brown-900/60 px-4 py-3.5"
              >
                <div>
                  <div className="text-xs font-bold text-amber-300">{card.title}</div>
                  <div className="mt-1 text-[11px] leading-relaxed text-white/70">{card.description}</div>
                </div>
                <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
              </div>
            ))}
          </div>
        </AnimatedSection>
      </div>
    </section>
  )
}
