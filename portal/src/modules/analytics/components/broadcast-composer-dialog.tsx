"use client"

import { useEffect, useState } from "react"
import {
  Briefcase,
  Building2,
  GraduationCap,
  Loader2,
  Mail,
  Megaphone,
  Send,
  UserCheck,
  Users,
} from "lucide-react"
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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { api } from "@/lib/api"
import { useToast } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"

interface BroadcastGroup {
  id: string
  name: string
  branch: string
  year: number | null
  _count: { students: number }
}

interface BroadcastDrive {
  id: string
  role: string
  status: string
  company: { name: string }
  _count: { applications: number }
}

interface BroadcastComposerDialogProps {
  onSent?: () => void
}

type AudienceType =
  | "ALL_STUDENTS"
  | "TRAINING_GROUP"
  | "BRANCH_SEMESTER"
  | "DRIVE_APPLICANTS"
  | "INDIVIDUAL"

const AUDIENCE_TILES: Array<{
  id: AudienceType
  label: string
  icon: typeof Users
}> = [
  { id: "ALL_STUDENTS", label: "All Students", icon: GraduationCap },
  { id: "TRAINING_GROUP", label: "Cohort", icon: Users },
  { id: "BRANCH_SEMESTER", label: "Branch / Sem", icon: Building2 },
  { id: "DRIVE_APPLICANTS", label: "Drive", icon: Briefcase },
  { id: "INDIVIDUAL", label: "Individual", icon: UserCheck },
]

const BRANCHES = [
  "Computer Science and Engineering",
  "Information Technology",
  "Electronics and Communication Engineering",
  "Mechanical Engineering",
  "Civil Engineering",
  "Electrical Engineering",
  "Management Studies",
  "Computer Applications",
]

export function BroadcastComposerDialog({ onSent }: BroadcastComposerDialogProps) {
  const { toast } = useToast()
  const [open, setOpen] = useState(false)
  const [loadingMeta, setLoadingMeta] = useState(false)
  const [sending, setSending] = useState(false)

  const [groups, setGroups] = useState<BroadcastGroup[]>([])
  const [drives, setDrives] = useState<BroadcastDrive[]>([])

  const [audienceType, setAudienceType] = useState<AudienceType>("ALL_STUDENTS")
  const [trainingGroupId, setTrainingGroupId] = useState("")
  const [branch, setBranch] = useState("all")
  const [semester, setSemester] = useState("all")
  const [driveId, setDriveId] = useState("")
  const [identifiers, setIdentifiers] = useState("")
  const [priority, setPriority] = useState<"INFO" | "WARNING" | "SUCCESS">("INFO")
  const [title, setTitle] = useState("")
  const [message, setMessage] = useState("")
  const [sendEmail, setSendEmail] = useState(false)

  useEffect(() => {
    if (!open) return
    const loadMeta = async () => {
      setLoadingMeta(true)
      try {
        const res = await api.get("/messages/broadcast")
        setGroups(res.groups || [])
        setDrives(res.drives || [])
      } catch {
        // Non-blocking
      } finally {
        setLoadingMeta(false)
      }
    }
    loadMeta()
  }, [open])

  const resetForm = () => {
    setTitle("")
    setMessage("")
    setIdentifiers("")
    setSendEmail(false)
    setPriority("INFO")
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !message.trim()) return

    setSending(true)
    try {
      const res = await api.post("/messages/broadcast", {
        audienceType,
        trainingGroupId: audienceType === "TRAINING_GROUP" ? trainingGroupId : undefined,
        branch: audienceType === "BRANCH_SEMESTER" ? branch : undefined,
        semester:
          audienceType === "BRANCH_SEMESTER" && semester !== "all"
            ? Number(semester)
            : undefined,
        driveId: audienceType === "DRIVE_APPLICANTS" ? driveId : undefined,
        identifiers: audienceType === "INDIVIDUAL" ? identifiers : undefined,
        priority,
        title: title.trim(),
        message: message.trim(),
        sendEmail,
      })

      toast({
        title: "Message Dispatched",
        description: res.message,
      })
      resetForm()
      setOpen(false)
      onSent?.()
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Broadcast Failed",
        description: error?.message || "Could not send message.",
      })
    } finally {
      setSending(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="h-9 gap-1.5 font-semibold cursor-pointer">
          <Megaphone className="h-4 w-4" /> Send Message
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-lg md:max-w-[620px] max-h-[90vh] flex flex-col p-0 gap-0 border-border/80 shadow-xl overflow-hidden">
        <DialogHeader className="p-6 pb-4 border-b border-border/50 bg-muted/20 shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-sm bg-brown-800/10 text-brown-800 dark:bg-amber-400/10 dark:text-amber-400 border border-brown-800/20 dark:border-amber-400/20 shrink-0">
              <Megaphone className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-xl font-bold font-display text-foreground">
                Send ERP Broadcast
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Deliver in-app notifications and optional email alerts to targeted students.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0">
          <ScrollArea className="flex-1 px-6 py-5">
            <div className="space-y-5">
              {/* Target Audience Tiles */}
              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                  Target Audience <span className="text-destructive">*</span>
                </Label>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {AUDIENCE_TILES.map((tile) => {
                    const Icon = tile.icon
                    const active = audienceType === tile.id
                    return (
                      <button
                        key={tile.id}
                        type="button"
                        onClick={() => setAudienceType(tile.id)}
                        className={cn(
                          "flex flex-col items-center justify-center gap-1 rounded-sm border p-2.5 text-[11px] font-semibold transition-all cursor-pointer",
                          active
                            ? "border-brown-800 bg-brown-800/10 text-brown-900 shadow-xs ring-1 ring-brown-800 dark:text-amber-400 dark:ring-amber-500"
                            : "border-border/70 bg-card text-muted-foreground hover:bg-muted/40 hover:text-foreground"
                        )}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="truncate">{tile.label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Conditional Audience Selector */}
              {audienceType === "TRAINING_GROUP" && (
                <div className="space-y-2">
                  <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                    Select Training Cohort <span className="text-destructive">*</span>
                  </Label>
                  <Select value={trainingGroupId} onValueChange={setTrainingGroupId}>
                    <SelectTrigger className="h-10 rounded-sm bg-card border-border/80 text-sm">
                      <SelectValue placeholder={loadingMeta ? "Loading cohorts..." : "Choose a cohort"} />
                    </SelectTrigger>
                    <SelectContent>
                      {groups.map((g) => (
                        <SelectItem key={g.id} value={g.id}>
                          {g.name} ({g.branch === "ALL" ? "All Branches" : g.branch} · {g._count.students} students)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {audienceType === "BRANCH_SEMESTER" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                      Branch
                    </Label>
                    <Select value={branch} onValueChange={setBranch}>
                      <SelectTrigger className="h-10 rounded-sm bg-card border-border/80 text-sm">
                        <SelectValue placeholder="All Branches" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Branches</SelectItem>
                        {BRANCHES.map((b) => (
                          <SelectItem key={b} value={b}>
                            {b}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                      Semester
                    </Label>
                    <Select value={semester} onValueChange={setSemester}>
                      <SelectTrigger className="h-10 rounded-sm bg-card border-border/80 text-sm">
                        <SelectValue placeholder="All Semesters" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Semesters</SelectItem>
                        {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                          <SelectItem key={sem} value={sem.toString()}>
                            Semester {sem}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}

              {audienceType === "DRIVE_APPLICANTS" && (
                <div className="space-y-2">
                  <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                    Select Placement Drive <span className="text-destructive">*</span>
                  </Label>
                  <Select value={driveId} onValueChange={setDriveId}>
                    <SelectTrigger className="h-10 rounded-sm bg-card border-border/80 text-sm">
                      <SelectValue placeholder={loadingMeta ? "Loading drives..." : "Choose a placement drive"} />
                    </SelectTrigger>
                    <SelectContent>
                      {drives.map((d) => (
                        <SelectItem key={d.id} value={d.id}>
                          {d.company.name} — {d.role} ({d._count.applications} applicants)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {audienceType === "INDIVIDUAL" && (
                <div className="space-y-2">
                  <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                    Student IDs or Emails <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    value={identifiers}
                    onChange={(e) => setIdentifiers(e.target.value)}
                    placeholder="e.g. GLB2023001, 2201920100045, student@glbitm.ac.in"
                    className="h-10 rounded-sm bg-card border-border/80 font-mono text-xs"
                  />
                </div>
              )}

              {/* Priority Chips */}
              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                  Message Priority
                </Label>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { id: "INFO", label: "Standard Update" },
                      { id: "WARNING", label: "Important Notice" },
                      { id: "SUCCESS", label: "Result / Milestone" },
                    ] as const
                  ).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setPriority(p.id)
                        if (p.id === "WARNING") setSendEmail(true)
                      }}
                      className={cn(
                        "rounded-sm border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer",
                        priority === p.id
                          ? "border-brown-800 bg-brown-800/10 text-brown-900 ring-1 ring-brown-800 dark:text-amber-400 dark:ring-amber-500"
                          : "border-border/70 bg-card text-muted-foreground hover:bg-muted/40 hover:text-foreground"
                      )}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Title & Body */}
              <div className="space-y-2">
                <Label htmlFor="msg-title" className="text-xs font-bold uppercase tracking-wider text-foreground">
                  Subject / Title <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="msg-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. TCS NQT Reporting Schedule & Hall Ticket"
                  className="h-10 rounded-sm bg-card border-border/80 text-sm"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="msg-body" className="text-xs font-bold uppercase tracking-wider text-foreground">
                  Message Content <span className="text-destructive">*</span>
                </Label>
                <Textarea
                  id="msg-body"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Write clear instructions, venue details, or deadlines..."
                  rows={4}
                  className="rounded-sm bg-card border-border/80 text-sm resize-none"
                  required
                />
              </div>

              {/* Dual-Channel Email Toggle */}
              <div className="flex items-start gap-3 rounded-sm border border-brown-800/20 bg-brown-800/5 p-3.5">
                <Checkbox
                  id="send-email"
                  checked={sendEmail}
                  onCheckedChange={(checked) => setSendEmail(checked === true)}
                  className="mt-0.5"
                />
                <div className="space-y-0.5">
                  <Label
                    htmlFor="send-email"
                    className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5 cursor-pointer"
                  >
                    <Mail className="h-3.5 w-3.5 text-brown-800 dark:text-amber-400" />
                    Important: Also Send via Email
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Delivers this notice to every matched student&apos;s email inbox in addition to their in-app notification feed.
                  </p>
                </div>
              </div>
            </div>
          </ScrollArea>

          <DialogFooter className="p-6 pt-4 border-t border-border/50 flex items-center justify-end gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={sending}
              className="cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={sending || !title.trim() || !message.trim()}
              className="min-w-[160px] font-semibold cursor-pointer"
            >
              {sending ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" /> Sending...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Send className="h-4 w-4" /> Dispatch Message
                </span>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
