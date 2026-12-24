"use client"

import React, { useState } from "react"
import Link from "next/link"
import { api } from "@/lib/api"
import { useToast } from "@/hooks/use-toast"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { AlertTriangle, CheckCircle2, FileText, Loader2, LogOut } from "lucide-react"

interface StudentOptOutBannerProps {
  profile: any
  onUpdated: () => void
}

const OPT_OUT_REASONS = [
  "Higher Studies (MS / M.Tech / MBA)",
  "Competitive Exams (GATE / CAT / UPSC)",
  "Off-Campus Placement Secured",
  "Entrepreneurship / Startup",
  "Family Business",
]

export function StudentOptOutBanner({ profile, onUpdated }: StudentOptOutBannerProps) {
  const { toast } = useToast()
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState(OPT_OUT_REASONS[0])
  const [submitting, setSubmitting] = useState(false)

  if (!profile) return null

  const handleConfirmOptOut = async () => {
    setSubmitting(true)
    try {
      await api.patch("/students/placement-policy", {
        isOptedOut: true,
        optOutReason: reason,
      })
      toast({ title: "Placement Opt-Out Recorded", description: "You are now marked as opted out for this placement cycle." })
      setOpen(false)
      onUpdated()
    } catch (error: any) {
      toast({ title: "Action Failed", description: error?.message || "Could not record opt-out.", variant: "destructive" })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      {profile.isDebarred ? (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-destructive font-semibold">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              Placement Access Temporarily Debarred{profile.debarReason ? `: ${profile.debarReason}` : "."}
              {profile.debarredUntil ? ` (Until ${new Date(profile.debarredUntil).toLocaleDateString("en-IN")})` : ""}
            </span>
          </div>
          <Badge variant="outline" className="border-destructive/40 text-destructive text-[10px] uppercase font-bold">Restricted</Badge>
        </div>
      ) : profile.isOptedOut ? (
        <div className="rounded-md border border-amber-500/30 bg-amber-500/10 px-4 py-3 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 font-semibold">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>You have opted out of campus placements ({profile.optOutReason || "Declared"}). Contact T&amp;P Cell to reinstate.</span>
          </div>
          <Badge variant="outline" className="border-amber-500/40 text-amber-700 dark:text-amber-400 text-[10px] uppercase font-bold">Opted Out</Badge>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2 rounded-md border border-border/60 bg-muted/15 px-3.5 py-2 text-xs">
          <span className="text-muted-foreground">
            Pursuing higher studies, GATE/CAT, or already placed off-campus?
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <Button variant="outline" size="sm" asChild className="h-7 text-[11px] gap-1">
              <Link href="/student/resume">
                <FileText className="h-3 w-3" /> Resume PDF
              </Link>
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setOpen(true)} className="h-7 text-[11px] text-muted-foreground hover:text-destructive gap-1 cursor-pointer">
              <LogOut className="h-3 w-3" /> Opt Out
            </Button>
          </div>
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">Declare Placement Opt-Out</DialogTitle>
            <DialogDescription className="text-xs">
              Opting out removes you from active campus drives and excludes you from the unplaced eligible pool in NIRF/NAAC reports. Only T&amp;P Admin can reinstate eligibility later.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Select value={reason} onValueChange={setReason}>
              <SelectTrigger className="h-10 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                {OPT_OUT_REASONS.map((r) => (
                  <SelectItem key={r} value={r}>{r}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="destructive" disabled={submitting} onClick={handleConfirmOptOut} className="cursor-pointer">
              {submitting ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : null}
              Confirm Opt-Out
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
