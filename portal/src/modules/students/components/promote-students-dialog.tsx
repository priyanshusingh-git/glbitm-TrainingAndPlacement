"use client"

import { useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  ArrowRight,
  CheckCircle2,
  GraduationCap,
  History,
  Loader2,
  RotateCcw,
  ShieldAlert,
  TrendingUp,
} from "lucide-react"
import { api } from "@/lib/api"
import { useToast } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"

interface PreviewStudent {
  id: string
  name: string
  rollNo: string | null
  branch: string | null
  currentSemester: number
  year: number | null
  cgpa: number | null
  totalBacklogs: number
  reason?: string
}

interface PreviewResponse {
  fromSemester: number
  toSemester: number
  toYear: number
  isGraduation: boolean
  branch: string
  maxBacklogs: number | null
  syncYear: boolean
  syncTrainingGroup: boolean
  totalMatched: number
  eligibleCount: number
  heldBackCount: number
  eligibleStudents: PreviewStudent[]
  heldBackStudents: PreviewStudent[]
}

interface PromotionHistoryItem {
  id: string
  createdAt: string
  performedBy: string
  branch: string
  fromSemester: number
  toSemester: number
  isGraduation?: boolean
  promotedCount: number
  heldBackCount: number
  maxBacklogs: number | null
  isRolledBack: boolean
}

interface PromoteStudentsDialogProps {
  branches: string[]
  onSuccess: () => void
  open?: boolean
  onOpenChange?: (open: boolean) => void
  hideTrigger?: boolean
}

const SEMESTER_TRANSITIONS = [
  ...[1, 2, 3, 4, 5, 6, 7].map((sem) => ({
    from: sem,
    to: sem + 1,
    label: `Sem ${sem} → ${sem + 1}`,
    yearLabel: `Year ${Math.ceil((sem + 1) / 2)}`,
  })),
  {
    from: 8,
    to: 8,
    label: "Sem 8 → Grad",
    yearLabel: "Alumni Archive",
  },
]

const BACKLOG_PRESETS: Array<{ label: string; value: number | null }> = [
  { label: "No Limit", value: null },
  { label: "0 Backlogs", value: 0 },
  { label: "≤ 2 Backlogs", value: 2 },
  { label: "≤ 4 Backlogs", value: 4 },
]

export function PromoteStudentsDialog({
  branches,
  onSuccess,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  hideTrigger = false,
}: PromoteStudentsDialogProps) {
  const { toast } = useToast()
  const [internalOpen, setInternalOpen] = useState(false)
  const open = controlledOpen ?? internalOpen
  const setOpen = (next: boolean) => {
    if (controlledOnOpenChange) {
      controlledOnOpenChange(next)
    } else {
      setInternalOpen(next)
    }
  }
  const [activeTab, setActiveTab] = useState("run")

  // Configuration state
  const [fromSemester, setFromSemester] = useState<number>(1)
  const [branch, setBranch] = useState<string>("all")
  const [maxBacklogs, setMaxBacklogs] = useState<number | null>(null)
  const [syncYear, setSyncYear] = useState<boolean>(true)
  const [syncTrainingGroup, setSyncTrainingGroup] = useState<boolean>(true)

  // Dry-run preview state
  const [preview, setPreview] = useState<PreviewResponse | null>(null)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [isPreviewing, setIsPreviewing] = useState(false)
  const [isExecuting, setIsExecuting] = useState(false)

  // History state
  const [history, setHistory] = useState<PromotionHistoryItem[]>([])
  const [loadingHistory, setLoadingHistory] = useState(false)
  const [rollingBackId, setRollingBackId] = useState<string | null>(null)

  const loadHistory = async () => {
    setLoadingHistory(true)
    try {
      const res = await api.get("/students/promote")
      setHistory(res.history || [])
    } catch {
      toast({
        title: "Could not load history",
        description: "Failed to fetch past promotion batches.",
        variant: "destructive",
      })
    } finally {
      setLoadingHistory(false)
    }
  }

  useEffect(() => {
    if (open && activeTab === "history") {
      loadHistory()
    }
  }, [open, activeTab])

  const resetPreview = () => {
    setPreview(null)
    setSelectedIds(new Set())
  }

  const handleRunPreview = async () => {
    setIsPreviewing(true)
    try {
      const res: PreviewResponse = await api.post("/students/promote", {
        mode: "preview",
        fromSemester,
        branch,
        maxBacklogs,
        syncYear,
        syncTrainingGroup,
      })
      setPreview(res)
      setSelectedIds(new Set(res.eligibleStudents.map((s) => s.id)))
    } catch (error: any) {
      toast({
        title: "Preview failed",
        description: error?.message || "Unable to evaluate student cohort.",
        variant: "destructive",
      })
    } finally {
      setIsPreviewing(false)
    }
  }

  const handleExecutePromotion = async () => {
    if (!preview || selectedIds.size === 0) return
    setIsExecuting(true)
    try {
      const res = await api.post("/students/promote", {
        mode: "execute",
        fromSemester,
        branch,
        maxBacklogs,
        syncYear,
        syncTrainingGroup,
        studentIds: Array.from(selectedIds),
      })
      toast({
        title: "Promotion Complete",
        description: res.message,
      })
      resetPreview()
      onSuccess()
      setActiveTab("history")
      loadHistory()
    } catch (error: any) {
      toast({
        title: "Promotion failed",
        description: error?.message || "Could not promote students.",
        variant: "destructive",
      })
    } finally {
      setIsExecuting(false)
    }
  }

  const handleRollback = async (promotionId: string) => {
    setRollingBackId(promotionId)
    try {
      const res = await api.post("/students/promote", {
        mode: "rollback",
        promotionId,
      })
      toast({
        title: "Rollback Complete",
        description: res.message,
      })
      onSuccess()
      loadHistory()
    } catch (error: any) {
      toast({
        title: "Rollback failed",
        description: error?.message || "Could not roll back promotion batch.",
        variant: "destructive",
      })
    } finally {
      setRollingBackId(null)
    }
  }

  const toggleStudent = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen)
        if (!nextOpen) resetPreview()
      }}
    >
      {!hideTrigger && (
        <DialogTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className="h-8 px-2.5 text-xs font-semibold gap-1.5 border-brown-800/30 text-brown-800 hover:bg-brown-800/5 dark:border-amber-400/30 dark:text-amber-400 cursor-pointer"
          >
            <TrendingUp className="h-3.5 w-3.5" /> Promote
          </Button>
        </DialogTrigger>
      )}

      <DialogContent className="sm:max-w-lg md:max-w-[660px] max-h-[90vh] flex flex-col p-0 gap-0 border-border/80 shadow-xl overflow-hidden">
        {/* Prestige Icon Badge Header */}
        <DialogHeader className="p-6 pb-4 border-b border-border/50 bg-muted/20 shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-sm bg-brown-800/10 text-brown-800 dark:bg-amber-400/10 dark:text-amber-400 border border-brown-800/20 dark:border-amber-400/20 shrink-0">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-xl font-bold font-display text-foreground">
                Student Cohort Promotion
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Preview, execute, or roll back semester promotions across training and placement records.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col min-h-0">
          <div className="px-6 pt-4 shrink-0">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="run" className="cursor-pointer">
                <TrendingUp className="h-3.5 w-3.5 mr-1.5" /> Run Promotion
              </TabsTrigger>
              <TabsTrigger value="history" className="cursor-pointer">
                <History className="h-3.5 w-3.5 mr-1.5" /> History &amp; Rollback
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="run" className="flex-1 flex flex-col min-h-0 mt-0">
            <ScrollArea className="flex-1 px-6 py-4">
              {!preview ? (
                <div className="space-y-5">
                  {/* Visual Category Tiles: Semester Transition */}
                  <div className="space-y-2">
                    <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                      Semester Transition <span className="text-destructive">*</span>
                    </Label>
                    <div className="grid grid-cols-4 gap-2">
                      {SEMESTER_TRANSITIONS.map((item) => {
                        const active = fromSemester === item.from
                        return (
                          <button
                            key={item.from}
                            type="button"
                            onClick={() => setFromSemester(item.from)}
                            className={cn(
                              "flex flex-col items-center justify-center gap-0.5 rounded-sm border p-2.5 text-xs font-semibold transition-all cursor-pointer",
                              active
                                ? "border-brown-800 bg-brown-800/10 text-brown-900 shadow-xs ring-1 ring-brown-800 dark:text-amber-400 dark:ring-amber-500"
                                : "border-border/70 bg-card text-muted-foreground hover:bg-muted/40 hover:text-foreground"
                            )}
                          >
                            <span className="font-mono">{item.label}</span>
                            <span className="text-[10px] font-normal text-muted-foreground">
                              {item.yearLabel}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Branch Filter */}
                  <div className="space-y-2">
                    <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                      Branch Cohort <span className="text-[11px] font-normal text-muted-foreground">Optional</span>
                    </Label>
                    <Select value={branch} onValueChange={setBranch}>
                      <SelectTrigger className="h-10 rounded-sm bg-card border-border/80 text-sm">
                        <SelectValue placeholder="All Branches" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Branches</SelectItem>
                        {branches.map((b) => (
                          <SelectItem key={b} value={b}>
                            {b}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Backlog Policy Preset Chips */}
                  <div className="space-y-2">
                    <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                      Backlog Eligibility Rule
                    </Label>
                    <div className="flex flex-wrap items-center gap-2">
                      {BACKLOG_PRESETS.map((preset) => {
                        const active = maxBacklogs === preset.value
                        return (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => setMaxBacklogs(preset.value)}
                            className={cn(
                              "rounded-sm border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer",
                              active
                                ? "border-brown-800 bg-brown-800/10 text-brown-900 ring-1 ring-brown-800 dark:text-amber-400 dark:ring-amber-500"
                                : "border-border/70 bg-card text-muted-foreground hover:bg-muted/40 hover:text-foreground"
                            )}
                          >
                            {preset.label}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Sync Academic Year & Training Group Sub-cards */}
                  {fromSemester < 8 ? (
                    <div className="space-y-2.5">
                      <div className="flex items-start gap-3 rounded-sm border border-border/70 bg-muted/20 p-3.5">
                        <Checkbox
                          id="sync-year"
                          checked={syncYear}
                          onCheckedChange={(checked) => setSyncYear(checked === true)}
                          className="mt-0.5"
                        />
                        <div className="space-y-0.5">
                          <Label htmlFor="sync-year" className="text-xs font-bold uppercase tracking-wider text-foreground cursor-pointer">
                            Auto-Sync Academic Year
                          </Label>
                          <p className="text-xs text-muted-foreground">
                            Automatically updates each promoted student&apos;s year (Year {Math.ceil((fromSemester + 1) / 2)}) to keep placement drive eligibility aligned.
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3 rounded-sm border border-border/70 bg-muted/20 p-3.5">
                        <Checkbox
                          id="sync-training"
                          checked={syncTrainingGroup}
                          onCheckedChange={(checked) => setSyncTrainingGroup(checked === true)}
                          className="mt-0.5"
                        />
                        <div className="space-y-0.5">
                          <Label htmlFor="sync-training" className="text-xs font-bold uppercase tracking-wider text-foreground cursor-pointer">
                            Auto-Sync Training Groups
                          </Label>
                          <p className="text-xs text-muted-foreground">
                            When a cohort advances to a new academic year, reassigns matching next-year training groups (or detaches stale ones).
                          </p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-sm border border-brown-800/20 bg-brown-800/5 p-3.5">
                      <p className="text-xs font-bold uppercase tracking-wider text-brown-800 dark:text-amber-400">
                        Semester 8 Graduation Archival
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Graduating students will have their academic profiles locked and active training group/batch assignments cleared, with full rollback support.
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Dry-Run Summary Sub-cards */}
                  <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-sm border border-border/70 bg-muted/20 p-3">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                        Transition
                      </p>
                      <p className="text-sm font-bold font-mono text-foreground mt-1 flex items-center gap-1">
                        {preview.isGraduation ? (
                          <>
                            Sem 8 <ArrowRight className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" /> Grad
                          </>
                        ) : (
                          <>
                            Sem {preview.fromSemester} <ArrowRight className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" /> Sem {preview.toSemester}
                          </>
                        )}
                      </p>
                    </div>
                    <div className="rounded-sm border border-brown-800/20 bg-brown-800/5 p-3">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-brown-800 dark:text-amber-400">
                        Selected to Promote
                      </p>
                      <p className="text-lg font-bold font-mono text-brown-800 dark:text-amber-400 mt-0.5">
                        {selectedIds.size} <span className="text-xs font-normal text-muted-foreground">/ {preview.totalMatched}</span>
                      </p>
                    </div>
                    <div className="rounded-sm border border-border/70 bg-muted/20 p-3">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                        Held Back
                      </p>
                      <p className="text-lg font-bold font-mono text-destructive mt-0.5">
                        {preview.heldBackCount}
                      </p>
                    </div>
                  </div>

                  {/* Eligible Students List */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                        Eligible Students ({selectedIds.size} selected)
                      </Label>
                      {preview.eligibleStudents.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedIds(
                              selectedIds.size === preview.eligibleStudents.length
                                ? new Set()
                                : new Set(preview.eligibleStudents.map((s) => s.id))
                            )
                          }
                          className="text-xs font-semibold text-brown-800 dark:text-amber-400 hover:underline cursor-pointer"
                        >
                          {selectedIds.size === preview.eligibleStudents.length ? "Deselect All" : "Select All"}
                        </button>
                      )}
                    </div>

                    {preview.eligibleStudents.length === 0 ? (
                      <div className="rounded-sm border border-border/70 bg-muted/20 p-4 text-center text-xs text-muted-foreground">
                        No students in Semester {preview.fromSemester} matched the promotion criteria.
                      </div>
                    ) : (
                      <div className="max-h-48 overflow-y-auto rounded-sm border border-border/70 divide-y divide-border/50">
                        {preview.eligibleStudents.map((s) => (
                          <label
                            key={s.id}
                            className="flex items-center justify-between px-3 py-2 text-xs hover:bg-muted/30 cursor-pointer"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <Checkbox
                                checked={selectedIds.has(s.id)}
                                onCheckedChange={() => toggleStudent(s.id)}
                              />
                              <div className="truncate">
                                <span className="font-semibold text-foreground">{s.name}</span>
                                <span className="text-muted-foreground font-mono ml-2">
                                  {s.rollNo || "No Roll"}
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <Badge variant="secondary" className="text-[10px] font-mono">
                                CGPA {s.cgpa?.toFixed(2) ?? "—"}
                              </Badge>
                              <Badge variant="outline" className="text-[10px] font-mono">
                                {s.totalBacklogs} BL
                              </Badge>
                            </div>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Held Back Students */}
                  {preview.heldBackStudents.length > 0 && (
                    <div className="space-y-2">
                      <Label className="text-xs font-bold uppercase tracking-wider text-destructive flex items-center gap-1.5">
                        <ShieldAlert className="h-3.5 w-3.5" /> Held Back ({preview.heldBackStudents.length})
                      </Label>
                      <div className="max-h-32 overflow-y-auto rounded-sm border border-destructive/30 bg-destructive/5 divide-y divide-destructive/15">
                        {preview.heldBackStudents.map((s) => (
                          <div key={s.id} className="flex items-center justify-between px-3 py-2 text-xs">
                            <div className="truncate">
                              <span className="font-semibold text-foreground">{s.name}</span>
                              <span className="text-muted-foreground font-mono ml-2">
                                {s.rollNo || "No Roll"}
                              </span>
                            </div>
                            <span className="text-[11px] text-destructive font-medium shrink-0">
                              {s.reason}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </ScrollArea>

            <DialogFooter className="p-6 pt-4 border-t border-border/50 flex items-center justify-between gap-2 shrink-0">
              {!preview ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setOpen(false)}
                    className="cursor-pointer"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    onClick={handleRunPreview}
                    disabled={isPreviewing}
                    className="min-w-[160px] font-semibold cursor-pointer"
                  >
                    {isPreviewing ? (
                      <span className="flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin" /> Evaluating...
                      </span>
                    ) : (
                      "Preview Promotion"
                    )}
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={resetPreview}
                    disabled={isExecuting}
                    className="cursor-pointer"
                  >
                    Back to Rules
                  </Button>
                  <Button
                    type="button"
                    onClick={handleExecutePromotion}
                    disabled={isExecuting || selectedIds.size === 0}
                    className="min-w-[180px] font-semibold cursor-pointer"
                  >
                    {isExecuting ? (
                      <span className="flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin" /> Promoting...
                      </span>
                    ) : (
                      <span className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4" />{" "}
                        {preview.isGraduation
                          ? `Graduate ${selectedIds.size} Student(s)`
                          : `Promote ${selectedIds.size} Student(s)`}
                      </span>
                    )}
                  </Button>
                </>
              )}
            </DialogFooter>
          </TabsContent>

          <TabsContent value="history" className="flex-1 flex flex-col min-h-0 mt-0">
            <ScrollArea className="flex-1 px-6 py-4">
              {loadingHistory ? (
                <div className="flex items-center justify-center py-12 text-xs text-muted-foreground gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" /> Loading promotion history...
                </div>
              ) : history.length === 0 ? (
                <div className="rounded-sm border border-border/70 bg-muted/20 p-8 text-center text-xs text-muted-foreground">
                  No student promotion batches recorded yet.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {history.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded-sm border border-border/70 bg-card p-3.5"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold font-mono text-foreground">
                            {item.isGraduation
                              ? "Sem 8 → Graduated"
                              : `Sem ${item.fromSemester} → Sem ${item.toSemester}`}
                          </span>
                          <Badge variant="secondary" className="text-[10px]">
                            {item.branch}
                          </Badge>
                          {item.isRolledBack && (
                            <Badge variant="outline" className="text-[10px] text-muted-foreground">
                              Rolled Back
                            </Badge>
                          )}
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                          Promoted <span className="font-semibold text-foreground">{item.promotedCount}</span> student(s)
                          {item.heldBackCount > 0 ? ` · ${item.heldBackCount} held back` : ""} · by {item.performedBy} on{" "}
                          {new Date(item.createdAt).toLocaleDateString()}
                        </p>
                      </div>

                      {!item.isRolledBack && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={rollingBackId === item.id}
                          onClick={() => handleRollback(item.id)}
                          className="shrink-0 cursor-pointer"
                        >
                          {rollingBackId === item.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <>
                              <RotateCcw className="h-3.5 w-3.5 mr-1.5" /> Rollback
                            </>
                          )}
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>

            <DialogFooter className="p-6 pt-4 border-t border-border/50 flex items-center justify-end shrink-0">
              <Button type="button" variant="outline" onClick={() => setOpen(false)} className="cursor-pointer">
                Close
              </Button>
            </DialogFooter>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
