"use client"

import Link from "next/link"
import { ArrowRight, ArrowUpRight, Sparkles } from "lucide-react"
import { heroBento, heroContent, tickerItems } from "@/data/landing"
import { LandingIcon } from "@/components/sections/LandingIcon"
import { cn } from "@/lib/utils"

export default function HeroSection() {
  const tickerTrack = [...tickerItems, ...tickerItems]
  const maxTrajectory = Math.max(...heroBento.trajectory.map((item) => item.value))

  return (
    <section
      id="hero"
      aria-label="Hero"
      className="relative flex min-h-screen flex-col justify-center overflow-hidden bg-[linear-gradient(155deg,rgb(var(--color-primary-900))_0%,rgb(var(--color-primary-800))_55%,rgb(var(--color-primary-700))_100%)] pb-20 pt-24 sm:pb-24 lg:pb-24 lg:pt-28"
    >
      {/* Warm ambient spotlights */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-hero-gradient" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-28 h-[min(520px,120vw)] w-[min(520px,120vw)] rounded-full bg-amber-500/12 blur-[90px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-12 left-[6%] h-[min(320px,80vw)] w-[min(320px,80vw)] rounded-full bg-white/5 blur-[80px]"
      />

      <div className="relative z-10 mx-auto w-full max-w-[1240px] px-4 sm:px-6 md:px-8 lg:px-[clamp(28px,5vw,64px)]">
        <div className="grid items-center gap-8 lg:grid-cols-[1.08fr_0.92fr] lg:gap-12 xl:gap-16">
          {/* Left Column — Editorial Authority */}
          <div className="animate-fade-up">
            <h1 className="hero-display-inverse max-w-[12.5ch]">
              Where{" "}
              <span className="text-amber-400 italic">{heroContent.emphasis}</span>
              <br />
              Meets Opportunity
            </h1>

            <p className="mt-5 max-w-[34rem] text-[15px] leading-[1.78] text-white/75 md:text-[16px]">
              {heroContent.subtitle}
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href={heroContent.primaryCta.href}
                className="btn-accent group min-h-11 justify-center px-6 py-3.5"
              >
                <span>{heroContent.primaryCta.label}</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
              <Link
                href={heroContent.secondaryCta.href}
                className="btn-ghost-dark min-h-11 justify-center px-6 py-3.5"
              >
                {heroContent.secondaryCta.label}
              </Link>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/10 pt-5">
              {heroContent.quickLinks.map((item) =>
                item.external ? (
                  <a
                    key={item.label}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-9 items-center gap-1.5 text-xs font-medium text-white/75 transition-colors hover:text-amber-400"
                  >
                    <span>{item.label}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                  </a>
                ) : (
                  <Link
                    key={item.label}
                    href={item.href}
                    className="inline-flex min-h-9 items-center gap-1.5 text-xs font-medium text-white/75 transition-colors hover:text-amber-400"
                  >
                    <span>{item.label}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                  </Link>
                )
              )}
            </div>
          </div>

          {/* Right Column — Asymmetric Bento Command Cluster */}
          <div className="animate-fade-up stagger-2">
            <div className="rounded-lg border border-white/12 bg-white/[0.05] p-3.5 shadow-[var(--shadow-lg)] backdrop-blur-xl sm:p-4">
              {/* Ledger Header */}
              <div className="mb-3 flex items-center justify-between px-1.5 pt-0.5">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                  <span className="font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-white/75">
                    {heroBento.cycleLabel}
                  </span>
                </div>
                <span className="rounded-sm border border-amber-500/25 bg-amber-500/12 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-300">
                  {heroBento.cycleTag}
                </span>
              </div>

              {/* Bento Grid */}
              <div className="grid grid-cols-2 gap-2.5">
                {/* Flagship Tile — Domestic & International Peaks */}
                <div className="col-span-2 grid grid-cols-1 gap-3 rounded-md border border-white/10 bg-brown-900/65 p-4 transition-colors hover:border-amber-500/30 sm:grid-cols-2 sm:gap-4">
                  {heroBento.flagshipStats.map((stat, idx) => (
                    <div
                      key={stat.label}
                      className={cn(
                        "flex items-start gap-3",
                        idx === 1 && "border-t border-white/10 pt-3 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0"
                      )}
                    >
                      <div className="grid h-9 w-9 shrink-0 place-items-center rounded-sm border border-amber-500/25 bg-amber-500/12 text-amber-400">
                        <LandingIcon name={stat.icon} className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-display text-[26px] font-bold leading-none tracking-[-0.03em] text-white tabular-nums sm:text-[28px]">
                          <span className="mr-0.5 text-[0.55em] font-semibold text-white/70">{stat.prefix}</span>
                          {stat.value}
                          <span className="ml-1 text-[0.44em] font-bold text-amber-400">{stat.suffix}</span>
                        </div>
                        <div className="mt-1.5 text-[11px] font-semibold text-white/85">{stat.label}</div>
                        <div className="mt-0.5 font-mono text-[10px] text-amber-300/90">{stat.meta}</div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Split Secondary Metric Tiles */}
                {heroBento.secondaryStats.map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-md border border-white/10 bg-white/[0.04] p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-500/30 hover:bg-white/[0.07]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="grid h-7 w-7 place-items-center rounded-sm bg-amber-500/12 text-amber-400">
                        <LandingIcon name={stat.icon} className="h-3.5 w-3.5" />
                      </div>
                      <span className="font-mono text-[9.5px] text-amber-300/90">{stat.delta}</span>
                    </div>
                    <div className="mt-3 font-display text-[24px] font-bold leading-none tracking-[-0.03em] text-white tabular-nums sm:text-[26px]">
                      {stat.prefix && (
                        <span className="mr-0.5 text-[0.55em] font-semibold text-white/70">{stat.prefix}</span>
                      )}
                      {stat.value}
                      <span className="ml-0.5 text-[0.46em] font-bold text-amber-400">{stat.suffix}</span>
                    </div>
                    <div className="mt-1.5 text-[11px] font-medium text-white/75">{stat.label}</div>
                  </div>
                ))}

                {/* Mini Trajectory Visualization Bento Tile */}
                <div className="col-span-2 rounded-md border border-white/10 bg-white/[0.04] p-3.5">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/70">
                      {heroBento.trajectoryLabel}
                    </span>
                    <span className="font-mono text-[10px] font-semibold text-amber-400">2022 → 2025*</span>
                  </div>
                  <div className="grid grid-cols-4 items-end gap-2.5 pt-1">
                    {heroBento.trajectory.map((point) => {
                      const heightPct = Math.round((point.value / maxTrajectory) * 100)
                      const isPeak = point.value === maxTrajectory
                      return (
                        <div key={point.year} className="group flex flex-col items-center gap-1.5">
                          <span
                            className={cn(
                              "font-mono text-[10.5px] font-semibold tabular-nums",
                              isPeak ? "text-amber-400" : "text-white/75"
                            )}
                          >
                            {point.display}
                          </span>
                          <div className="flex h-14 w-full items-end rounded-sm bg-white/[0.05] p-1">
                            <div
                              style={{ height: `${heightPct}%` }}
                              className={cn(
                                "w-full rounded-[3px] transition-all duration-300 group-hover:brightness-110",
                                isPeak
                                  ? "bg-gradient-to-t from-amber-700 to-amber-400 shadow-[0_0_16px_rgba(232,160,32,0.3)]"
                                  : "bg-gradient-to-t from-brown-700 to-amber-500/70"
                              )}
                            />
                          </div>
                          <span className="font-mono text-[9.5px] text-white/65">{point.year}</span>
                        </div>
                      )
                    })}
                  </div>
                </div>

                {/* Quick Pathways Bar */}
                <div className="col-span-2 flex flex-wrap items-center justify-between gap-2 rounded-md border border-white/10 bg-brown-900/55 px-3 py-2.5">
                  <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/65">
                    Quick Access
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {heroBento.pathways.map((pathway) => (
                      <Link
                        key={pathway.label}
                        href={pathway.href}
                        className="inline-flex items-center gap-1 rounded-sm border border-white/12 bg-white/[0.05] px-2.5 py-1 text-[11px] font-semibold text-white/85 transition hover:border-amber-500/40 hover:bg-amber-500/15 hover:text-amber-300"
                      >
                        <span>{pathway.label}</span>
                        <ArrowUpRight className="h-3 w-3 text-amber-400" aria-hidden="true" />
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Continuous Marquee */}
      <div
        className="pause-on-hover absolute bottom-0 left-0 right-0 z-20 overflow-hidden border-t border-white/10 bg-brown-900/70 py-3 backdrop-blur-md"
        aria-hidden="true"
      >
        <div className="flex w-max animate-ticker whitespace-nowrap">
          {tickerTrack.map((item, index) => (
            <div
              key={`${item.value}-${item.label}-${index}`}
              className="inline-flex items-center gap-2.5 border-r border-white/10 px-6 text-xs font-medium text-white/75"
            >
              <strong className="font-display text-[20px] font-bold tracking-[-0.02em] text-amber-400 tabular-nums">
                {item.value}
              </strong>
              <span className="text-white/70">{item.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
