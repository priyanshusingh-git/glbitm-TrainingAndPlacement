"use client"

import React, { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { api } from "@/lib/api"
import { useRealtime } from "@/contexts/ably-context"
import { useToast } from "@/hooks/use-toast"
import { PageHeader } from "@/components/layout/page-header"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { LoadingGrid } from "@/components/ui/loading-states"
import {
  ArrowLeft,
  Users,
  Layers,
  Briefcase,
  MessageSquare,
  Plus,
  Trash2,
  Loader2,
  Copy,
  CheckCircle2,
  Globe,
  Mail,
  Phone,
  Video,
  ExternalLink,
  Calendar,
} from "lucide-react"

export function CompanyHubClient() {
  const params = useParams()
  const router = useRouter()
  const companyId = params?.id as string
  const { toast } = useToast()
  const { client: ablyClient } = useRealtime()

  const [company, setCompany] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  // Add HR Contact
  const [hrName, setHrName] = useState("")
  const [hrDesignation, setHrDesignation] = useState("Campus Recruiter")
  const [hrEmail, setHrEmail] = useState("")
  const [hrPhone, setHrPhone] = useState("")
  const [hrIsPrimary, setHrIsPrimary] = useState(false)
  const [hrCreateLogin, setHrCreateLogin] = useState(true)
  const [savingHr, setSavingHr] = useState(false)
  const [credentials, setCredentials] = useState<{ email: string; password: string } | null>(null)

  // Add Panel
  const [panelName, setPanelName] = useState("")
  const [panelType, setPanelType] = useState("TECHNICAL")
  const [panelInterviewer, setPanelInterviewer] = useState("")
  const [panelEmail, setPanelEmail] = useState("")
  const [panelPhone, setPanelPhone] = useState("")
  const [panelLink, setPanelLink] = useState("")
  const [savingPanel, setSavingPanel] = useState(false)

  const [removingId, setRemovingId] = useState<string | null>(null)

  const fetchHub = useCallback(async (silent = false) => {
    if (!companyId) return
    try {
      if (!silent) setLoading(true)
      const data = await api.get(`/companies/${companyId}`, { fresh: silent })
      setCompany(data)
    } catch (error: any) {
      if (!silent) {
        toast({ title: "Error", description: error?.message || "Failed to load company hub.", variant: "destructive" })
      }
    } finally {
      if (!silent) setLoading(false)
    }
  }, [companyId, toast])

  useEffect(() => {
    fetchHub()
  }, [fetchHub])

  useEffect(() => {
    if (!ablyClient) return
    const channel = ablyClient.channels.get("admin_updates")
    const onLive = () => {
      void fetchHub(true)
    }
    channel.subscribe(onLive)
    return () => {
      channel.unsubscribe(onLive)
    }
  }, [ablyClient, fetchHub])

  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!hrName.trim() || !hrEmail.trim()) return
    setSavingHr(true)
    try {
      const res = await api.post(`/companies/${companyId}/contacts`, {
        name: hrName,
        designation: hrDesignation,
        email: hrEmail,
        phone: hrPhone,
        isPrimary: hrIsPrimary,
        createPortalLogin: hrCreateLogin,
      })
      toast({ title: "HR Contact Added", description: `${hrName} saved to ${company?.name}.` })
      setHrName("")
      setHrEmail("")
      setHrPhone("")
      setHrIsPrimary(false)
      if (res.credentials) setCredentials(res.credentials)
      await fetchHub(true)
    } catch (error: any) {
      toast({ title: "Failed", description: error?.message || "Could not add contact.", variant: "destructive" })
    } finally {
      setSavingHr(false)
    }
  }

  const handleRemoveContact = async (contactId: string) => {
    setRemovingId(contactId)
    try {
      await api.delete(`/companies/${companyId}/contacts?contactId=${contactId}`)
      toast({ title: "Contact Removed" })
      await fetchHub(true)
    } catch (error: any) {
      toast({ title: "Error", description: error?.message, variant: "destructive" })
    } finally {
      setRemovingId(null)
    }
  }

  const handleAddPanel = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!panelName.trim() || !panelInterviewer.trim()) return
    setSavingPanel(true)
    try {
      await api.post(`/companies/${companyId}/panels`, {
        name: panelName,
        panelType,
        interviewer: panelInterviewer,
        email: panelEmail,
        phone: panelPhone,
        meetingLink: panelLink,
      })
      toast({ title: "Interview Panel Added", description: `${panelName} added.` })
      setPanelName("")
      setPanelInterviewer("")
      setPanelEmail("")
      setPanelPhone("")
      setPanelLink("")
      await fetchHub(true)
    } catch (error: any) {
      toast({ title: "Failed", description: error?.message || "Could not add panel.", variant: "destructive" })
    } finally {
      setSavingPanel(false)
    }
  }

  const handleRemovePanel = async (panelId: string) => {
    setRemovingId(panelId)
    try {
      await api.delete(`/companies/${companyId}/panels?panelId=${panelId}`)
      toast({ title: "Panel Removed" })
      await fetchHub(true)
    } catch (error: any) {
      toast({ title: "Error", description: error?.message, variant: "destructive" })
    } finally {
      setRemovingId(null)
    }
  }

  if (loading) {
    return (
      <div className="space-y-4 pb-8">
        <PageHeader title="Corporate Partner Hub" description="Loading partner workspace..." className="mb-4" />
        <LoadingGrid items={4} />
      </div>
    )
  }

  if (!company) {
    return (
      <div className="space-y-4 pb-8">
        <Card className="p-8 text-center">
          <p className="text-sm font-semibold">Company not found.</p>
          <Button variant="outline" size="sm" onClick={() => router.push("/admin/companies")} className="mt-4">
            <ArrowLeft className="mr-1.5 h-3.5 w-3.5" /> Back to Companies
          </Button>
        </Card>
      </div>
    )
  }

  const contacts: any[] = company.contacts || []
  const panels: any[] = company.panels || []
  const drives: any[] = company.placementDrives || []
  const slots: any[] = company.slotRequests || []
  const feedback: any[] = company.feedback || []
  const avgFeedback =
    feedback.length > 0
      ? (feedback.reduce((sum, f) => sum + (f.overallScore || 0), 0) / feedback.length).toFixed(1)
      : "—"

  return (
    <div className="space-y-4 pb-10">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Link href="/admin/companies" className="inline-flex items-center gap-1 hover:text-foreground font-semibold">
          <ArrowLeft className="h-3.5 w-3.5" /> Companies &amp; Recruiters
        </Link>
        <span>/</span>
        <span className="text-foreground font-semibold">{company.name}</span>
      </div>

      <PageHeader
        title={company.name}
        description={[company.industry || "Corporate Partner", company.location || "India", company.tier].filter(Boolean).join(" • ")}
        className="mb-4"
        action={
          <div className="flex items-center gap-2">
            {company.website && (
              <Button variant="outline" size="sm" asChild className="h-9 text-xs">
                <a href={company.website.startsWith("http") ? company.website : `https://${company.website}`} target="_blank" rel="noreferrer">
                  <Globe className="mr-1.5 h-3.5 w-3.5" /> Website
                </a>
              </Button>
            )}
            <Button size="sm" asChild className="h-9 text-xs">
              <Link href="/admin/placements">
                <Briefcase className="mr-1.5 h-3.5 w-3.5" /> Manage Drives
              </Link>
            </Button>
          </div>
        }
      />

      {/* Compact 4-Card KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">HR &amp; Recruiters</p>
            <p className="text-xl font-bold font-display tabular-nums mt-0.5">{contacts.length}</p>
          </div>
          <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-brown-800/10 text-brown-800">
            <Users className="h-4 w-4" />
          </div>
        </div>
        <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Interview Panels</p>
            <p className="text-xl font-bold font-display tabular-nums mt-0.5">{panels.length}</p>
          </div>
          <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-amber-500/10 text-amber-700 dark:text-amber-400">
            <Layers className="h-4 w-4" />
          </div>
        </div>
        <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Campus Drives</p>
            <p className="text-xl font-bold font-display tabular-nums mt-0.5">{drives.length}</p>
          </div>
          <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-brown-800/10 text-brown-800">
            <Briefcase className="h-4 w-4" />
          </div>
        </div>
        <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Avg Feedback</p>
            <p className="text-xl font-bold font-display tabular-nums mt-0.5">{avgFeedback === "—" ? "—" : `${avgFeedback}/5`}</p>
          </div>
          <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-success/10 text-success">
            <MessageSquare className="h-4 w-4" />
          </div>
        </div>
      </div>

      {/* Unified Tabs */}
      <Tabs defaultValue="hr" className="space-y-4">
        <div className="border-b border-border/60 pb-2.5">
          <TabsList className="w-full sm:w-auto">
            <TabsTrigger value="hr">HR &amp; Recruiter Logins ({contacts.length})</TabsTrigger>
            <TabsTrigger value="panels">Interview Panels ({panels.length})</TabsTrigger>
            <TabsTrigger value="drives">Drives &amp; Slots ({drives.length})</TabsTrigger>
            <TabsTrigger value="feedback">Feedback ({feedback.length})</TabsTrigger>
          </TabsList>
        </div>

        {/* HR & Recruiter Logins Tab */}
        <TabsContent value="hr" className="space-y-4">
          <Card className="overflow-hidden py-0 gap-0">
            <CardHeader className="border-b border-border/60 bg-muted/10 py-3 px-4">
              <CardTitle className="text-sm font-bold">Add HR Contact / Recruiter Account</CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              <form onSubmit={handleAddContact} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <Input value={hrName} onChange={(e) => setHrName(e.target.value)} placeholder="Full Name *" required className="h-9 text-xs" />
                  <Input value={hrDesignation} onChange={(e) => setHrDesignation(e.target.value)} placeholder="Designation (e.g. HR Lead)" className="h-9 text-xs" />
                  <Input type="email" value={hrEmail} onChange={(e) => setHrEmail(e.target.value)} placeholder="Official Email *" required className="h-9 text-xs" />
                  <Input value={hrPhone} onChange={(e) => setHrPhone(e.target.value)} placeholder="Phone / WhatsApp" className="h-9 text-xs" />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-4 text-xs">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <Checkbox checked={hrCreateLogin} onCheckedChange={(c) => setHrCreateLogin(c === true)} />
                      <span>Create Recruiter Portal Login</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <Checkbox checked={hrIsPrimary} onCheckedChange={(c) => setHrIsPrimary(c === true)} />
                      <span>Set as Primary HR</span>
                    </label>
                  </div>
                  <Button type="submit" size="sm" disabled={savingHr} className="h-8 text-xs cursor-pointer">
                    {savingHr ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Plus className="mr-1.5 h-3.5 w-3.5" />}
                    Add Contact
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {contacts.length === 0 ? (
              <Card className="col-span-full p-8 text-center text-xs text-muted-foreground">
                No HR contacts added yet.
              </Card>
            ) : (
              contacts.map((c) => (
                <Card key={c.id} className="p-4 flex items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm text-foreground">{c.name}</span>
                      {c.isPrimary && <Badge variant="outline" className="text-[9px] font-bold uppercase border-brown-800/30 bg-brown-800/5 text-brown-800 dark:text-amber-400">Primary HR</Badge>}
                      {c.portalAccount && (
                        <Badge variant="outline" className="text-[9px] font-bold uppercase border-success/30 bg-success/10 text-success">
                          {c.portalAccount.isSuspended ? "Suspended" : "Portal Active"}
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">{c.designation || "HR Contact"}</p>
                    <div className="flex flex-wrap gap-3 pt-1 text-[11px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1 font-mono"><Mail className="h-3 w-3" /> {c.email}</span>
                      {c.phone && <span className="inline-flex items-center gap-1"><Phone className="h-3 w-3" /> {c.phone}</span>}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    disabled={removingId === c.id}
                    onClick={() => handleRemoveContact(c.id)}
                    className="h-8 w-8 text-destructive hover:bg-destructive/10 shrink-0 cursor-pointer"
                  >
                    {removingId === c.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                  </Button>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        {/* Interview Panels Tab */}
        <TabsContent value="panels" className="space-y-4">
          <Card className="overflow-hidden py-0 gap-0">
            <CardHeader className="border-b border-border/60 bg-muted/10 py-3 px-4">
              <CardTitle className="text-sm font-bold">Add Reusable Interview Panel / Evaluator</CardTitle>
              <CardDescription className="text-xs">
                Save technical, HR, GD, and managerial panels associated with {company.name}.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-4">
              <form onSubmit={handleAddPanel} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <Input value={panelName} onChange={(e) => setPanelName(e.target.value)} placeholder="Panel Name * (e.g. Tech Panel 1)" required className="h-9 text-xs" />
                  <Select value={panelType} onValueChange={setPanelType}>
                    <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="TECHNICAL">Technical Panel</SelectItem>
                      <SelectItem value="HR">HR Panel</SelectItem>
                      <SelectItem value="GD">GD Evaluator</SelectItem>
                      <SelectItem value="MANAGERIAL">Managerial Panel</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input value={panelInterviewer} onChange={(e) => setPanelInterviewer(e.target.value)} placeholder="Interviewer Name(s) *" required className="h-9 text-xs" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <Input type="email" value={panelEmail} onChange={(e) => setPanelEmail(e.target.value)} placeholder="Interviewer Email (optional)" className="h-9 text-xs" />
                  <Input value={panelPhone} onChange={(e) => setPanelPhone(e.target.value)} placeholder="Phone (optional)" className="h-9 text-xs" />
                  <Input value={panelLink} onChange={(e) => setPanelLink(e.target.value)} placeholder="Virtual Meet / Teams Link (optional)" className="h-9 text-xs" />
                </div>
                <div className="flex justify-end">
                  <Button type="submit" size="sm" disabled={savingPanel} className="h-8 text-xs cursor-pointer">
                    {savingPanel ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Plus className="mr-1.5 h-3.5 w-3.5" />}
                    Save Panel
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {panels.length === 0 ? (
              <Card className="col-span-full p-8 text-center text-xs text-muted-foreground">
                No interview panels saved for this company yet.
              </Card>
            ) : (
              panels.map((p) => (
                <Card key={p.id} className="p-4 flex items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm text-foreground">{p.name}</span>
                      <Badge variant="outline" className="text-[9px] font-bold uppercase">{p.panelType}</Badge>
                    </div>
                    <p className="text-xs font-medium text-foreground/90">Evaluator(s): {p.interviewer}</p>
                    <div className="flex flex-wrap gap-3 pt-1 text-[11px] text-muted-foreground">
                      {p.email && <span className="inline-flex items-center gap-1 font-mono"><Mail className="h-3 w-3" /> {p.email}</span>}
                      {p.phone && <span className="inline-flex items-center gap-1"><Phone className="h-3 w-3" /> {p.phone}</span>}
                      {p.meetingLink && (
                        <a href={p.meetingLink} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-brown-800 dark:text-amber-400 underline">
                          <Video className="h-3 w-3" /> Join Link
                        </a>
                      )}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    disabled={removingId === p.id}
                    onClick={() => handleRemovePanel(p.id)}
                    className="h-8 w-8 text-destructive hover:bg-destructive/10 shrink-0 cursor-pointer"
                  >
                    {removingId === p.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                  </Button>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        {/* Drives & Slot Requests Tab */}
        <TabsContent value="drives" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {drives.length === 0 ? (
              <Card className="col-span-full p-8 text-center text-xs text-muted-foreground">
                No placement drives recorded for {company.name} yet.
              </Card>
            ) : (
              drives.map((d) => (
                <Card key={d.id} className="p-4 flex items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-foreground">{d.role}</span>
                      <Badge variant="outline" className="text-[9px] uppercase font-bold">{d.status}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-2">
                      <Calendar className="h-3 w-3" /> {new Date(d.date).toLocaleDateString("en-IN")} • {d.ctc} • {d._count?.applications || 0} applicants ({d.applications?.length || 0} placed)
                    </p>
                  </div>
                  <Button size="sm" variant="outline" asChild className="h-8 text-xs">
                    <Link href={`/admin/placements/${d.id}`}>
                      Pipeline <ExternalLink className="ml-1 h-3 w-3" />
                    </Link>
                  </Button>
                </Card>
              ))
            )}
          </div>

          {slots.length > 0 && (
            <Card className="p-4 space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Recruiter Slot Requests</h4>
              {slots.map((s) => (
                <div key={s.id} className="flex items-center justify-between text-xs border-t border-border/40 pt-2">
                  <span>{s.roleTitle} — {new Date(s.proposedDate).toLocaleDateString("en-IN")} ({s.mode})</span>
                  <Badge variant="outline" className="text-[9px] font-bold uppercase">{s.status}</Badge>
                </div>
              ))}
            </Card>
          )}
        </TabsContent>

        {/* Feedback Tab */}
        <TabsContent value="feedback" className="space-y-3">
          {feedback.length === 0 ? (
            <Card className="p-8 text-center text-xs text-muted-foreground">
              No post-drive feedback submitted by {company.name} yet.
            </Card>
          ) : (
            feedback.map((f) => (
              <Card key={f.id} className="p-4 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-foreground">{new Date(f.createdAt).toLocaleDateString("en-IN")}</span>
                  <Badge variant="outline" className="text-[10px] font-bold text-amber-700 dark:text-amber-400">
                    Overall {f.overallScore}/5
                  </Badge>
                </div>
                <p className="text-muted-foreground">
                  Tech: {f.technicalScore}/5 • Communication: {f.communicationScore}/5 • Aptitude: {f.aptitudeScore}/5
                </p>
                {f.comments && <p>{f.comments}</p>}
                {f.trainingSuggestions && (
                  <p className="text-amber-700 dark:text-amber-400 font-medium">
                    CDC Suggestion: {f.trainingSuggestions}
                  </p>
                )}
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>

      {/* Credentials Modal */}
      <Dialog open={!!credentials} onOpenChange={() => setCredentials(null)}>
        <DialogContent className="sm:max-w-md max-h-[90dvh] overflow-y-auto p-0 gap-0">
          <DialogHeader className="p-6 pb-4 bg-muted/20 border-b border-border/60">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-sm bg-success/10 text-success border border-success/20">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-lg font-bold font-display">Recruiter Login Ready</DialogTitle>
                <DialogDescription className="text-xs">Share these portal credentials with the HR contact.</DialogDescription>
              </div>
            </div>
          </DialogHeader>
          {credentials && (
            <div className="p-6 space-y-3">
              <div className="flex items-center justify-between gap-2 p-2.5 bg-muted/30 border rounded-sm">
                <span className="font-mono text-xs">{credentials.email}</span>
                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => { navigator.clipboard.writeText(credentials.email); toast({ title: "Copied" }) }}>
                  <Copy className="h-3 w-3" />
                </Button>
              </div>
              <div className="flex items-center justify-between gap-2 p-2.5 bg-muted/30 border rounded-sm">
                <span className="font-mono text-xs">{credentials.password}</span>
                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => { navigator.clipboard.writeText(credentials.password); toast({ title: "Copied" }) }}>
                  <Copy className="h-3 w-3" />
                </Button>
              </div>
              <Button onClick={() => setCredentials(null)} className="w-full cursor-pointer">Done</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
