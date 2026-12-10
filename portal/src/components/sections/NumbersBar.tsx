"use client"

import { useState } from "react"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { ArrowUpRight } from "lucide-react"
import {
  packageDistribution,
  placementMiniStats,
  placementStats,
  placementTable,
} from "@/data/landing"
import { AnimatedSection } from "@/components/ui/AnimatedSection"
import { LandingIcon } from "@/components/sections/LandingIcon"
import { cn } from "@/lib/utils"

export default function NumbersBar() {
  const [selectedBatch, setSelectedBatch] = useState(placementTable[1]?.batch ?? placementTable[0].batch)
  const prefersReducedMotion = useReducedMotion()

  const activeRow =
    placementTable.find((row) => row.batch === selectedBatch) ?? placementTable[0]

  return (
    <section
      id="placements"
      className="relative overflow-hidden bg-brown-900 px-4 py-16 text-white sm:px-6 md:px-8 md:py-20 lg:px-[clamp(28px,5vw,80px)] lg:py-24"
    >
      <div className="relative z-10 mx-auto max-w-[1240px]">
        <div className="mx-auto mb-10 max-w-[42rem] text-center lg:mb-14">
          <div className="mb-3 inline-flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-amber-400">
            <span className="h-0.5 w-5 rounded-full bg-gradient-to-r from-amber-700 to-amber-400" />
            Placement Record 2022–25
          </div>
          <h2 className="section-display-inverse">
            Numbers That Speak
            <br />
            <span className="text-amber-400 italic">For Themselves</span>
          </h2>
          <p className="mx-auto mt-4 max-w-[34rem] text-sm leading-[1.8] text-white/70">
            Consistent year-on-year growth across compensation tiers, corporate partnerships, and student placement outcomes validated by the institute&apos;s official record.
          </p>
        </div>

        {/* 4-Up KPI Bento Strip */}
        <AnimatedSection className="grid grid-cols-2 overflow-hidden rounded-lg border border-white/12 bg-white/[0.04] backdrop-blur-md lg:grid-cols-4">
          {placementStats.map((stat, index) => (
            <div
              key={stat.label}
              className={cn(
                "group p-5 transition-colors hover:bg-white/[0.04] sm:p-6 lg:p-8",
                index < 2 && "border-b border-white/10 lg:border-b-0",
                index % 2 === 0 && "border-r border-white/10",
                index === 1 && "lg:border-r lg:border-white/10"
              )}
            >
              <div className="mb-4 flex items-center justify-between">
                <div className="grid h-8 w-8 place-items-center rounded-sm border border-amber-500/25 bg-amber-500/12 text-amber-400">
                  <LandingIcon name={stat.icon} className="h-4 w-4" />
                </div>
                <span className="h-0.5 w-6 rounded-full bg-gradient-to-r from-amber-700 to-amber-400 transition-all duration-300 group-hover:w-10" />
              </div>

              <div
                aria-label={stat.ariaLabel}
                className="font-display text-[36px] font-bold leading-none tracking-[-0.04em] text-white tabular-nums sm:text-[42px] lg:text-[50px]"
              >
                {stat.prefix && (
                  <span className="mr-0.5 text-[0.52em] font-semibold text-white/65">{stat.prefix}</span>
                )}
                {stat.value}
                {stat.suffix && (
                  <span className="ml-0.5 text-[0.46em] font-bold text-amber-400">{stat.suffix}</span>
                )}
              </div>
              <div className="mt-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-white/85">
                {stat.label}
              </div>
              <div className="mt-1 font-mono text-[10.5px] text-amber-300/85">{stat.note}</div>
            </div>
          ))}
        </AnimatedSection>

        {/* Interactive Batch Ledger Explorer */}
        <AnimatedSection className="mt-8 rounded-lg border border-white/12 bg-white/[0.03] p-4 sm:p-6">
          <div className="flex flex-col gap-4 border-b border-white/10 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-amber-400">
                Interactive Batch Ledger
              </div>
              <p className="mt-1 text-xs text-white/70">
                Inspect batch-by-batch placement trajectory across recent graduation cohorts.
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Select graduation batch"
              className="flex flex-wrap items-center gap-1.5 rounded-sm border border-white/10 bg-brown-900/70 p-1"
            >
              {placementTable.map((row) => {
                const isSelected = row.batch === selectedBatch
                return (
                  <button
                    key={row.batch}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setSelectedBatch(row.batch)}
                    className={cn(
                      "relative isolate cursor-pointer rounded-sm px-3 py-1.5 font-mono text-xs font-semibold transition-colors",
                      isSelected ? "text-brown-900" : "text-white/75 hover:text-white"
                    )}
                  >
                    {isSelected && !prefersReducedMotion && (
                      <motion.span
                        layoutId="batch-pill"
                        transition={{ type: "spring", stiffness: 400, damping: 32 }}
                        className="absolute inset-0 z-0 rounded-sm bg-amber-500"
                      />
                    )}
                    {isSelected && prefersReducedMotion && (
                      <span className="absolute inset-0 z-0 rounded-sm bg-amber-500" />
                    )}
                    <span className="relative z-10">Batch {row.batch}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Spotlight Card for Active Batch */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeRow.batch}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
              transition={{ duration: 0.24 }}
              className="mt-4 grid gap-4 rounded-md border border-amber-500/20 bg-brown-900/60 p-4 sm:p-5 lg:grid-cols-[1.2fr_2fr] lg:items-center"
            >
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="font-display text-2xl font-bold text-white">
                    Class of {activeRow.batch}
                  </span>
                  <span className="rounded-sm border border-amber-500/30 bg-amber-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-amber-300">
                    {activeRow.status}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-white/75">{activeRow.highlight}</p>
              </div>

              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-sm border border-white/10 bg-white/[0.04] p-3">
                  <dt className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-white/65">Highest</dt>
                  <dd className="mt-1 font-display text-xl font-bold text-amber-400 tabular-nums">
                    {activeRow.highest}
                  </dd>
                </div>
                <div className="rounded-sm border border-white/10 bg-white/[0.04] p-3">
                  <dt className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-white/65">Average</dt>
                  <dd className="mt-1 font-display text-xl font-bold text-white tabular-nums">
                    {activeRow.average}
                  </dd>
                </div>
                <div className="rounded-sm border border-white/10 bg-white/[0.04] p-3">
                  <dt className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-white/65">Median</dt>
                  <dd className="mt-1 font-display text-lg font-bold text-white/90 tabular-nums">
                    {activeRow.median}
                  </dd>
                </div>
                <div className="rounded-sm border border-white/10 bg-white/[0.04] p-3">
                  <dt className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-white/65">Recruiters</dt>
                  <dd className="mt-1 font-display text-xl font-bold text-white tabular-nums">
                    {activeRow.recruiters}
                  </dd>
                </div>
              </dl>
            </motion.div>
          </AnimatePresence>

          {/* Mobile Stacked Batch Cards */}
          <div className="mt-4 space-y-2.5 md:hidden">
            {placementTable.map((row) => {
              const isSelected = row.batch === selectedBatch
              return (
                <button
                  key={row.batch}
                  type="button"
                  onClick={() => setSelectedBatch(row.batch)}
                  className={cn(
                    "w-full rounded-md border p-4 text-left transition-colors",
                    isSelected
                      ? "border-amber-500/40 bg-white/[0.07]"
                      : "border-white/10 bg-white/[0.03]"
                  )}
                >
                  <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
                    <span className="font-display text-lg font-bold text-white">Batch {row.batch}</span>
                    <span className="rounded-sm border border-amber-500/20 bg-amber-500/12 px-2.5 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.06em] text-amber-300">
                      {row.status}
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <div className="font-mono text-[9px] uppercase text-white/60">Highest</div>
                      <div className="mt-0.5 font-display text-base font-bold text-amber-400 tabular-nums">
                        {row.highest}
                      </div>
                    </div>
                    <div>
                      <div className="font-mono text-[9px] uppercase text-white/60">Average</div>
                      <div className="mt-0.5 font-display text-base font-bold text-white tabular-nums">
                        {row.average}
                      </div>
                    </div>
                    <div>
                      <div className="font-mono text-[9px] uppercase text-white/60">Placed</div>
                      <div className="mt-0.5 font-medium text-white/85">{row.placed}</div>
                    </div>
                  </div>
                </button>
              )
            })}
          </div>

          {/* Desktop Comparative Table */}
          <div
            className="mt-4 hidden overflow-x-auto rounded-md border border-white/10 md:block"
            tabIndex={0}
            role="region"
            aria-label="Placement record comparison table"
          >
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-white/10 bg-white/[0.03]">
                  {[
                    "Batch",
                    "Highest Package",
                    "Average Package",
                    "Median Package",
                    "Students Placed",
                    "Recruiters",
                    "Status",
                  ].map((heading) => (
                    <th
                      key={heading}
                      className="px-3 py-3 text-left font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-white/70 lg:px-4"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {placementTable.map((row) => {
                  const isSelected = row.batch === selectedBatch
                  return (
                    <tr
                      key={row.batch}
                      onClick={() => setSelectedBatch(row.batch)}
                      className={cn(
                        "cursor-pointer border-b border-white/[0.06] transition-colors last:border-b-0",
                        isSelected ? "bg-amber-500/[0.08]" : "hover:bg-white/[0.03]"
                      )}
                    >
                      <td className="whitespace-nowrap px-3 py-3.5 lg:px-4">
                        <span className="font-display text-lg font-bold text-white tabular-nums">{row.batch}</span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5 lg:px-4">
                        <span className="font-display text-lg font-bold text-amber-400 tabular-nums">
                          {row.highest}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5 lg:px-4">
                        <span className="font-display text-lg font-bold text-white tabular-nums">
                          {row.average}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-xs font-medium text-white/80 tabular-nums lg:px-4">
                        {row.median}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-xs font-medium text-white/80 lg:px-4">
                        {row.placed}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-xs font-medium text-white/80 tabular-nums lg:px-4">
                        {row.recruiters}
                      </td>
                      <td className="px-3 py-3.5 lg:px-4">
                        <span className="inline-flex whitespace-nowrap rounded-sm border border-amber-500/25 bg-amber-500/12 px-2.5 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.06em] text-amber-300">
                          {row.status}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-white/65">
            <span>*2025 season ongoing. Source: published institute placement record.</span>
            <a
              href="https://www.glbitm.org/placements"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-9 items-center gap-1 font-medium text-amber-400 transition-colors hover:text-amber-300"
            >
              <span>Full data at glbitm.org</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </AnimatedSection>

        {/* Bottom Split Bento: Compensation Distribution + Velocity Metrics */}
        <AnimatedSection className="mt-6 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="rounded-lg border border-white/12 bg-white/[0.04] p-5 sm:p-6">
            <div className="mb-5 flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.24em] text-amber-400">
                <span className="h-0.5 w-5 rounded-full bg-gradient-to-r from-amber-700 to-amber-400" />
                Package Distribution 2024
              </div>
              <span className="font-mono text-[10px] text-white/65">Share of Offers (%)</span>
            </div>

            <div className="space-y-4">
              {packageDistribution.map((item) => (
                <div key={item.label} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-mono text-xs font-semibold text-white tabular-nums">
                        {item.label}
                      </span>
                      <span className="hidden text-[11px] text-white/60 sm:inline">{item.shareNote}</span>
                    </div>
                    <span
                      className={cn(
                        "font-mono text-xs font-bold tabular-nums",
                        item.accent ? "text-amber-400" : "text-white/85"
                      )}
                    >
                      {item.value}%
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label={`${item.label} distribution`}
                    aria-valuenow={item.value}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="h-2 w-full overflow-hidden rounded-full bg-white/[0.08]"
                  >
                    <div
                      style={{ width: `${Math.max(item.value * 2.1, 8)}%` }}
                      className={cn(
                        "h-full rounded-full transition-all duration-700",
                        item.accent
                          ? "bg-gradient-to-r from-amber-700 to-amber-400 shadow-[0_0_14px_rgba(232,160,32,0.45)]"
                          : "bg-gradient-to-r from-brown-600 to-amber-500"
                      )}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {placementMiniStats.map((stat) => (
              <div
                key={stat.label}
                className="flex flex-col justify-between rounded-md border border-white/10 bg-white/[0.05] p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-500/30 hover:bg-white/[0.08]"
              >
                <div className="h-0.5 w-6 rounded-full bg-gradient-to-r from-amber-700 to-amber-400" />
                <div className="my-3 font-display text-[32px] font-bold leading-none tracking-[-0.03em] text-amber-400 tabular-nums sm:text-[38px]">
                  {stat.value}
                  <span className="ml-0.5 text-[0.46em]">{stat.suffix}</span>
                </div>
                <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-white/75">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </AnimatedSection>
      </div>
    </section>
  )
}
