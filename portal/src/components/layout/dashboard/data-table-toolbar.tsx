"use client"

import React from "react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Search, Filter, Download, X, SlidersHorizontal, RotateCcw, Check, Plus, Trash2 } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Badge } from "@/components/ui/badge"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetClose,
} from "@/components/ui/sheet"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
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
  facets?: FilterFacet[]
  extraFilters?: ExtraFilterDefinition[]
  availableExtraFilters?: { id: string; title: string; icon?: React.ReactNode }[]
  onAddExtraFilter?: (id: string) => void
  extraBadges?: ExtraBadgeItem[]
  onExport?: () => void
  onClear?: () => void
  sortOptions?: FilterOption[]
  selectedSort?: string
  onSortChange?: (value: string) => void
}

export function DataTableToolbar({
  searchQuery,
  onSearchChange,
  searchPlaceholder = "Search...",
  facets = [],
  extraFilters = [],
  availableExtraFilters = [],
  onAddExtraFilter,
  extraBadges = [],
  onExport,
  onClear,
  sortOptions,
  selectedSort,
  onSortChange,
}: DataTableToolbarProps) {
  const activeFacetsCount = facets.filter(f => f.value && f.value !== "all").length
  const activeExtrasCount = extraFilters.filter(ef => ef.isActive).length
  const activeFiltersCount = activeFacetsCount + activeExtrasCount
  const isFiltered = searchQuery !== "" || activeFiltersCount > 0

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex flex-1 items-center gap-2 w-full flex-wrap sm:flex-nowrap">
          {/* Search Input with Clear Button */}
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground pointer-events-none" />
            <Input
              placeholder={searchPlaceholder}
              value={searchQuery}
              onChange={(event) => onSearchChange(event.target.value)}
              className="pl-8 pr-8 h-9 text-xs"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground focus:outline-none"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Advanced Filter Sheet */}
          {(facets.length > 0 || extraFilters.length > 0 || availableExtraFilters.length > 0) && (
            <Sheet>
              <SheetTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className={cn(
                    "h-9 gap-1.5 transition-all text-xs font-semibold",
                    activeFiltersCount > 0
                      ? "border-brown-800/50 bg-brown-900/5 text-brown-900 dark:border-amber-400/50 dark:bg-amber-400/10 dark:text-amber-300 shadow-xs"
                      : "border-border/80 bg-card/80 hover:bg-muted text-foreground"
                  )}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 text-brown-800 dark:text-amber-400" />
                  <span>Filters</span>
                  {activeFiltersCount > 0 && (
                    <Badge className="ml-1 px-1.5 py-0 text-[10px] font-bold bg-brown-900 text-white dark:bg-amber-400 dark:text-brown-950 rounded-full">
                      {activeFiltersCount}
                    </Badge>
                  )}
                </Button>
              </SheetTrigger>
              <SheetContent className="sm:max-w-md w-full flex flex-col p-0 overflow-hidden bg-background">
                {/* Header */}
                <SheetHeader className="px-6 pt-6 pb-4 border-b border-border/60 bg-muted/20">
                  <div className="space-y-1">
                    <SheetTitle className="text-base font-bold flex items-center gap-2">
                      <div className="h-7 w-7 rounded-md bg-brown-900/10 dark:bg-amber-400/10 flex items-center justify-center text-brown-900 dark:text-amber-400 shrink-0">
                        <SlidersHorizontal className="h-4 w-4" />
                      </div>
                      Advanced Directory Filters
                    </SheetTitle>
                    <SheetDescription className="text-xs">
                      Narrow down student records across multiple academic and profile dimensions.
                    </SheetDescription>
                  </div>
                  {activeFiltersCount > 0 && (
                    <div className="flex items-center justify-between pt-2">
                      <Badge variant="outline" className="text-[10px] font-semibold bg-background border-border text-foreground">
                        {activeFiltersCount} Filter{activeFiltersCount > 1 ? "s" : ""} Applied
                      </Badge>
                      {onClear && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={onClear}
                          className="h-6 px-2 text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:text-rose-700 hover:bg-rose-500/10 gap-1"
                        >
                          <RotateCcw className="h-3 w-3" /> Reset All
                        </Button>
                      )}
                    </div>
                  )}
                </SheetHeader>

                {/* Scrollable Form Cards */}
                <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3.5">
                  {/* Standard Facets */}
                  {facets.map(facet => {
                    const isActive = facet.value && facet.value !== "all"

                    return (
                      <div
                        key={facet.id}
                        className={cn(
                          "p-3.5 rounded-lg border transition-all space-y-2",
                          isActive
                            ? "bg-card border-brown-800/40 dark:border-amber-400/40 shadow-xs ring-1 ring-brown-800/10 dark:ring-amber-400/10"
                            : "bg-card border-border/80"
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <Label className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                            {facet.title}
                          </Label>
                          {isActive && (
                            <button
                              type="button"
                              onClick={() => facet.onChange("all")}
                              className="text-[10px] font-semibold text-rose-600 dark:text-rose-400 hover:underline flex items-center gap-0.5"
                            >
                              Reset
                            </button>
                          )}
                        </div>

                        <Select value={facet.value} onValueChange={facet.onChange}>
                          <SelectTrigger className={cn("h-9 text-xs", isActive && "font-semibold text-foreground")}>
                            <SelectValue placeholder={`Select ${facet.title}`} />
                          </SelectTrigger>
                          <SelectContent className="max-h-56">
                            {facet.options.map(opt => (
                              <SelectItem key={opt.value} value={opt.value} className="text-xs">
                                {opt.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )
                  })}

                  {/* Active Custom Extra Filters */}
                  {extraFilters.map(extra => (
                    <div
                      key={extra.id}
                      className={cn(
                        "p-3.5 rounded-lg border transition-all space-y-2.5",
                        extra.isActive
                          ? "bg-card border-brown-800/40 dark:border-amber-400/40 shadow-xs ring-1 ring-brown-800/10 dark:ring-amber-400/10"
                          : "bg-card border-border/80"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <Label className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                          {extra.icon}
                          <span>{extra.title}</span>
                        </Label>
                        <div className="flex items-center gap-2">
                          {extra.isActive && (
                            <button
                              type="button"
                              onClick={extra.onReset}
                              className="text-[10px] font-semibold text-rose-600 dark:text-rose-400 hover:underline"
                            >
                              Reset
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={extra.onRemove}
                            className="text-muted-foreground hover:text-rose-600 p-0.5 rounded transition-colors"
                            title="Remove filter"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      {extra.render()}
                    </div>
                  ))}

                  {/* Add More Filter Trigger */}
                  {availableExtraFilters.length > 0 && onAddExtraFilter && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="w-full border-dashed border-border/90 bg-muted/20 hover:bg-muted/60 text-xs font-semibold gap-1.5 h-9 text-foreground"
                        >
                          <Plus className="h-3.5 w-3.5 text-brown-800 dark:text-amber-400" />
                          Add More Filters
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="center" className="w-[280px]">
                        <DropdownMenuLabel className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                          Available Filter Dimensions
                        </DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        {availableExtraFilters.map((opt) => (
                          <DropdownMenuItem
                            key={opt.id}
                            onClick={() => onAddExtraFilter(opt.id)}
                            className="text-xs gap-2 cursor-pointer font-medium py-2"
                          >
                            {opt.icon}
                            <span>{opt.title}</span>
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </div>

                {/* Sticky Footer */}
                <div className="px-6 py-4 border-t border-border/60 bg-muted/20 flex items-center justify-between gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={onClear}
                    disabled={activeFiltersCount === 0}
                    className="text-xs font-semibold gap-1.5"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Clear All
                  </Button>

                  <SheetClose asChild>
                    <Button
                      type="button"
                      size="sm"
                      className="text-xs font-semibold gap-1.5 bg-brown-900 hover:bg-brown-800 text-white dark:bg-amber-500 dark:hover:bg-amber-600 dark:text-neutral-950 shadow-xs ml-auto"
                    >
                      <Check className="h-3.5 w-3.5" /> Apply Filters
                    </Button>
                  </SheetClose>
                </div>
              </SheetContent>
            </Sheet>
          )}

          {/* Sort Dropdown */}
          {sortOptions && onSortChange && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-9 border-border/80 bg-card/80 hover:bg-muted text-xs font-semibold">
                  Sort
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-[200px]">
                <DropdownMenuLabel className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Sort Records by</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {sortOptions.map((option) => (
                  <DropdownMenuItem
                    key={option.value}
                    onClick={() => onSortChange(option.value)}
                    className={cn("text-xs cursor-pointer", selectedSort === option.value && "bg-muted font-bold text-foreground")}
                  >
                    {option.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        {/* Export Button */}
        {onExport && (
          <Button variant="outline" size="sm" className="h-9 bg-card/80 hover:bg-muted border-border/80 text-xs font-semibold shrink-0" onClick={onExport}>
            <Download className="mr-1.5 h-3.5 w-3.5 text-brown-800 dark:text-amber-400" />
            Export XLSX
          </Button>
        )}
      </div>

      {/* Active Filter Chips Bar */}
      {(activeFiltersCount > 0 || extraBadges.length > 0) && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-xs text-muted-foreground font-medium mr-1">Active Filters:</span>
          {facets.map(facet => {
            if (facet.value && facet.value !== "all") {
              const selectedOption = facet.options.find(o => o.value === facet.value)
              return (
                <Badge
                  key={facet.id}
                  variant="outline"
                  className="gap-1.5 border-border/80 bg-card px-2.5 py-1 text-xs font-medium text-foreground shadow-2xs"
                >
                  <span className="text-muted-foreground text-[11px]">{facet.title}:</span>
                  <span className="font-semibold">{selectedOption?.label}</span>
                  <button
                    type="button"
                    onClick={() => facet.onChange("all")}
                    className="ml-0.5 rounded-full p-0.5 hover:bg-muted text-muted-foreground hover:text-foreground focus:outline-none transition-colors"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              )
            }
            return null
          })}

          {extraBadges.map(eb => (
            <Badge
              key={eb.id}
              variant="outline"
              className="gap-1.5 border-border/80 bg-card px-2.5 py-1 text-xs font-medium text-foreground shadow-2xs"
            >
              <span className="text-muted-foreground text-[11px]">{eb.title}:</span>
              <span className="font-semibold">{eb.label}</span>
              <button
                type="button"
                onClick={eb.onRemove}
                className="ml-0.5 rounded-full p-0.5 hover:bg-muted text-muted-foreground hover:text-foreground focus:outline-none transition-colors"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}

          {onClear && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onClear}
              className="h-6 px-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:text-rose-700 hover:bg-rose-500/10 gap-1"
            >
              <RotateCcw className="h-3 w-3" /> Reset all
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
