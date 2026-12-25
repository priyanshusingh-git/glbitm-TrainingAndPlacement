"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { ArrowDown, ArrowUp, Eye, EyeOff, Loader2, RotateCcw, SlidersHorizontal } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { Switch } from "@/components/ui/switch"
import { useToast } from "@/hooks/use-toast"
import { api } from "@/lib/api"
import { cn } from "@/lib/utils"

export interface DashboardWidgetOption {
  id: string
  label: string
  description: string
}

interface StoredPrefs {
  order: string[]
  hidden: string[]
}

/**
 * Fetches and persists per-user dashboard customization (order + visibility).
 * Automatically merges with the caller's currently permitted widget IDs.
 */
export function useDashboardPreferences(availableIds: string[]) {
  const [rawPrefs, setRawPrefs] = useState<StoredPrefs>({ order: [], hidden: [] })
  const [loaded, setLoaded] = useState(false)
  const [saving, setSaving] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    let active = true
    api
      .get<StoredPrefs>("/dashboard/preferences", { ttlMs: 5 * 60_000, skipRedirect: true })
      .then((res) => {
        if (!active || !res) return
        setRawPrefs({
          order: Array.isArray(res.order) ? res.order : [],
          hidden: Array.isArray(res.hidden) ? res.hidden : [],
        })
      })
      .catch(() => {
        // Fall back silently to default order
      })
      .finally(() => {
        if (active) setLoaded(true)
      })
    return () => {
      active = false
    }
  }, [])

  const order = useMemo(() => {
    const validSaved = rawPrefs.order.filter((id) => availableIds.includes(id))
    const missing = availableIds.filter((id) => !validSaved.includes(id))
    return [...validSaved, ...missing]
  }, [rawPrefs.order, availableIds])

  const hiddenSet = useMemo(() => new Set(rawPrefs.hidden), [rawPrefs.hidden])

  const isVisible = useCallback((id: string) => !hiddenSet.has(id), [hiddenSet])

  const save = useCallback(
    async (next: StoredPrefs) => {
      setSaving(true)
      const previous = rawPrefs
      setRawPrefs(next)
      try {
        const saved = await api.put("/dashboard/preferences", next)
        setRawPrefs({
          order: Array.isArray(saved?.order) ? saved.order : next.order,
          hidden: Array.isArray(saved?.hidden) ? saved.hidden : next.hidden,
        })
        toast({
          title: "Dashboard Updated",
          description: "Your personal layout has been saved.",
        })
        return true
      } catch (err: any) {
        setRawPrefs(previous)
        toast({
          title: "Save Failed",
          description: err?.message || "Could not save your dashboard layout.",
          variant: "destructive",
        })
        return false
      } finally {
        setSaving(false)
      }
    },
    [rawPrefs, toast]
  )

  const reset = useCallback(async () => {
    setSaving(true)
    const previous = rawPrefs
    setRawPrefs({ order: [], hidden: [] })
    try {
      await api.delete("/dashboard/preferences")
      toast({
        title: "Layout Reset",
        description: "Dashboard restored to default order and visibility.",
      })
      return true
    } catch (err: any) {
      setRawPrefs(previous)
      toast({
        title: "Reset Failed",
        description: err?.message || "Could not reset dashboard layout.",
        variant: "destructive",
      })
      return false
    } finally {
      setSaving(false)
    }
  }, [rawPrefs, toast])

  return {
    order,
    hidden: rawPrefs.hidden,
    isVisible,
    save,
    reset,
    loaded,
    saving,
  }
}

interface CustomizeDashboardDialogProps {
  widgets: DashboardWidgetOption[]
  order: string[]
  hidden: string[]
  saving: boolean
  onSave: (next: StoredPrefs) => Promise<boolean>
  onReset: () => Promise<boolean>
}

export function CustomizeDashboardDialog({
  widgets,
  order,
  hidden,
  saving,
  onSave,
  onReset,
}: CustomizeDashboardDialogProps) {
  const [open, setOpen] = useState(false)
  const [draftOrder, setDraftOrder] = useState<string[]>(order)
  const [draftHidden, setDraftHidden] = useState<string[]>(hidden)

  const widgetMap = useMemo(() => {
    const map = new Map<string, DashboardWidgetOption>()
    widgets.forEach((w) => map.set(w.id, w))
    return map
  }, [widgets])

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      setDraftOrder(order)
      setDraftHidden(hidden)
    }
    setOpen(nextOpen)
  }

  const moveItem = (index: number, direction: -1 | 1) => {
    const target = index + direction
    if (target < 0 || target >= draftOrder.length) return
    const next = [...draftOrder]
    const [moved] = next.splice(index, 1)
    next.splice(target, 0, moved)
    setDraftOrder(next)
  }

  const toggleVisibility = (id: string, checked: boolean) => {
    setDraftHidden((prev) => {
      if (checked) return prev.filter((item) => item !== id)
      return prev.includes(id) ? prev : [...prev, id]
    })
  }

  const visibleCount = draftOrder.filter((id) => !draftHidden.includes(id)).length

  const handleSave = async () => {
    const ok = await onSave({ order: draftOrder, hidden: draftHidden })
    if (ok) setOpen(false)
  }

  const handleReset = async () => {
    const ok = await onReset()
    if (ok) setOpen(false)
  }

  if (widgets.length === 0) return null

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => handleOpenChange(true)}
        className="h-8 gap-1.5 px-2.5 text-xs font-semibold border-border/80 bg-card hover:bg-muted/60 cursor-pointer"
      >
        <SlidersHorizontal className="h-3.5 w-3.5 text-brown-800 dark:text-amber-400" />
        <span className="hidden sm:inline">Customize</span>
      </Button>

      <DialogContent className="sm:max-w-lg max-h-[90dvh] flex flex-col p-0 gap-0 border-border/80 shadow-xl overflow-hidden">
        <DialogHeader className="shrink-0 p-5 sm:p-6 pb-4 bg-muted/20 border-b border-border/50">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-brown-800/20 bg-brown-800/10 text-brown-800 dark:text-amber-400">
              <SlidersHorizontal className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold text-foreground">
                Customize My Dashboard
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Choose which sections appear and reorder them to fit your workflow. Changes apply only to your account.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 min-h-0 overflow-y-auto p-5 sm:p-6 space-y-2.5">
          <div className="flex items-center justify-between pb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Dashboard Sections ({visibleCount} of {draftOrder.length} visible)
            </span>
          </div>

          {draftOrder.map((id, idx) => {
            const widget = widgetMap.get(id)
            if (!widget) return null
            const isShown = !draftHidden.includes(id)
            return (
              <div
                key={id}
                className={cn(
                  "flex items-center justify-between gap-3 rounded-md border p-3 transition-colors",
                  isShown
                    ? "border-border/70 bg-card"
                    : "border-dashed border-border/50 bg-muted/20 opacity-70"
                )}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex flex-col gap-0.5 shrink-0">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={idx === 0 || saving}
                      onClick={() => moveItem(idx, -1)}
                      className="h-5 w-5 text-muted-foreground hover:text-foreground cursor-pointer"
                      aria-label={`Move ${widget.label} up`}
                    >
                      <ArrowUp className="h-3 w-3" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={idx === draftOrder.length - 1 || saving}
                      onClick={() => moveItem(idx, 1)}
                      className="h-5 w-5 text-muted-foreground hover:text-foreground cursor-pointer"
                      aria-label={`Move ${widget.label} down`}
                    >
                      <ArrowDown className="h-3 w-3" />
                    </Button>
                  </div>

                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-xs font-bold text-foreground truncate">
                      {isShown ? (
                        <Eye className="h-3 w-3 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <EyeOff className="h-3 w-3 shrink-0 text-muted-foreground" />
                      )}
                      {widget.label}
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                      {widget.description}
                    </p>
                  </div>
                </div>

                <Switch
                  checked={isShown}
                  onCheckedChange={(checked) => toggleVisibility(id, checked)}
                  disabled={saving}
                  aria-label={`Toggle ${widget.label}`}
                />
              </div>
            )
          })}
        </div>

        <DialogFooter className="shrink-0 p-4 px-5 sm:px-6 border-t border-border/50 bg-muted/10 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={saving}
            onClick={handleReset}
            className="gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Default
          </Button>
          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={saving}
              onClick={() => setOpen(false)}
              className="text-xs font-semibold cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={saving}
              onClick={handleSave}
              className="gap-1.5 text-xs font-semibold bg-brown-800 hover:bg-brown-900 text-cream cursor-pointer"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Save Layout
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
