"use client"

import {
  packageDistribution,
  placementMiniStats,
  placementStats,
  placementTable,
} from "@/data/landing"
import { AnimatedSection } from "@/components/ui/AnimatedSection"
import { cn } from "@/lib/utils"

export default function NumbersBar() {
  return (
    <>
      <section id="placements" className="bg-brown-900 px-4 py-14 text-white sm:px-5 md:px-8 md:py-16 lg:px-[clamp(28px,5vw,80px)] lg:py-20 xl:px-[clamp(40px,6vw,80px)]">
        <div className="mx-auto max-w-[1200px]">
          <div className="mx-auto mb-10 max-w-[40rem] text-center lg:mb-12">
            <div className="mb-3 inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.28em] text-amber-400">
              <span className="h-0.5 w-5 rounded-full bg-gradient-to-r from-amber-700 to-amber-400" />
              Placement Record 2022-25
            </div>
            <h2 className="section-display-inverse">
              Numbers That Speak
              <br />
              <span className="text-amber-400 italic">For Themselves</span>
            </h2>
            <p className="mx-auto mt-4 max-w-[32rem] text-sm leading-[1.85] text-white/46">
              Consistent year-on-year growth across packages, recruiters, and students placed, with outcomes validated through the institute's published placement record.
            </p>
          </div>

          <AnimatedSection className="grid overflow-hidden rounded-[24px] border border-white/8 bg-white/4 grid-cols-2 lg:grid-cols-4">
            {placementStats.map((stat, index) => (
              <div
                key={stat.label}
                className={cn(
                  "p-5 sm:p-6 lg:p-8",
                  "border-b border-white/6 lg:border-b-0",
                  index >= 2 && "border-b-0",
                  index % 2 === 0 && "border-r border-white/6",
                  index === 1 && "lg:border-r lg:border-white/6"
                )}
              >
                <div className="mb-4 h-0.5 w-6 rounded-full bg-gradient-to-r from-amber-700 to-amber-400" />
                <div
                  aria-label={stat.ariaLabel}
                  className="font-display text-[40px] font-bold leading-none tracking-[-0.04em] text-white lg:text-[52px]"
                >
                  {stat.prefix && <span className="mr-0.5 text-[0.52em] font-semibold text-white/45">{stat.prefix}</span>}
                  {stat.value}
                  {stat.suffix && <span className="ml-0.5 text-[0.46em] font-bold text-amber-400">{stat.suffix}</span>}
                </div>
                <div className="mt-3 text-[10px] font-semibold uppercase tracking-[0.1em] text-white/70">{stat.label}</div>
                <div className="mt-1 text-[10px] italic text-white/60 lg:block">{stat.note}</div>
              </div>
            ))}
          </AnimatedSection>

          {/* Mobile stacked cards (< 768px) */}
          <div className="mt-9 space-y-3 md:hidden">
            {placementTable.map((row) => (
              <article
                key={row.batch}
                className="rounded-md border border-white/10 bg-white/[0.04] p-4"
              >
                <div className="flex items-center justify-between gap-2 border-b border-white/8 pb-2.5">
                  <span className="font-display text-xl font-bold text-white">{row.batch}</span>
                  <span className="inline-flex whitespace-nowrap rounded-full border border-amber-500/15 bg-amber-500/13 px-3 py-1 text-[9.5px] font-bold uppercase tracking-[0.05em] text-amber-300">
                    {row.status}
                  </span>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs">
                  <div>
                    <dt className="text-[10px] uppercase tracking-[0.12em] text-white/40">Highest</dt>
                    <dd className="mt-0.5 font-display text-lg font-bold text-amber-400">{row.highest}</dd>
                  </div>
                  <div>
                    <dt className="text-[10px] uppercase tracking-[0.12em] text-white/40">Average</dt>
                    <dd className="mt-0.5 font-display text-lg font-bold text-white">{row.average}</dd>
                  </div>
                  <div>
                    <dt className="text-[10px] uppercase tracking-[0.12em] text-white/40">Median</dt>
                    <dd className="mt-0.5 font-medium text-white/80 tabular-nums">{row.median}</dd>
                  </div>
                  <div>
                    <dt className="text-[10px] uppercase tracking-[0.12em] text-white/40">Recruiters</dt>
                    <dd className="mt-0.5 font-medium text-white/80">{row.recruiters}</dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-[10px] uppercase tracking-[0.12em] text-white/40">Students Placed</dt>
                    <dd className="mt-0.5 font-medium text-white/80">{row.placed}</dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>

          {/* Tablet/Desktop table (>= 768px) */}
          <div className="mt-9 hidden overflow-x-auto rounded-md border border-white/6 md:block" tabIndex={0} role="region" aria-label="Placement record table">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-white/7">
                  {["Batch", "Highest Package", "Average Package", "Median Package", "Students Placed", "Recruiters", "Status"].map((heading) => (
                    <th
                      key={heading}
                      className="px-2 py-3 text-left text-[9.5px] font-semibold uppercase tracking-[0.1em] text-white/65 lg:px-4 lg:text-[10px] lg:tracking-[0.14em]"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {placementTable.map((row) => (
                  <tr key={row.batch} className="border-b border-white/4 last:border-b-0 hover:bg-white/[0.025]">
                    <td className="whitespace-nowrap px-2 py-3 text-[11.5px] text-white/80 lg:px-4 lg:text-[12.5px]">
                      <span className="font-display text-base font-bold text-white lg:text-xl">{row.batch}</span>
                    </td>
                    <td className="whitespace-nowrap px-2 py-3 text-[11.5px] text-white/80 lg:px-4 lg:text-[12.5px]">
                      <span className="font-display text-base font-bold text-amber-400 lg:text-xl">{row.highest}</span>
                    </td>
                    <td className="whitespace-nowrap px-2 py-3 text-[11.5px] text-white/80 lg:px-4 lg:text-[12.5px]">
                      <span className="font-display text-base font-bold text-white lg:text-xl">{row.average}</span>
                    </td>
                    <td className="whitespace-nowrap px-2 py-3 text-[11.5px] text-white/75 tabular-nums lg:px-4 lg:text-[12.5px]">{row.median}</td>
                    <td className="whitespace-nowrap px-2 py-3 text-[11.5px] text-white/75 lg:px-4 lg:text-[12.5px]">{row.placed}</td>
                    <td className="whitespace-nowrap px-2 py-3 text-[11.5px] text-white/75 lg:px-4 lg:text-[12.5px]">{row.recruiters}</td>
                    <td className="px-2 py-3 text-[11.5px] text-white/75 lg:px-4 lg:text-[12.5px]">
                      <span className="inline-flex whitespace-nowrap rounded-full border border-amber-500/15 bg-amber-500/13 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.04em] text-amber-300 lg:px-3 lg:py-1 lg:text-[9.5px] lg:tracking-[0.05em]">
                        {row.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="mt-2 text-[10.5px] text-white/60">
            *2025 season ongoing. Source: published institute placement record.{" "}
            <a
              href="https://www.glbitm.org/placements"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center text-amber-400 transition-colors hover:text-amber-300"
            >
              Full data at glbitm.org →
            </a>
          </p>

          <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_auto]">
            <div>
              <div className="mb-4 inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.28em] text-amber-400">
                <span className="h-0.5 w-5 rounded-full bg-gradient-to-r from-amber-700 to-amber-400" />
                Package Distribution 2024
              </div>

              <div className="space-y-3">
                {packageDistribution.map((item) => (
                  <div key={item.label} className="flex items-center gap-3">
                    <span className="w-20 shrink-0 text-[11.5px] text-white/75">{item.label}</span>
                    <progress
                      aria-label={`${item.label} ${item.value}%`}
                      className={cn("numbers-progress h-1.5 flex-1 overflow-hidden rounded-full", item.accent && "numbers-progress-accent")}
                      max={100}
                      value={item.value}
                    />
                    <span className={cn("w-7 text-right text-[11.5px] font-semibold text-white", item.accent && "text-amber-400")}>
                      {item.value}%
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid gap-2 grid-cols-2 lg:w-[22rem] lg:grid-cols-2">
              {placementMiniStats.map((stat) => (
                <div key={stat.label} className="rounded-md border border-white/7 bg-white/[0.052] px-5 py-5 text-center">
                  <div className="font-display text-[28px] sm:text-[34px] font-bold leading-none tracking-[-0.03em] text-amber-400">
                    {stat.value}
                    <span className="ml-0.5 text-[0.46em]">{stat.suffix}</span>
                  </div>
                  <div className="mt-1.5 text-[9px] sm:text-[10px] uppercase tracking-[0.08em] text-white/60">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
