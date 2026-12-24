"use client"

import React, { useCallback, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { startNavigationProgress } from "@/components/layout/navigation-progress"
import { api } from "@/lib/api"
import { useRealtime } from "@/contexts/ably-context"
import { useToast } from "@/hooks/use-toast"
import { PageHeader } from "@/components/layout/page-header"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { LoadingTable } from "@/components/ui/loading-states"
import {
  Building2,
  Plus,
  Search,
  RotateCcw,
  Users,
  Layers,
  Briefcase,
  ArrowRight,
  Loader2,
  Copy,
  CheckCircle2,
  Globe,
} from "lucide-react"

const TIER_OPTIONS = ["Core", "Dream", "Super Dream", "Mass Recruiter"]

export default function CompaniesClient() {
  const { toast } = useToast()
  const { client: ablyClient } = useRealtime()
  const router = useRouter()
  const pathname = usePathname()
  const [openingHub, setOpeningHub] = useState<{ from: string; companyId: string } | null>(null)
  const activeOpeningHubId = openingHub && openingHub.from === pathname ? openingHub.companyId : null

  const [companies, setCompanies] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")

  // Add Company Dialog
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    name: "",
    industry: "",
    location: "",
    website: "",
    tier: "Dream",
    contactPerson: "",
    email: "",
    phone: "",
    notes: "",
    createPortalLogin: true,
  })

  // Credentials Popup
  const [credentials, setCredentials] = useState<{ email: string; password: string } | null>(null)

  const fetchCompanies = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true)
      const data = await api.get("/companies", { fresh: silent })
      setCompanies(Array.isArray(data) ? data : [])
    } catch (error: any) {
      if (!silent) {
        toast({
          title: "Error loading companies",
          description: error?.message || "Failed to fetch corporate partners.",
          variant: "destructive",
        })
      }
    } finally {
      if (!silent) setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    fetchCompanies()
  }, [fetchCompanies])

  useEffect(() => {
    if (!ablyClient) return
    const channel = ablyClient.channels.get("admin_updates")
    const onLive = () => {
      void fetchCompanies(true)
    }
    channel.subscribe(onLive)
    return () => {
      channel.unsubscribe(onLive)
    }
  }, [ablyClient, fetchCompanies])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.name.trim()) return
    setSubmitting(true)
    try {
      const res = await api.post("/companies", formData)
      toast({
        title: "Partner Added",
        description: res.credentials
          ? `${formData.name} added with Recruiter Portal login.`
          : `${formData.name} added to Corporate Partners.`,
      })
      setIsDialogOpen(false)
      setFormData({
        name: "",
        industry: "",
        location: "",
        website: "",
        tier: "Dream",
        contactPerson: "",
        email: "",
        phone: "",
        notes: "",
        createPortalLogin: true,
      })
      if (res.credentials) setCredentials(res.credentials)
      await fetchCompanies(true)
    } catch (error: any) {
      toast({
        title: "Creation Failed",
        description: error?.message || "Could not create company.",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return companies.filter((c) => {
      const matchesStatus = statusFilter === "all" || (c.status || "Active").toLowerCase() === statusFilter
      const matchesSearch =
        !q ||
        (c.name || "").toLowerCase().includes(q) ||
        (c.industry || "").toLowerCase().includes(q) ||
        (c.location || "").toLowerCase().includes(q) ||
        (c.email || "").toLowerCase().includes(q)
      return matchesStatus && matchesSearch
    })
  }, [companies, searchQuery, statusFilter])

  const stats = useMemo(() => {
    return {
      total: companies.length,
      contacts: companies.reduce((sum, c) => sum + (c._count?.contacts || (c.email ? 1 : 0)), 0),
      panels: companies.reduce((sum, c) => sum + (c._count?.panels || 0), 0),
      drives: companies.reduce((sum, c) => sum + (c._count?.placementDrives || 0), 0),
    }
  }, [companies])

  return (
    <div className="space-y-4 pb-8">
      <PageHeader
        title="Companies & Recruiters"
        description="Unified hub for corporate partners, HR contacts, recruiter portal logins, interview panels, and drives."
        className="mb-4"
        action={
          <Button size="sm" onClick={() => setIsDialogOpen(true)} className="h-9 cursor-pointer">
            <Plus className="mr-1.5 h-3.5 w-3.5" /> Add Company / Recruiter
          </Button>
        }
      />

      {/* Compact 4-Card KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Partner Companies</p>
            <p className="text-xl font-bold font-display tabular-nums mt-0.5">{stats.total}</p>
          </div>
          <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-brown-800/10 text-brown-800">
            <Building2 className="h-4 w-4" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">HR &amp; Recruiters</p>
            <p className="text-xl font-bold font-display tabular-nums mt-0.5">{stats.contacts}</p>
          </div>
          <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-amber-500/10 text-amber-700 dark:text-amber-400">
            <Users className="h-4 w-4" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Interview Panels</p>
            <p className="text-xl font-bold font-display tabular-nums mt-0.5">{stats.panels}</p>
          </div>
          <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-brown-800/10 text-brown-800">
            <Layers className="h-4 w-4" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Total Drives</p>
            <p className="text-xl font-bold font-display tabular-nums mt-0.5">{stats.drives}</p>
          </div>
          <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-success/10 text-success">
            <Briefcase className="h-4 w-4" />
          </div>
        </div>
      </div>

      {/* Unified Directory Table */}
      <Card className="overflow-hidden py-0 gap-0">
        <CardHeader className="border-b border-border/60 bg-muted/10 py-3 px-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base font-bold">Corporate Partners Directory</CardTitle>
              <CardDescription className="text-xs">
                Click any company to manage its HR contacts, recruiter logins, interview panels, and drives.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search company, HR, city..."
                  className="pl-9 h-9 w-[220px] text-xs bg-card"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="h-9 w-[130px] text-xs bg-card">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
              {(searchQuery || statusFilter !== "all") && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSearchQuery("")
                    setStatusFilter("all")
                  }}
                  className="h-9 px-2.5 text-xs"
                >
                  <RotateCcw className="mr-1 h-3.5 w-3.5" /> Reset
                </Button>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0 overflow-x-auto">
          {loading ? (
            <div className="p-6">
              <LoadingTable rows={6} cols={6} />
            </div>
          ) : (
            <Table>
              <TableHeader className="bg-muted/30">
                <TableRow>
                  <TableHead>Company</TableHead>
                  <TableHead>Industry &amp; Location</TableHead>
                  <TableHead>Primary HR Contact</TableHead>
                  <TableHead className="text-center">HR / Panels</TableHead>
                  <TableHead className="text-center">Drives</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="py-12 text-center text-xs text-muted-foreground">
                      No companies found. Click <strong>Add Company / Recruiter</strong> to onboard a partner.
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map((c) => {
                    const hrName = c.primaryContact?.name || c.contactPerson
                    const hrEmail = c.primaryContact?.email || c.email
                    return (
                      <TableRow key={c.id} className="hover:bg-muted/30">
                        <TableCell>
                          <div className="flex items-center gap-2 flex-wrap">
                            <Link
                              href={`/admin/companies/${c.id}`}
                              className="font-bold text-xs text-foreground hover:text-brown-800 dark:hover:text-amber-400"
                            >
                              {c.name}
                            </Link>
                            {c.tier && (
                              <Badge variant="outline" className="text-[9px] font-bold uppercase tracking-wider border-brown-800/30 bg-brown-800/5 text-brown-800 dark:text-amber-400">
                                {c.tier}
                              </Badge>
                            )}
                          </div>
                          {c.website && (
                            <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground mt-0.5">
                              <Globe className="h-2.5 w-2.5" /> {c.website}
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          <div className="text-foreground font-medium">{c.industry || "IT / Tech"}</div>
                          <div className="text-[11px]">{c.location || "India"}</div>
                        </TableCell>
                        <TableCell className="text-xs">
                          <div className="font-semibold text-foreground">{hrName || "—"}</div>
                          <div className="text-[11px] font-mono text-muted-foreground">{hrEmail || "No email"}</div>
                        </TableCell>
                        <TableCell className="text-center text-xs font-mono">
                          <span>{c._count?.contacts || 0} HR</span>
                          <span className="text-muted-foreground mx-1">/</span>
                          <span>{c._count?.panels || 0} P</span>
                        </TableCell>
                        <TableCell className="text-center font-mono text-xs font-bold">
                          {c._count?.placementDrives || 0}
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge
                            variant="outline"
                            className={
                              (c.status || "Active").toLowerCase() === "active"
                                ? "bg-success/10 text-success border-success/20 text-[10px] uppercase font-bold"
                                : "bg-muted text-muted-foreground text-[10px] uppercase font-bold"
                            }
                          >
                            {c.status || "Active"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button size="sm" variant="outline" asChild className="h-8 text-xs gap-1 font-semibold">
                            <Link
                              href={`/admin/companies/${c.id}`}
                              onMouseEnter={() => router.prefetch(`/admin/companies/${c.id}`)}
                              onFocus={() => router.prefetch(`/admin/companies/${c.id}`)}
                              onClick={() => {
                                setOpeningHub({ from: pathname, companyId: c.id })
                                startNavigationProgress()
                              }}
                            >
                              {activeOpeningHubId === c.id ? (
                                <>
                                  <Loader2 className="h-3 w-3 animate-spin" /> Opening...
                                </>
                              ) : (
                                <>
                                  Manage Hub <ArrowRight className="h-3 w-3" />
                                </>
                              )}
                            </Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Add Company & Optional Recruiter Login Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={(open) => { if (!open && !submitting) setIsDialogOpen(false) }}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] flex flex-col p-0 gap-0 overflow-hidden">
          <DialogHeader className="p-6 pb-4 bg-muted/20 border-b border-border/60 shrink-0">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-sm bg-brown-800/10 text-brown-800 border border-brown-800/20 shrink-0">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-xl font-bold font-display">Add Corporate Partner</DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  Create the company profile, primary HR contact, and optional recruiter portal login in one step.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0">
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold uppercase tracking-wider">Company Name *</Label>
                  <Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="e.g. Capgemini" required />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold uppercase tracking-wider">Partner Tier</Label>
                  <Select value={formData.tier} onValueChange={(val) => setFormData({ ...formData, tier: val })}>
                    <SelectTrigger className="h-10 bg-card"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {TIER_OPTIONS.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold uppercase tracking-wider">Industry</Label>
                  <Input value={formData.industry} onChange={(e) => setFormData({ ...formData, industry: e.target.value })} placeholder="e.g. IT Services / FinTech" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold uppercase tracking-wider">Location / HQ</Label>
                  <Input value={formData.location} onChange={(e) => setFormData({ ...formData, location: e.target.value })} placeholder="e.g. Noida / Bengaluru" />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label className="text-xs font-bold uppercase tracking-wider">Website</Label>
                  <Input value={formData.website} onChange={(e) => setFormData({ ...formData, website: e.target.value })} placeholder="https://www.company.com" />
                </div>
              </div>

              <div className="rounded-md border border-border/70 bg-muted/15 p-4 space-y-3">
                <Label className="text-xs font-bold uppercase tracking-wider text-foreground">Primary HR &amp; Recruiter Login</Label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <Input value={formData.contactPerson} onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })} placeholder="HR Contact Name" className="h-9 text-xs bg-card" />
                  <Input type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} placeholder="hr@company.com" className="h-9 text-xs bg-card" />
                  <Input value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} placeholder="Phone / WhatsApp" className="h-9 text-xs bg-card" />
                </div>
                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <Checkbox
                    checked={formData.createPortalLogin}
                    onCheckedChange={(c) => setFormData({ ...formData, createPortalLogin: c === true })}
                  />
                  <span>Also create a Recruiter Portal login account &amp; email credentials</span>
                </label>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase tracking-wider">Internal Notes (Optional)</Label>
                <Textarea value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} placeholder="Hiring preferences, bond policy, historical context..." rows={2} />
              </div>
            </div>

            <DialogFooter className="p-4 border-t border-border/60 bg-muted/10 shrink-0">
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={submitting} className="cursor-pointer">
                {submitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Creating...</> : "Create Corporate Partner"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Credentials Modal */}
      <Dialog open={!!credentials} onOpenChange={() => setCredentials(null)}>
        <DialogContent className="sm:max-w-md p-0 gap-0 overflow-hidden">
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
