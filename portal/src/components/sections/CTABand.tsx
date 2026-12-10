"use client"

import { useState } from "react"
import { ArrowRight, ArrowUpRight, Check, Copy } from "lucide-react"
import { ctaContent } from "@/data/landing"
import { AnimatedSection } from "@/components/ui/AnimatedSection"
import { LandingIcon } from "@/components/sections/LandingIcon"

export default function CTABand() {
  const [copiedValue, setCopiedValue] = useState<string | null>(null)

  const handleCopy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value)
      setCopiedValue(value)
      window.setTimeout(() => {
        setCopiedValue((current) => (current === value ? null : current))
      }, 1800)
    } catch {
      // Clipboard unavailable in restricted context
    }
  }

  return (
    <section
      id="contact"
      className="bg-brown-100 px-4 py-16 sm:px-6 md:px-8 md:py-20 lg:px-[clamp(28px,5vw,80px)] lg:py-24"
    >
      <div className="mx-auto max-w-[1240px]">
        <div className="mb-10 grid gap-4 lg:mb-12 lg:grid-cols-2 lg:items-end lg:gap-10">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-amber-700">
              <span className="h-0.5 w-5 rounded-full bg-gradient-to-r from-amber-700 to-amber-400" />
              {ctaContent.eyebrow}
            </div>
            <h2 className="section-h2">
              Ready to Hire
              <br />
              <span className="text-brown-700 italic">GL Bajaj Talent?</span>
            </h2>
          </div>
          <p className="max-w-[33rem] text-sm leading-[1.8] text-muted-foreground lg:justify-self-end">
            {ctaContent.subtitle}
          </p>
        </div>

        <div className="grid gap-7 lg:grid-cols-[0.95fr_1.05fr] lg:items-stretch lg:gap-10">
          <div>
            <h3 className="mb-4 font-display text-[22px] font-bold tracking-[-0.02em] text-brown-900">
              Placement Office Contacts
            </h3>

            <AnimatedSection className="flex flex-col gap-3">
              {ctaContent.contacts.map((item) => {
                const isCopied = copiedValue === item.value
                return (
                  <div
                    key={item.label}
                    className="flex items-center justify-between gap-3 rounded-md border border-border bg-card p-4 shadow-[var(--shadow-sm)] transition-all duration-200 hover:-translate-y-0.5 hover:border-brown-700/30 hover:shadow-[var(--shadow-md)]"
                  >
                    <a
                      href={item.href}
                      target={item.href.startsWith("http") ? "_blank" : undefined}
                      rel={item.href.startsWith("http") ? "noopener noreferrer" : undefined}
                      className="flex min-w-0 flex-1 items-start gap-3.5"
                    >
                      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-sm bg-brown-800 text-amber-400">
                        <LandingIcon name={item.icon} className="h-4.5 w-4.5" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-mono text-[9.5px] font-bold uppercase tracking-[0.14em] text-amber-700">
                          {item.label}
                        </div>
                        <div className="mt-0.5 truncate font-mono text-[13px] font-semibold text-brown-900">
                          {item.value}
                        </div>
                        <div className="mt-0.5 text-[11.5px] text-muted-foreground">{item.detail}</div>
                      </div>
                    </a>

                    {item.copyable ? (
                      <button
                        type="button"
                        onClick={() => handleCopy(item.value)}
                        aria-label={`Copy ${item.label}`}
                        className="grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-sm border border-border bg-brown-50 text-brown-800 transition-colors hover:border-amber-500/50 hover:bg-amber-500/10 hover:text-amber-700"
                      >
                        {isCopied ? (
                          <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                        ) : (
                          <Copy className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    ) : (
                      <a
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open ${item.label}`}
                        className="grid h-10 w-10 shrink-0 place-items-center rounded-sm border border-border bg-brown-50 text-brown-800 transition-colors hover:border-amber-500/50 hover:bg-amber-500/10 hover:text-amber-700"
                      >
                        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                )
              })}
            </AnimatedSection>
          </div>

          <AnimatedSection className="panel-dark-elevated flex flex-col justify-between rounded-lg p-7 sm:p-8 md:p-9">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-hero-gradient opacity-50" />

            <div className="relative z-10">
              <div className="mb-3 font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-amber-400">
                Recruiter Actions
              </div>
              <h3 className="font-display text-[28px] font-bold leading-[1.1] tracking-[-0.03em] text-white sm:text-[32px]">
                Start a drive, request the brochure,
                <br />
                or connect with the <span className="text-amber-400 italic">placement office</span>.
              </h3>
              <p className="mt-4 max-w-[32rem] text-[14px] leading-[1.8] text-white/75">
                Reach out directly to schedule pre-placement talks, online assessments, campus hiring drives, or 6-month internship pipelines. Our T&amp;P office coordinates end-to-end logistics.
              </p>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <a
                  href={ctaContent.primaryCta.href}
                  className="btn-accent group min-h-11 justify-center whitespace-nowrap px-6 py-3.5"
                >
                  <span>{ctaContent.primaryCta.label}</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </a>
                <a
                  href={ctaContent.secondaryCta.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-ghost-dark min-h-11 justify-center whitespace-nowrap px-6 py-3.5"
                >
                  <span>{ctaContent.secondaryCta.label}</span>
                  <ArrowUpRight className="h-4 w-4 text-amber-400" aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="relative z-10 mt-8 border-t border-white/12 pt-5 font-mono text-[10.5px] uppercase tracking-[0.14em] text-white/65">
              {ctaContent.address}
            </div>
          </AnimatedSection>
        </div>
      </div>
    </section>
  )
}
