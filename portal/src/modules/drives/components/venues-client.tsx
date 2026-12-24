"use client"

import React, { useCallback, useEffect, useMemo, useState } from "react"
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { LoadingTable } from "@/components/ui/loading-states"
import {
  Building2,
  Monitor,
  DoorOpen,
  Mic,
  Presentation,
  Plus,
  Search,
  RotateCcw,
  MoreHorizontal,
  Pencil,
  Trash2,
  Loader2,
  AlertTriangle,
  Power,
  Users,
} from "lucide-react"
import { cn } from "@/lib/utils"

const VENUE_TYPES = [
  { id: "LAB", label: "Computer Lab", icon: Monitor, defaultCapacity: 40, hasComputers: true },
  { id: "INTERVIEW_ROOM", label: "Interview Room", icon: DoorOpen, defaultCapacity: 6, hasComputers: false },
  { id: "GD_ROOM", label: "GD Room", icon: Users, defaultCapacity: 15, hasComputers: false },
  { id: "AUDITORIUM", label: "Auditorium", icon: Mic, defaultCapacity: 300, hasComputers: false },
  { id: "SEMINAR_HALL", label: "Seminar Hall", icon: Presentation, defaultCapacity: 120, hasComputers: false },
] as const

const FACILITY_OPTIONS = [
  "Desktops / LAN",
  "Projector / AV",
  "Whiteboard",
  "Air Conditioned",
  "High-Speed Wi-Fi",
  "Video Conferencing",
  "Power Backup",
]

function getVenueTypeMeta(type: string) {
  return VENUE_TYPES.find((t) => t.id === type) || VENUE_TYPES[0]
}

export function VenuesClient() {
  const { toast } = useToast()
  const { client: ablyClient } = useRealtime()

  const [venues, setVenues] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [typeFilter, setTypeFilter] = useState("all")

  // Create / Edit Dialog
  const [createOpen, setCreateOpen] = useState(false)
  const [editingVenue, setEditingVenue] = useState<any | null>(null)
  const [formType, setFormType] = useState<string>("LAB")
  const [formName, setFormName] = useState("")
  const [formBuilding, setFormBuilding] = useState("")
  const [formFloor, setFormFloor] = useState("")
  const [formCapacity, setFormCapacity] = useState("40")
  const [formBatchCount, setFormBatchCount] = useState("1")
  const [formFacilities, setFormFacilities] = useState<string[]>(["Desktops / LAN", "Air Conditioned", "Power Backup"])
  const [formNotes, setFormNotes] = useState("")
  const [submitting, setSubmitting] = useState(false)

  // Delete Dialog
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null)
  const [deleting, setDeleting] = useState(false)

  const fetchVenues = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true)
      const data = await api.get("/admin/venues", { fresh: silent })
      setVenues(Array.isArray(data) ? data : [])
    } catch (error: any) {
      if (!silent) {
        toast({
          title: "Error loading venues",
          description: error?.message || "Failed to load campus infrastructure.",
          variant: "destructive",
        })
      }
    } finally {
      if (!silent) setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    fetchVenues()
  }, [fetchVenues])

  useEffect(() => {
    if (!ablyClient) return
    const channel = ablyClient.channels.get("admin_updates")
    const onLiveUpdate = () => {
      void fetchVenues(true)
    }
    channel.subscribe(onLiveUpdate)
    return () => {
      channel.unsubscribe(onLiveUpdate)
    }
  }, [ablyClient, fetchVenues])

  const openCreateDialog = (presetType = "LAB") => {
    const meta = getVenueTypeMeta(presetType)
    setEditingVenue(null)
    setFormType(presetType)
    setFormName("")
    setFormBuilding("")
    setFormFloor("")
    setFormCapacity(String(meta.defaultCapacity))
    setFormBatchCount("1")
    setFormFacilities(
      meta.hasComputers
        ? ["Desktops / LAN", "Air Conditioned", "Power Backup"]
        : ["Air Conditioned", "High-Speed Wi-Fi"]
    )
    setFormNotes("")
    setCreateOpen(true)
  }

  const openEditDialog = (v: any) => {
    setEditingVenue(v)
    setFormType(v.type || "LAB")
    setFormName(v.name || "")
    setFormBuilding(v.building || "")
    setFormFloor(v.floor || "")
    setFormCapacity(String(v.capacity || 30))
    setFormBatchCount("1")
    setFormFacilities(Array.isArray(v.facilities) ? v.facilities : [])
    setFormNotes(v.notes || "")
    setCreateOpen(true)
  }

  const handleTypeSelect = (typeId: string) => {
    setFormType(typeId)
    if (!editingVenue) {
      const meta = getVenueTypeMeta(typeId)
      setFormCapacity(String(meta.defaultCapacity))
    }
  }

  const toggleFacility = (fac: string) => {
    setFormFacilities((prev) => (prev.includes(fac) ? prev.filter((f) => f !== fac) : [...prev, fac]))
  }

  const handleSaveVenue = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formName.trim()) return
    setSubmitting(true)
    try {
      const payload = {
        name: formName.trim(),
        type: formType,
        building: formBuilding.trim(),
        floor: formFloor.trim(),
        capacity: Number(formCapacity) || 30,
        hasComputers: formType === "LAB" || formFacilities.includes("Desktops / LAN"),
        hasProjector: formFacilities.includes("Projector / AV"),
        facilities: formFacilities,
        notes: formNotes.trim(),
        batchCount: editingVenue ? 1 : Number(formBatchCount) || 1,
      }

      if (editingVenue) {
        await api.patch(`/admin/venues/${editingVenue.id}`, payload)
        toast({ title: "Venue Updated", description: `${formName} updated.` })
      } else {
        const res = await api.post("/admin/venues", payload)
        toast({ title: "Venue Added", description: res.message || `${formName} added.` })
      }
      setCreateOpen(false)
      setEditingVenue(null)
      await fetchVenues(true)
    } catch (error: any) {
      toast({
        title: "Save Failed",
        description: error?.message || "Could not save venue.",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleToggleActive = async (v: any) => {
    try {
      await api.patch(`/admin/venues/${v.id}`, { isActive: !v.isActive })
      toast({
        title: v.isActive ? "Marked Maintenance" : "Marked Available",
        description: `${v.name} status updated.`,
      })
      await fetchVenues(true)
    } catch (error: any) {
      toast({ title: "Error", description: error?.message || "Failed to update status", variant: "destructive" })
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await api.delete(`/admin/venues/${deleteTarget.id}`)
      toast({ title: "Venue Deleted", description: `${deleteTarget.name} removed.` })
      setDeleteTarget(null)
      await fetchVenues(true)
    } catch (error: any) {
      toast({ title: "Delete Failed", description: error?.message || "Could not delete venue", variant: "destructive" })
    } finally {
      setDeleting(false)
    }
  }

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return venues.filter((v) => {
      const matchesType = typeFilter === "all" || v.type === typeFilter
      const matchesSearch =
        !q ||
        (v.name || "").toLowerCase().includes(q) ||
        (v.building || "").toLowerCase().includes(q) ||
        (v.floor || "").toLowerCase().includes(q)
      return matchesType && matchesSearch
    })
  }, [venues, searchQuery, typeFilter])

  const stats = useMemo(() => {
    const labs = venues.filter((v) => v.type === "LAB")
    const labSeats = labs.reduce((sum, v) => sum + (v.capacity || 0), 0)
    const rooms = venues.filter((v) => v.type === "INTERVIEW_ROOM" || v.type === "GD_ROOM").length
    const halls = venues.filter((v) => v.type === "AUDITORIUM" || v.type === "SEMINAR_HALL").length
    return { total: venues.length, labsCount: labs.length, labSeats, rooms, halls }
  }, [venues])

  return (
    <div className="space-y-4 pb-8">
      <PageHeader
        title="Placement Venues & Labs"
        description="Manage computer labs, interview/GD rooms, auditoriums, and seminar halls used in drive scheduling and auto-allocation."
        className="mb-4"
        action={
          <Button size="sm" onClick={() => openCreateDialog("LAB")} className="h-9 cursor-pointer">
            <Plus className="mr-1.5 h-3.5 w-3.5" /> Add Venue / Lab
          </Button>
        }
      />

      {/* Compact 4-Card KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Total Venues</p>
            <p className="text-xl font-bold font-display tabular-nums mt-0.5">{stats.total}</p>
          </div>
          <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-brown-800/10 text-brown-800">
            <Building2 className="h-4 w-4" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Computer Labs</p>
            <p className="text-xl font-bold font-display tabular-nums mt-0.5">
              {stats.labsCount} <span className="text-xs font-normal text-muted-foreground">({stats.labSeats} seats)</span>
            </p>
          </div>
          <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-amber-500/10 text-amber-600">
            <Monitor className="h-4 w-4" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Interview &amp; GD Rooms</p>
            <p className="text-xl font-bold font-display tabular-nums mt-0.5">{stats.rooms}</p>
          </div>
          <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-brown-800/10 text-brown-800">
            <DoorOpen className="h-4 w-4" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Auditoriums &amp; Halls</p>
            <p className="text-xl font-bold font-display tabular-nums mt-0.5">{stats.halls}</p>
          </div>
          <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-amber-500/10 text-amber-600">
            <Mic className="h-4 w-4" />
          </div>
        </div>
      </div>

      {/* Directory Table */}
      <Card className="overflow-hidden py-0 gap-0">
        <CardHeader className="border-b border-border/60 bg-muted/10 py-3 px-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setTypeFilter("all")}
                className={cn(
                  "px-2.5 py-1 rounded-sm text-xs font-semibold border transition-colors cursor-pointer",
                  typeFilter === "all"
                    ? "bg-brown-800 text-white border-brown-800"
                    : "bg-card text-muted-foreground border-border hover:text-foreground"
                )}
              >
                All ({venues.length})
              </button>
              {VENUE_TYPES.map((t) => {
                const cnt = venues.filter((v) => v.type === t.id).length
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTypeFilter(t.id)}
                    className={cn(
                      "px-2.5 py-1 rounded-sm text-xs font-semibold border transition-colors cursor-pointer",
                      typeFilter === t.id
                        ? "bg-brown-800 text-white border-brown-800"
                        : "bg-card text-muted-foreground border-border hover:text-foreground"
                    )}
                  >
                    {t.label} ({cnt})
                  </button>
                )
              })}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search room, lab, block..."
                  className="pl-9 h-9 w-[220px] text-xs bg-card"
                />
              </div>
              {(searchQuery || typeFilter !== "all") && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSearchQuery("")
                    setTypeFilter("all")
                  }}
                  className="h-9 px-2.5 text-xs"
                >
                  <RotateCcw className="mr-1 h-3.5 w-3.5" /> Reset
                </Button>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {loading ? (
            <div className="p-6">
              <LoadingTable rows={5} cols={5} />
            </div>
          ) : (
            <Table>
              <TableHeader className="bg-muted/30">
                <TableRow>
                  <TableHead>Venue / Room Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Capacity</TableHead>
                  <TableHead>Facilities</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="py-12 text-center text-xs text-muted-foreground">
                      No venues configured yet. Click <strong>Add Venue / Lab</strong> to add labs, interview rooms, or auditoriums.
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map((v) => {
                    const meta = getVenueTypeMeta(v.type)
                    const Icon = meta.icon
                    return (
                      <TableRow key={v.id}>
                        <TableCell>
                          <div className="flex items-center gap-2 font-semibold text-xs text-foreground">
                            <Icon className="h-3.5 w-3.5 text-brown-800 shrink-0" />
                            {v.name}
                          </div>
                          {v.notes && <div className="text-[11px] text-muted-foreground mt-0.5">{v.notes}</div>}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-[10px] font-bold uppercase tracking-wider">
                            {meta.label}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {[v.building, v.floor].filter(Boolean).join(" • ") || "Main Campus"}
                        </TableCell>
                        <TableCell className="text-xs font-mono font-semibold">
                          {v.capacity} {v.hasComputers ? "PCs" : "seats"}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {(v.facilities || []).slice(0, 3).map((f: string) => (
                              <Badge key={f} variant="secondary" className="text-[10px] px-1.5 py-0">
                                {f}
                              </Badge>
                            ))}
                            {(v.facilities || []).length > 3 && (
                              <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                                +{v.facilities.length - 3}
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-center">
                          {v.isActive ? (
                            <Badge className="bg-success/10 text-success border-success/20 text-[10px] uppercase font-bold">
                              Available
                            </Badge>
                          ) : (
                            <Badge className="bg-warning/10 text-warning border-warning/20 text-[10px] uppercase font-bold">
                              Maintenance
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" className="h-8 w-8 p-0">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-[175px]">
                              <DropdownMenuLabel>Manage Venue</DropdownMenuLabel>
                              <DropdownMenuItem onClick={() => openEditDialog(v)}>
                                <Pencil className="mr-2 h-4 w-4" /> Edit Details
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleToggleActive(v)}>
                                <Power className="mr-2 h-4 w-4" />
                                {v.isActive ? "Mark Maintenance" : "Mark Available"}
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                className="text-destructive focus:text-destructive focus:bg-destructive/10"
                                onClick={() => setDeleteTarget(v)}
                              >
                                <Trash2 className="mr-2 h-4 w-4" /> Delete Venue
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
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

      {/* Add / Edit Venue Dialog */}
      <Dialog open={createOpen} onOpenChange={(open) => { if (!open && !submitting) setCreateOpen(false) }}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] flex flex-col p-0 gap-0 overflow-hidden">
          <DialogHeader className="p-6 pb-4 bg-muted/20 border-b border-border/60 shrink-0">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-sm bg-brown-800/10 text-brown-800 border border-brown-800/20 shrink-0">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-xl font-bold font-display">
                  {editingVenue ? `Edit ${editingVenue.name}` : "Add Placement Venue / Lab"}
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  Configure computer labs, interview rooms, GD rooms, or auditoriums for drives and auto-allocation.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <form onSubmit={handleSaveVenue} className="flex-1 flex flex-col min-h-0">
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {/* Category Quick Tiles */}
              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase tracking-wider">Infrastructure Type</Label>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {VENUE_TYPES.map((t) => {
                    const Icon = t.icon
                    const active = formType === t.id
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => handleTypeSelect(t.id)}
                        className={cn(
                          "flex flex-col items-center justify-center gap-1 rounded-md border p-2.5 text-center transition-all cursor-pointer",
                          active
                            ? "border-brown-800 bg-brown-800/10 text-brown-800 dark:text-amber-400 font-bold"
                            : "border-border/70 bg-card text-muted-foreground hover:border-brown-800/40"
                        )}
                      >
                        <Icon className="h-4 w-4" />
                        <span className="text-[11px] leading-tight">{t.label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label className="text-xs font-bold uppercase tracking-wider">
                    {!editingVenue && Number(formBatchCount) > 1 ? "Name Prefix *" : "Venue Name *"}
                  </Label>
                  <Input
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder={formType === "LAB" ? "e.g. CS Lab" : formType === "INTERVIEW_ROOM" ? "e.g. Interview Room" : "e.g. Main Auditorium"}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold uppercase tracking-wider">
                    {formType === "LAB" ? "Systems / Seats *" : "Seating Capacity *"}
                  </Label>
                  <Input
                    type="number"
                    min={1}
                    value={formCapacity}
                    onChange={(e) => setFormCapacity(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold uppercase tracking-wider">Building / Block</Label>
                  <Input
                    value={formBuilding}
                    onChange={(e) => setFormBuilding(e.target.value)}
                    placeholder="e.g. Academic Block A"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold uppercase tracking-wider">Floor</Label>
                  <Input
                    value={formFloor}
                    onChange={(e) => setFormFloor(e.target.value)}
                    placeholder="e.g. 2nd Floor"
                  />
                </div>
                {!editingVenue && (
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold uppercase tracking-wider">Batch Create Count</Label>
                    <Input
                      type="number"
                      min={1}
                      max={25}
                      value={formBatchCount}
                      onChange={(e) => setFormBatchCount(e.target.value)}
                    />
                    <p className="text-[10px] text-muted-foreground">e.g. 5 creates Room 1..5</p>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase tracking-wider">Available Facilities</Label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 rounded-md border border-border/70 bg-muted/10 p-3">
                  {FACILITY_OPTIONS.map((fac) => (
                    <label key={fac} className="flex items-center gap-2 text-xs cursor-pointer">
                      <Checkbox
                        checked={formFacilities.includes(fac)}
                        onCheckedChange={() => toggleFacility(fac)}
                      />
                      <span>{fac}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase tracking-wider">Notes (Optional)</Label>
                <Textarea
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="Any special setup instructions, AV details, or access notes..."
                  rows={2}
                />
              </div>
            </div>

            <DialogFooter className="p-4 border-t border-border/60 bg-muted/10 shrink-0">
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={submitting} className="cursor-pointer">
                {submitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...
                  </>
                ) : editingVenue ? (
                  "Save Changes"
                ) : Number(formBatchCount) > 1 ? (
                  `Create ${formBatchCount} Venues`
                ) : (
                  "Add Venue"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Venue Confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => { if (!open && !deleting) setDeleteTarget(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Delete Venue?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove <strong>{deleteTarget?.name}</strong> from your campus infrastructure registry.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting} onClick={() => setDeleteTarget(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault()
                void handleConfirmDelete()
              }}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 cursor-pointer"
            >
              {deleting ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" /> Deleting...
                </span>
              ) : (
                "Delete Venue"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
