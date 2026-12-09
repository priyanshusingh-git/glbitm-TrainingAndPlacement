"use client"

import React from "react"
import { Check, Circle, ArrowRight, Trophy, Calendar, MapPin, AlertCircle, Clock, Sparkles } from "lucide-react"
import { cn } from "@/lib/utils"
import { Heading } from "@/components/ui/heading"
import { Badge } from "@/components/ui/badge"

export interface Stage {
  label: string
  status: "completed" | "current" | "pending" | "rejected"
}

export interface PlacementPipelineProps {
  company: string
  role: string
  ctc?: string
  currentStatus?: string
  stages?: Stage[]
  nextEvent?: {
    label: string
    highlight: string
    venue?: string
    slot?: string
    instructions?: string
  } | null
}

export function PlacementPipeline({
  company,
  role,
  ctc,
  currentStatus = "applied",
  stages = [],
  nextEvent,
}: PlacementPipelineProps) {
  const safeStatus = (currentStatus || "applied").toLowerCase()
  const safeStages = stages || []
  const isPlaced = ["placed", "offered"].includes(safeStatus)
  const isRejected = safeStatus === "rejected"

  const completedCount = safeStages.filter((s) => s.status === "completed").length
  const completedRatio =
    safeStages.length > 1
      ? (completedCount / (safeStages.length - 1)) * 100
      : isPlaced
      ? 100
      : 0

  return (
    <div className={cn(
      "card-base p-4 sm:p-6 flex flex-col gap-5 sm:gap-6 transition-all duration-300 border min-w-0",
      isPlaced ? "border-emerald-500/40 bg-emerald-500/5 shadow-md" : "border-border/70 bg-card"
    )}>
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col">
          <div className="flex flex-wrap items-center gap-2">
            <Heading variant="section-title" as="h3" className="text-foreground font-bold font-display">
              {company}
            </Heading>
            {ctc && (
              <Badge variant="outline" className="font-bold text-amber-800 bg-amber-500/10 border-amber-500/30 text-xs whitespace-nowrap">
                {ctc}
              </Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">{role}</p>
        </div>

        {isPlaced ? (
          <Badge className="bg-emerald-600 text-white font-bold text-xs uppercase tracking-wider gap-1 shadow-sm animate-bounce">
            <Trophy className="h-3.5 w-3.5" /> Offered &amp; Placed
          </Badge>
        ) : isRejected ? (
          <Badge variant="outline" className="bg-rose-500/10 text-rose-700 border-rose-500/30 font-bold text-xs uppercase tracking-wider">
            Not Selected
          </Badge>
        ) : (
          <Badge variant="outline" className="bg-amber-500/10 text-amber-700 border-amber-500/30 font-bold text-xs uppercase tracking-wider gap-1">
            <Clock className="h-3 w-3" /> In Progress
          </Badge>
        )}
      </div>

      {/* Dynamic Multi-Round Stepper */}
      {stages.length > 0 ? (
        <>
          {/* Mobile Vertical Stepper (< 640px) */}
          <div className="flex flex-col gap-3 sm:hidden">
            {stages.map((stage, idx) => {
              const isCompleted = stage.status === "completed"
              const isCurrent = stage.status === "current"
              const isStageRejected = stage.status === "rejected"
              const isLast = idx === stages.length - 1

              return (
                <div key={stage.label} className="relative flex items-center gap-3">
                  {!isLast && (
                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute left-4 top-8 -bottom-3 w-0.5 -translate-x-1/2",
                        isCompleted ? "bg-emerald-500" : "bg-muted/70"
                      )}
                    />
                  )}
                  <div
                    className={cn(
                      "relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold transition-all",
                      isCompleted
                        ? "bg-emerald-600 border-emerald-600 text-white"
                        : isCurrent
                        ? "bg-brown-900 border-amber-400 text-amber-300 ring-4 ring-amber-400/20"
                        : isStageRejected
                        ? "bg-rose-600 border-rose-600 text-white"
                        : "bg-card border-border/80 text-muted-foreground"
                    )}
                  >
                    {isCompleted ? (
                      <Check className="h-4 w-4" />
                    ) : isCurrent ? (
                      <ArrowRight className="h-4 w-4 animate-pulse" />
                    ) : (
                      <span>{idx + 1}</span>
                    )}
                  </div>
                  <div className="flex min-w-0 flex-1 items-center justify-between gap-2">
                    <span
                      className={cn(
                        "text-xs font-bold leading-tight",
                        isCurrent
                          ? "text-brown-900"
                          : isCompleted
                          ? "text-foreground"
                          : "text-muted-foreground/70"
                      )}
                    >
                      {stage.label}
                    </span>
                    <span
                      className={cn(
                        "shrink-0 rounded-sm px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                        isCompleted
                          ? "bg-emerald-500/10 text-emerald-700"
                          : isCurrent
                          ? "bg-amber-500/15 text-amber-800"
                          : isStageRejected
                          ? "bg-rose-500/10 text-rose-700"
                          : "bg-muted/60 text-muted-foreground"
                      )}
                    >
                      {isCompleted ? "Done" : isCurrent ? "Current" : isStageRejected ? "Rejected" : "Pending"}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Desktop/Tablet Horizontal Stepper (>= 640px) */}
          <div className="relative hidden items-center justify-between px-2 pt-2 sm:flex">
            {/* Connecting Progress Line */}
            <div className="absolute left-8 right-8 top-7 h-0.5 bg-muted/60" />
            <div
              className={cn(
                "absolute left-8 top-7 h-0.5 transition-all duration-500",
                isPlaced ? "bg-emerald-500" : "bg-brown-800"
              )}
              style={{ width: `calc(${Math.min(100, Math.max(0, completedRatio))}% * 0.85)` }}
            />

            {stages.map((stage, idx) => {
              const isCompleted = stage.status === "completed"
              const isCurrent = stage.status === "current"
              const isStageRejected = stage.status === "rejected"

              return (
                <div key={stage.label} className="relative z-10 flex flex-col items-center gap-2">
                  <div
                    className={cn(
                      "flex h-10 w-10 items-center justify-center rounded-full border-2 text-xs font-bold transition-all duration-300 shadow-sm",
                      isCompleted
                        ? "bg-emerald-600 border-emerald-600 text-white shadow-emerald-500/20"
                        : isCurrent
                        ? "bg-brown-900 border-amber-400 text-amber-300 ring-4 ring-amber-400/20 scale-110 shadow-lg"
                        : isStageRejected
                        ? "bg-rose-600 border-rose-600 text-white"
                        : "bg-card border-border/80 text-muted-foreground"
                    )}
                  >
                    {isCompleted ? (
                      <Check className="h-5 w-5" />
                    ) : isCurrent ? (
                      <ArrowRight className="h-5 w-5 animate-pulse" />
                    ) : (
                      <span>{idx + 1}</span>
                    )}
                  </div>
                  <span
                    className={cn(
                      "text-[10px] font-bold uppercase tracking-wider text-center max-w-[90px] leading-tight",
                      isCurrent
                        ? "text-brown-900 font-extrabold"
                        : isCompleted
                        ? "text-foreground"
                        : "text-muted-foreground/60"
                    )}
                  >
                    {stage.label}
                  </span>
                </div>
              )
            })}
          </div>
        </>
      ) : (
        <div className="py-4 text-center text-xs text-muted-foreground">
          Application registered. Awaiting initial screening results from the placement cell.
        </div>
      )}

      {/* Interview Ticket / Next Action Box */}
      {isPlaced ? (
        <div className="flex items-center gap-3 rounded-md bg-emerald-500/10 border border-emerald-500/20 p-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white shadow-sm">
            <Trophy className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-emerald-900 uppercase tracking-wider">Congratulations!</p>
            <p className="text-xs text-emerald-800 mt-0.5">
              You have been placed at <span className="font-bold text-foreground">{company}</span> for the role of <span className="font-bold text-foreground">{role}</span> ({ctc}).
            </p>
          </div>
        </div>
      ) : nextEvent ? (
        <div className="rounded-md bg-muted/30 border border-border/70 p-4 space-y-2">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-sm bg-brown-800 text-cream">
              <Calendar className="h-4 w-4" />
            </div>
            <p className="text-xs font-bold text-foreground">
              {nextEvent.label}: <span className="text-brown-800 font-extrabold">{nextEvent.highlight}</span>
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs text-muted-foreground">
            {nextEvent.venue && (
              <span className="flex items-center gap-1 font-semibold text-foreground">
                <MapPin className="h-3.5 w-3.5 text-amber-600" /> Venue: {nextEvent.venue}
              </span>
            )}
            {nextEvent.slot && (
              <span className="flex items-center gap-1 font-semibold text-foreground">
                <Clock className="h-3.5 w-3.5 text-amber-600" /> Time Slot: {nextEvent.slot}
              </span>
            )}
          </div>

          {nextEvent.instructions && (
            <p className="text-[11px] text-muted-foreground border-t border-border/50 pt-2 italic">
              <span className="font-semibold text-foreground not-italic">Note:</span> {nextEvent.instructions}
            </p>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-2 rounded-md bg-muted/20 p-3 text-xs text-muted-foreground">
          <AlertCircle className="h-4 w-4 text-muted-foreground/60 shrink-0" />
          <span>Keep your resume and coding profiles up to date while your application is under evaluation.</span>
        </div>
      )}
    </div>
  )
}
