"use client"

import React, { useCallback, useEffect, useState } from "react"
import { api } from "@/lib/api"
import { useRealtime } from "@/contexts/ably-context"
import { useToast } from "@/hooks/use-toast"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Calendar, CheckCircle2, Loader2, MessageSquare, Send, Star, XCircle } from "lucide-react"

interface RecruiterSlotsFeedbackPanelProps {
  mode: "recruiter" | "admin"
  onCreateDriveFromSlot?: (slot: any) => void
}

export function RecruiterSlotsFeedbackPanel({ mode, onCreateDriveFromSlot }: RecruiterSlotsFeedbackPanelProps) {
  const { toast } = useToast()
  const { client: ablyClient } = useRealtime()

  const [slots, setSlots] = useState<any[]>([])
  const [feedback, setFeedback] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  // Recruiter slot form
  const [roleTitle, setRoleTitle] = useState("")
  const [proposedDate, setProposedDate] = useState("")
  const [driveMode, setDriveMode] = useState("ON_CAMPUS")
  const [pptRequired, setPptRequired] = useState(true)
  const [expectedPanels, setExpectedPanels] = useState("2")
  const [slotNotes, setSlotNotes] = useState("")
  const [submittingSlot, setSubmittingSlot] = useState(false)

  // Recruiter feedback form
  const [techScore, setTechScore] = useState("4")
  const [commScore, setCommScore] = useState("4")
  const [aptScore, setAptScore] = useState("4")
  const [comments, setComments] = useState("")
  const [trainingSuggestions, setTrainingSuggestions] = useState("")
  const [submittingFeedback, setSubmittingFeedback] = useState(false)

  const [updatingSlotId, setUpdatingSlotId] = useState<string | null>(null)

  const loadData = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true)
      const [slotsRes, fbRes] = await Promise.all([
        api.get("/recruiter/slots", { fresh: silent }).catch(() => []),
        api.get("/recruiter/feedback", { fresh: silent }).catch(() => []),
      ])
      setSlots(Array.isArray(slotsRes) ? slotsRes : [])
      setFeedback(Array.isArray(fbRes) ? fbRes : [])
    } finally {
      if (!silent) setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  useEffect(() => {
    if (!ablyClient) return
    const channel = ablyClient.channels.get("admin_updates")
    const onLive = () => {
      void loadData(true)
    }
    channel.subscribe(onLive)
    return () => {
      channel.unsubscribe(onLive)
    }
  }, [ablyClient, loadData])

  const handleCreateSlot = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!roleTitle.trim() || !proposedDate) return
    setSubmittingSlot(true)
    try {
      await api.post("/recruiter/slots", {
        roleTitle,
        proposedDate,
        mode: driveMode,
        pptRequired,
        expectedPanels: Number(expectedPanels) || 2,
        notes: slotNotes,
      })
      toast({ title: "Slot Request Submitted", description: "T&P Cell will review and confirm your preferred date." })
      setRoleTitle("")
      setProposedDate("")
      setSlotNotes("")
      await loadData(true)
    } catch (error: any) {
      toast({ title: "Submission Failed", description: error?.message || "Could not submit slot request.", variant: "destructive" })
    } finally {
      setSubmittingSlot(false)
    }
  }

  const handleSlotDecision = async (id: string, status: "APPROVED" | "REJECTED") => {
    setUpdatingSlotId(id)
    try {
      await api.patch(`/recruiter/slots/${id}`, { status })
      toast({ title: `Slot ${status === "APPROVED" ? "Approved" : "Declined"}`, description: "Recruiter has been notified." })
      await loadData(true)
    } catch (error: any) {
      toast({ title: "Update Failed", description: error?.message || "Could not update slot request.", variant: "destructive" })
    } finally {
      setUpdatingSlotId(null)
    }
  }

  const handleCreateFeedback = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmittingFeedback(true)
    try {
      const overall = Math.round((Number(techScore) + Number(commScore) + Number(aptScore)) / 3)
      await api.post("/recruiter/feedback", {
        technicalScore: Number(techScore),
        communicationScore: Number(commScore),
        aptitudeScore: Number(aptScore),
        overallScore: overall,
        comments,
        trainingSuggestions,
      })
      toast({ title: "Feedback Submitted", description: "Thank you for sharing insights with our CDC team." })
      setComments("")
      setTrainingSuggestions("")
      await loadData(true)
    } catch (error: any) {
      toast({ title: "Submission Failed", description: error?.message || "Could not submit feedback.", variant: "destructive" })
    } finally {
      setSubmittingFeedback(false)
    }
  }

  if (loading) {
    return (
      <Card className="p-6 flex items-center justify-center text-xs text-muted-foreground">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading Slot Requests &amp; Feedback...
      </Card>
    )
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Slot Requests Card */}
      <Card className="overflow-hidden py-0 gap-0">
        <CardHeader className="border-b border-border/60 bg-muted/10 py-3 px-4">
          <CardTitle className="flex items-center gap-2 text-sm font-bold">
            <Calendar className="h-4 w-4 text-brown-800 dark:text-amber-400" />
            {mode === "admin" ? `Drive / PPT Slot Requests (${slots.length})` : "Request Campus Drive / PPT Slot"}
          </CardTitle>
          <CardDescription className="text-xs">
            {mode === "admin"
              ? "Approve or decline preferred drive and Pre-Placement Talk dates from recruiters."
              : "Propose a preferred date for your Pre-Placement Talk, test, and interviews."}
          </CardDescription>
        </CardHeader>
        <CardContent className="p-4 space-y-4">
          {mode === "recruiter" && (
            <form onSubmit={handleCreateSlot} className="space-y-3 border-b border-border/50 pb-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-[11px] font-bold uppercase tracking-wider">Role / Drive Title *</Label>
                  <Input value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} placeholder="e.g. Software Engineer 2026" required className="h-9 text-xs" />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px] font-bold uppercase tracking-wider">Preferred Date *</Label>
                  <Input type="date" value={proposedDate} onChange={(e) => setProposedDate(e.target.value)} required className="h-9 text-xs" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-[11px] font-bold uppercase tracking-wider">Drive Mode</Label>
                  <Select value={driveMode} onValueChange={setDriveMode}>
                    <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ON_CAMPUS">On-Campus</SelectItem>
                      <SelectItem value="VIRTUAL">Virtual</SelectItem>
                      <SelectItem value="HYBRID">Hybrid</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px] font-bold uppercase tracking-wider">Interview Panels</Label>
                  <Input type="number" min={1} max={30} value={expectedPanels} onChange={(e) => setExpectedPanels(e.target.value)} className="h-9 text-xs" />
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <Checkbox checked={pptRequired} onCheckedChange={(c) => setPptRequired(c === true)} />
                <span>Auditorium needed for Pre-Placement Talk (PPT)</span>
              </label>
              <Input value={slotNotes} onChange={(e) => setSlotNotes(e.target.value)} placeholder="Additional notes (labs needed, AV setup...)" className="h-9 text-xs" />
              <Button type="submit" size="sm" disabled={submittingSlot} className="cursor-pointer">
                {submittingSlot ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Send className="mr-1.5 h-3.5 w-3.5" />}
                Submit Slot Request
              </Button>
            </form>
          )}

          <div className="space-y-2">
            {slots.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-4">No slot requests yet.</p>
            ) : (
              slots.map((slot) => (
                <div key={slot.id} className="rounded-md border border-border/60 bg-muted/10 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-bold text-foreground flex items-center gap-2 flex-wrap">
                      <span>{slot.companyName} — {slot.roleTitle}</span>
                      <Badge variant="outline" className="text-[9px] uppercase font-bold">{slot.status}</Badge>
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      {new Date(slot.proposedDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })} • {slot.mode} • {slot.expectedPanels} panels {slot.pptRequired ? "• PPT Auditorium" : ""}
                    </p>
                    {slot.notes && <p className="text-[11px] text-muted-foreground italic mt-0.5">{slot.notes}</p>}
                  </div>
                  {mode === "admin" && slot.status === "APPROVED" && onCreateDriveFromSlot && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onCreateDriveFromSlot(slot)}
                      className="h-7 px-2.5 text-[11px] font-semibold cursor-pointer shrink-0"
                    >
                      Schedule Drive
                    </Button>
                  )}
                  {mode === "admin" && slot.status === "PENDING" && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={updatingSlotId === slot.id}
                        onClick={() => handleSlotDecision(slot.id, "APPROVED")}
                        className="h-7 px-2 text-[11px] text-success border-success/30 hover:bg-success/10 cursor-pointer"
                      >
                        <CheckCircle2 className="mr-1 h-3 w-3" /> Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={updatingSlotId === slot.id}
                        onClick={() => handleSlotDecision(slot.id, "REJECTED")}
                        className="h-7 px-2 text-[11px] text-destructive border-destructive/30 hover:bg-destructive/10 cursor-pointer"
                      >
                        <XCircle className="mr-1 h-3 w-3" /> Decline
                      </Button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Post-Drive Feedback Card */}
      <Card className="overflow-hidden py-0 gap-0">
        <CardHeader className="border-b border-border/60 bg-muted/10 py-3 px-4">
          <CardTitle className="flex items-center gap-2 text-sm font-bold">
            <MessageSquare className="h-4 w-4 text-brown-800 dark:text-amber-400" />
            {mode === "admin" ? `Recruiter Feedback & CDC Insights (${feedback.length})` : "Post-Drive Candidate Feedback"}
          </CardTitle>
          <CardDescription className="text-xs">
            {mode === "admin"
              ? "Actionable recruiter feedback to continuously refine CDC training."
              : "Rate student preparedness to help our CDC team improve training."}
          </CardDescription>
        </CardHeader>
        <CardContent className="p-4 space-y-4">
          {mode === "recruiter" && (
            <form onSubmit={handleCreateFeedback} className="space-y-3 border-b border-border/50 pb-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {[
                  { label: "Technical", val: techScore, set: setTechScore },
                  { label: "Communication", val: commScore, set: setCommScore },
                  { label: "Aptitude", val: aptScore, set: setAptScore },
                ].map((item) => (
                  <div key={item.label} className="space-y-1">
                    <Label className="text-[10px] font-bold uppercase tracking-wider">{item.label} (1–5)</Label>
                    <Select value={item.val} onValueChange={item.set}>
                      <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {["1", "2", "3", "4", "5"].map((n) => (
                          <SelectItem key={n} value={n}>{n} / 5</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ))}
              </div>
              <Textarea value={comments} onChange={(e) => setComments(e.target.value)} placeholder="Overall impressions of candidate quality..." rows={2} className="text-xs" />
              <Textarea value={trainingSuggestions} onChange={(e) => setTrainingSuggestions(e.target.value)} placeholder="Suggestions for CDC training (e.g. more SQL, DSA, mock interviews)..." rows={2} className="text-xs" />
              <Button type="submit" size="sm" disabled={submittingFeedback} className="cursor-pointer">
                {submittingFeedback ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Star className="mr-1.5 h-3.5 w-3.5" />}
                Submit Feedback
              </Button>
            </form>
          )}

          <div className="space-y-2">
            {feedback.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-4">No post-drive feedback submitted yet.</p>
            ) : (
              feedback.map((f) => (
                <div key={f.id} className="rounded-md border border-border/60 bg-muted/10 p-3 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-foreground">{f.companyName}</span>
                    <Badge variant="outline" className="text-[10px] font-bold text-amber-700 dark:text-amber-400">
                      Overall {f.overallScore}/5
                    </Badge>
                  </div>
                  <div className="flex gap-3 text-[11px] text-muted-foreground">
                    <span>Tech: {f.technicalScore}/5</span>
                    <span>Comm: {f.communicationScore}/5</span>
                    <span>Apt: {f.aptitudeScore}/5</span>
                  </div>
                  {f.comments && <p className="text-[11px] text-foreground/90">{f.comments}</p>}
                  {f.trainingSuggestions && (
                    <p className="text-[11px] text-amber-700 dark:text-amber-400 font-medium">
                      CDC Suggestion: {f.trainingSuggestions}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
