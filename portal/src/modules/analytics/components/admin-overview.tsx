"use client"

import Link from "next/link"
import { Users, UserCheck, TrendingUp, Building2, ArrowUpRight } from "lucide-react"
import { cn } from "@/lib/utils"
import { adminOverviewConfig } from "@/data/dashboard"

interface AdminOverviewProps {
  overview?: {
    totalStudents: string;
    placedStudents: string;
    avgScore: string;
    activeCompanies: number;
    placementRate?: number;
  }
}

const iconMap: Record<string, any> = { Users, UserCheck, TrendingUp, Building2 };

export function AdminOverview({ overview }: AdminOverviewProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {adminOverviewConfig.map((config) => {
        const IconComponent = iconMap[config.iconName] || Users;
        const rawValue = overview?.[config.key as keyof typeof overview];
        const value = rawValue !== undefined && rawValue !== null
          ? rawValue
          : (config.key === "avgScore" ? "0%" : "0");

        return (
          <Link
            key={config.key}
            href={config.href}
            className={cn(
              "group relative flex flex-col justify-between rounded-md border border-border/60 bg-card p-5 shadow-sm transition-all duration-200 hover:bg-card-hover hover:shadow-md",
              config.hoverClass
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <span className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
                {config.title}
              </span>
              <div className={cn(config.toneClass, "flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border transition-transform duration-200 group-hover:scale-105")}>
                <IconComponent className="h-4 w-4" />
              </div>
            </div>

            <div className="mt-3 flex items-baseline gap-2.5">
              <span className="font-display text-2xl font-bold tracking-tight text-foreground tabular-nums sm:text-3xl">
                {value}
              </span>
              {config.key === "placedStudents" && typeof overview?.placementRate === "number" && (
                <span className="rounded-sm border border-emerald-600/20 bg-emerald-600/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  {overview.placementRate}% rate
                </span>
              )}
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-border/40 pt-2.5 text-xs text-muted-foreground">
              <span className="truncate font-medium">{config.label}</span>
              <span className="inline-flex items-center gap-0.5 font-semibold text-brown-800 opacity-75 transition-all group-hover:translate-x-0.5 group-hover:opacity-100 dark:text-amber-400">
                {config.actionLabel}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </Link>
        );
      })}
    </div>
  )
}
