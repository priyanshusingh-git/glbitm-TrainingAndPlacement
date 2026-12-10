"use client"

import { useMemo, useState } from "react"
import { motion, useReducedMotion } from "framer-motion"
import { ChevronLeft, ChevronRight, Quote } from "lucide-react"
import { landingTestimonials } from "@/data/landing"
import { cn } from "@/lib/utils"

const PAGE_SIZE = 3
const FILTER_TAGS = ["All", "Product", "IT Services", "PPO", "Core Engg", "Higher Studies"] as const

export default function Testimonials() {
  const [selectedTag, setSelectedTag] = useState<(typeof FILTER_TAGS)[number]>("All")
  const [page, setPage] = useState(0)
  const prefersReducedMotion = useReducedMotion()

  const filteredTestimonials = useMemo(() => {
    if (selectedTag === "All") return landingTestimonials
    return landingTestimonials.filter((item) => item.tag === selectedTag)
  }, [selectedTag])

  const pages = useMemo(() => {
    const chunks: typeof landingTestimonials[] = []
    for (let index = 0; index < filteredTestimonials.length; index += PAGE_SIZE) {
      chunks.push(filteredTestimonials.slice(index, index + PAGE_SIZE))
    }
    return chunks
  }, [filteredTestimonials])

  const totalPages = Math.max(pages.length, 1)
  const safePage = Math.min(page, totalPages - 1)
  const activeItems = pages[safePage] ?? []

  const handleTagChange = (tag: (typeof FILTER_TAGS)[number]) => {
    setSelectedTag(tag)
    setPage(0)
  }

  return (
    <section
      id="alumni"
      className="relative overflow-hidden bg-brown-900 px-4 py-16 text-white sm:px-6 md:px-8 md:py-20 lg:px-[clamp(28px,5vw,80px)] lg:py-24"
    >
      <div className="relative z-10 mx-auto max-w-[1240px]">
        <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-amber-400">
              <span className="h-0.5 w-5 rounded-full bg-gradient-to-r from-amber-700 to-amber-400" />
              Alumni Speak
            </div>
            <h2 className="section-display-inverse">
              Success Stories From
              <br />
              <span className="text-amber-400 italic">Our Graduates</span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
            {/* Filter Pills */}
            <div
              role="tablist"
              aria-label="Filter alumni stories by track"
              className="flex flex-wrap items-center gap-1 rounded-sm border border-white/10 bg-white/[0.04] p-1"
            >
              {FILTER_TAGS.map((tag) => {
                const isActive = selectedTag === tag
                return (
                  <button
                    key={tag}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => handleTagChange(tag)}
                    className={cn(
                      "relative isolate cursor-pointer rounded-sm px-2.5 py-1.5 font-mono text-[10.5px] font-semibold transition-colors",
                      isActive ? "text-brown-900" : "text-white/75 hover:text-white"
                    )}
                  >
                    {isActive && !prefersReducedMotion && (
                      <motion.span
                        layoutId="testimonial-filter-pill"
                        transition={{ type: "spring", stiffness: 380, damping: 30 }}
                        className="absolute inset-0 z-0 rounded-sm bg-amber-500"
                      />
                    )}
                    {isActive && prefersReducedMotion && (
                      <span className="absolute inset-0 z-0 rounded-sm bg-amber-500" />
                    )}
                    <span className="relative z-10">{tag}</span>
                  </button>
                )
              })}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Previous testimonials"
                  onClick={() => setPage((current) => Math.max(current - 1, 0))}
                  disabled={safePage === 0}
                  className="grid h-10 w-10 cursor-pointer place-items-center rounded-full border border-white/15 bg-white/[0.06] text-white transition hover:border-amber-500 hover:bg-amber-500 hover:text-brown-900 disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <span className="min-w-11 text-center font-mono text-xs font-semibold text-white/75 tabular-nums">
                  {safePage + 1} / {totalPages}
                </span>
                <button
                  type="button"
                  aria-label="Next testimonials"
                  onClick={() => setPage((current) => Math.min(current + 1, totalPages - 1))}
                  disabled={safePage === totalPages - 1}
                  className="grid h-10 w-10 cursor-pointer place-items-center rounded-full border border-white/15 bg-white/[0.06] text-white transition hover:border-amber-500 hover:bg-amber-500 hover:text-brown-900 disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Mobile horizontal scroll strip with right-fade mask; Desktop grid */}
        <div className="overflow-hidden rounded-lg">
          <div className="hide-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 [mask-image:linear-gradient(to_right,white_85%,transparent)] md:grid md:grid-cols-2 md:pb-0 md:[mask-image:none] lg:grid-cols-3">
            {activeItems.map((testimonial, index, list) => (
              <article
                key={`${testimonial.name}-${testimonial.company}`}
                className={cn(
                  "relative flex min-w-[84vw] snap-center flex-col justify-between overflow-hidden rounded-md border border-white/12 bg-white/[0.05] p-6 backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-500/30 hover:bg-white/[0.08] md:min-w-0",
                  list.length === 3 &&
                    index === 2 &&
                    "md:col-span-2 md:mx-auto md:w-full md:max-w-[calc(50%-0.5rem)] lg:col-span-1 lg:max-w-none"
                )}
              >
                <div>
                  <div className="mb-4 flex flex-wrap items-center gap-2 border-b border-white/10 pb-3.5">
                    <div className="font-display text-[22px] font-bold tracking-[-0.02em] text-amber-400 tabular-nums">
                      {testimonial.package}
                    </div>
                    <span className="ml-auto rounded-sm border border-amber-500/25 bg-amber-500/12 px-2.5 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                      {testimonial.company}
                    </span>
                    <span className="rounded-sm bg-white/10 px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.05em] text-white/80">
                      {testimonial.tag}
                    </span>
                  </div>

                  <Quote className="mb-2.5 h-5 w-5 text-amber-400/50" aria-hidden="true" />
                  <p className="text-[13px] italic leading-[1.78] text-white/85">
                    &ldquo;{testimonial.quote}&rdquo;
                  </p>
                </div>

                <div className="mt-6 flex items-center gap-3 border-t border-white/10 pt-4">
                  <div
                    className={cn(
                      "grid h-9 w-9 shrink-0 place-items-center rounded-sm bg-gradient-to-br font-display text-xs font-bold text-white",
                      testimonial.accent
                    )}
                  >
                    {testimonial.initial}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-white">{testimonial.name}</div>
                    <div className="truncate font-mono text-[10px] text-white/70">{testimonial.meta}</div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>

        {totalPages > 1 && (
          <div className="mt-5 flex justify-center gap-1">
            {pages.map((_, index) => (
              <button
                key={index}
                type="button"
                aria-label={`Go to testimonial page ${index + 1}`}
                onClick={() => setPage(index)}
                className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center px-1.5"
              >
                <span
                  className={cn(
                    "h-1.5 rounded-full transition-all",
                    safePage === index ? "w-6 bg-amber-500" : "w-1.5 bg-white/25 hover:bg-white/45"
                  )}
                />
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
