"use client"

import React, { useState } from "react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import {
  Search,
  Download,
  X,
  SlidersHorizontal,
  RotateCcw,
  Plus,
  Trash2,
  ArrowUpDown,
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"

export interface FilterOption {
  label: string
  value: string
}

export interface FilterFacet {
  id: string
  title: string
  options: FilterOption[]
  value: string
  onChange: (value: string) => void
  allValue?: string
}

export interface ExtraFilterDefinition {
  id: string
  title: string
  icon?: React.ReactNode
  render: () => React.ReactNode
  isActive: boolean
  onReset: () => void
  onRemove: () => void
}

export interface ExtraBadgeItem {
  id: string
  title: string
  label: string
  onRemove: () => void
}

interface DataTableToolbarProps {
  searchQuery: string
  onSearchChange: (value: string) => void
  searchPlaceholder?: string
  /** Rendered inline next to the search input (keep to 1 primary facet for clean layout). */
  inlineFacets?: FilterFacet[]
  /** Rendered inside the compact Filters popover. */
  facets?: FilterFacet[]
  extraFilters?: ExtraFilterDefinition[]
  availableExtraFilters?: { id: string; title: string; icon?: React.ReactNode }[]
  onAddExtraFilter?: (id: string) => void
  extraBadges?: ExtraBadgeItem[]
  filterTitle?: string
  filterDescription?: string
  onExport?: () => void
  exportLabel?: string
  onClear?: () => void
  sortOptions?: FilterOption[]
  selectedSort?: string
  onSortChange?: (value: string) => void
  /** Optional right-aligned controls (e.g. grid/table view toggle). */
  rightActions?: React.ReactNode
  className?: string
}

function getAllVal(facet: FilterFacet) {
  return facet.allValue ?? "all"
}

export function DataTableToolbar({
  searchQuery,
  onSearchChange,
  searchPlaceholder = "Search...",
  inlineFacets = [],
  facets = [],
  extraFilters = [],
  availableExtraFilters = [],
  onAddExtraFilter,
  extraBadges = [],
  filterTitle = "Filters",
  filterDescription,
  onExport,
  exportLabel = "Export",
  onClear,
  sortOptions,
  selectedSort,
  onSortChange,
  rightActions,
  className,
}: DataTableToolbarProps) {
  const [filterOpen, setFilterOpen] = useState(false)

  const activePopoverFacetsCount = facets.filter(
    (f) => f.value && f.value !== getAllVal(f)
  ).length
  const activeInlineFacetsCount = inlineFacets.filter(
    (f) => f.value && f.value !== getAllVal(f)
  ).length
  const activeExtrasCount = extraFilters.filter((ef) => ef.isActive).length
  const popoverBadgeCount = activePopoverFacetsCount + activeExtrasCount
  const totalActiveCount =
    activePopoverFacetsCount + activeInlineFacetsCount + activeExtrasCount
  const hasAnyActive =
    searchQuery.trim() !== "" || totalActiveCount > 0 || extraBadges.length > 0

  const hasPopoverFilters =
    facets.length > 0 || extraFilters.length > 0 || availableExtraFilters.length > 0

  const allFacetsForChips = [...facets]

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        {/* Left: Search + optional inline facet + Filters popover + Sort */}
        <div className="flex flex-1 flex-wrap items-center gap-2 min-w-0">
          <div className="relative w-full sm:w-auto sm:min-w-[220px] sm:max-w-[300px] sm:flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder={searchPlaceholder}
              value={searchQuery}
              onChange={(event) => onSearchChange(event.target.value)}
              className="h-8 bg-card pl-8 pr-7 text-xs border-border/80"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground focus:outline-none cursor-pointer"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {inlineFacets.map((facet) => {
            const allVal = getAllVal(facet)
            const isActive = facet.value && facet.value !== allVal
            return (
              <Select
                key={facet.id}
                value={facet.value}
                onValueChange={facet.onChange}
              >
                <SelectTrigger
                  className={cn(
                    "h-8 w-auto min-w-[120px] max-w-[180px] bg-card text-xs border-border/80",
                    isActive && "border-primary/40 bg-primary/5 font-semibold text-foreground"
                  )}
                >
                  <SelectValue placeholder={facet.title} />
                </SelectTrigger>
                <SelectContent className="max-h-60">
                  {facet.options.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value} className="text-xs">
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )
          })}

          {hasPopoverFilters && (
            <Popover open={filterOpen} onOpenChange={setFilterOpen}>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className={cn(
                    "h-8 gap-1.5 px-2.5 text-xs font-medium bg-card border-border/80 hover:bg-muted cursor-pointer",
                    popoverBadgeCount > 0 &&
                      "border-primary/40 bg-primary/5 text-foreground font-semibold"
                  )}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Filters</span>
                  {popoverBadgeCount > 0 && (
                    <Badge className="ml-0.5 h-4 min-w-4 rounded-full bg-primary px-1 py-0 text-[10px] font-bold text-primary-foreground">
                      {popoverBadgeCount}
                    </Badge>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent
                align="start"
                sideOffset={6}
                className="w-[310px] sm:w-[340px] p-0 overflow-hidden border-border/80 shadow-lg"
              >
                {/* Popover Header */}
                <div className="flex items-start justify-between gap-2 border-b border-border/60 bg-muted/20 px-3.5 py-2.5">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-foreground">{filterTitle}</p>
                    {filterDescription && (
                      <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
                        {filterDescription}
                      </p>
                    )}
                  </div>
                  {popoverBadgeCount > 0 && onClear && (
                    <button
                      type="button"
                      onClick={onClear}
                      className="shrink-0 text-[11px] font-semibold text-destructive hover:underline cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {/* Scrollable Filter Controls */}
                <div className="max-h-[60vh] overflow-y-auto px-3.5 py-3 space-y-3">
                  {facets.map((facet) => {
                    const allVal = getAllVal(facet)
                    const isActive = facet.value && facet.value !== allVal
                    return (
                      <div key={facet.id} className="space-y-1">
                        <div className="flex items-center justify-between">
                          <Label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                            {facet.title}
                          </Label>
                          {isActive && (
                            <button
                              type="button"
                              onClick={() => facet.onChange(allVal)}
                              className="text-[10px] font-semibold text-destructive hover:underline cursor-pointer"
                            >
                              Reset
                            </button>
                          )}
                        </div>
                        <Select value={facet.value} onValueChange={facet.onChange}>
                          <SelectTrigger
                            className={cn(
                              "h-8 bg-card text-xs",
                              isActive && "border-primary/40 font-semibold text-foreground"
                            )}
                          >
                            <SelectValue placeholder={`Select ${facet.title}`} />
                          </SelectTrigger>
                          <SelectContent className="max-h-56">
                            {facet.options.map((opt) => (
                              <SelectItem key={opt.value} value={opt.value} className="text-xs">
                                {opt.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )
                  })}

                  {extraFilters.map((extra) => (
                    <div
                      key={extra.id}
                      className="space-y-1.5 border-t border-border/50 pt-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <Label className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                          {extra.icon}
                          <span>{extra.title}</span>
                        </Label>
                        <div className="flex items-center gap-2">
                          {extra.isActive && (
                            <button
                              type="button"
                              onClick={extra.onReset}
                              className="text-[10px] font-semibold text-destructive hover:underline cursor-pointer"
                            >
                              Reset
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={extra.onRemove}
                            className="rounded p-0.5 text-muted-foreground hover:text-destructive transition-colors cursor-pointer"
                            title="Remove filter"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                      {extra.render()}
                    </div>
                  ))}

                  {availableExtraFilters.length > 0 && onAddExtraFilter && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-8 w-full gap-1.5 border-dashed border-border bg-muted/20 text-xs font-medium hover:bg-muted/60 cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5 text-muted-foreground" />
                          Add filter
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="center" className="w-[260px]">
                        <DropdownMenuLabel className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                          More Dimensions
                        </DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        {availableExtraFilters.map((opt) => (
                          <DropdownMenuItem
                            key={opt.id}
                            onClick={() => onAddExtraFilter(opt.id)}
                            className="cursor-pointer gap-2 py-1.5 text-xs font-medium"
                          >
                            {opt.icon}
                            <span>{opt.title}</span>
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </div>

                {/* Popover Footer */}
                <div className="flex items-center justify-between gap-2 border-t border-border/60 bg-muted/20 px-3.5 py-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={onClear}
                    disabled={totalActiveCount === 0}
                    className="h-7 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" /> Reset all
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setFilterOpen(false)}
                    className="h-7 px-3 text-xs font-semibold cursor-pointer"
                  >
                    Done
                  </Button>
                </div>
              </PopoverContent>
            </Popover>
          )}

          {sortOptions && onSortChange && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 gap-1.5 px-2.5 text-xs font-medium bg-card border-border/80 hover:bg-muted cursor-pointer"
                >
                  <ArrowUpDown className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Sort</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-[190px]">
                <DropdownMenuLabel className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Sort by
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {sortOptions.map((option) => (
                  <DropdownMenuItem
                    key={option.value}
                    onClick={() => onSortChange(option.value)}
                    className={cn(
                      "cursor-pointer text-xs",
                      selectedSort === option.value && "bg-muted font-semibold text-foreground"
                    )}
                  >
                    {option.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          {hasAnyActive && onClear && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClear}
              className="h-8 gap-1 px-2 text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </Button>
          )}
        </div>

        {/* Right: optional view switcher + optional Export */}
        {(rightActions || onExport) && (
          <div className="flex shrink-0 items-center gap-2 self-end sm:self-auto">
            {rightActions}
            {onExport && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onExport}
                className="h-8 gap-1.5 px-2.5 text-xs font-medium bg-card border-border/80 hover:bg-muted cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 text-muted-foreground" />
                {exportLabel}
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Compact Active Filter Chips (only shown when popover/extra filters are active) */}
      {(popoverBadgeCount > 0 || extraBadges.length > 0) && (
        <div className="flex flex-wrap items-center gap-1.5">
          {allFacetsForChips.map((facet) => {
            const allVal = getAllVal(facet)
            if (facet.value && facet.value !== allVal) {
              const selectedOption = facet.options.find(
                (o) => o.value === facet.value
              )
              return (
                <Badge
                  key={facet.id}
                  variant="outline"
                  className="h-6 gap-1 border-border/80 bg-card px-2 py-0 text-[11px] font-medium text-foreground"
                >
                  <span className="text-muted-foreground">{facet.title}:</span>
                  <span className="font-semibold">{selectedOption?.label ?? facet.value}</span>
                  <button
                    type="button"
                    onClick={() => facet.onChange(allVal)}
                    className="ml-0.5 rounded-full p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground focus:outline-none cursor-pointer"
                    aria-label={`Remove ${facet.title} filter`}
                  >
                    <X className="h-2.5 w-2.5" />
                  </button>
                </Badge>
              )
            }
            return null
          })}

          {extraBadges.map((eb) => (
            <Badge
              key={eb.id}
              variant="outline"
              className="h-6 gap-1 border-border/80 bg-card px-2 py-0 text-[11px] font-medium text-foreground"
            >
              <span className="text-muted-foreground">{eb.title}:</span>
              <span className="font-semibold">{eb.label}</span>
              <button
                type="button"
                onClick={eb.onRemove}
                className="ml-0.5 rounded-full p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground focus:outline-none cursor-pointer"
                aria-label={`Remove ${eb.title} filter`}
              >
                <X className="h-2.5 w-2.5" />
              </button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  )
}
