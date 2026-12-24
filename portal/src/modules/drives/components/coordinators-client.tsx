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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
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
import { LoadingTable } from "@/components/ui/loading-states"
import { CoordinatorsDialog } from "@/modules/drives/components/coordinators-dialog"
import {
  UserCheck,
  UserPlus,
  Briefcase,
  ShieldCheck,
  Users,
  Search,
  Trash2,
  Loader2,
  X,
  AlertTriangle,
  RotateCcw,
} from "lucide-react"

export function CoordinatorsClient() {
  const { toast } = useToast()
  const { client: ablyClient } = useRealtime()

  const [coordinators, setCoordinators] = useState<any[]>([])
  const [drives, setDrives] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [removingId, setRemovingId] = useState<string | null>(null)
  const [revokeTarget, setRevokeTarget] = useState<any | null>(null)
  const [revoking, setRevoking] = useState(false)

  const fetchData = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true)
      const [coordsData, drivesData] = await Promise.all([
        api.get("/placements/coordinators", { fresh: silent }),
        api.get("/placements", { fresh: silent }),
      ])
      setCoordinators(Array.isArray(coordsData) ? coordsData : [])
      setDrives(Array.isArray(drivesData) ? drivesData : [])
    } catch (error: any) {
      if (!silent) {
        toast({
          title: "Error loading coordinators",
          description: error?.message || "Failed to load placement coordinators.",
          variant: "destructive",
        })
      }
    } finally {
      if (!silent) setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  useEffect(() => {
    if (!ablyClient) return
    const channel = ablyClient.channels.get("admin_updates")
    const onLiveUpdate = () => {
      void fetchData(true)
    }
    channel.subscribe(onLiveUpdate)
    return () => {
      channel.unsubscribe(onLiveUpdate)
    }
  }, [ablyClient, fetchData])

  const handleRemoveAssignment = async (assignmentId: string) => {
    setRemovingId(assignmentId)
    try {
      await api.delete(`/placements/coordinators?assignmentId=${assignmentId}`)
      toast({ title: "Drive Removed", description: "Coordinator drive assignment removed." })
      await fetchData(true)
    } catch (error: any) {
      toast({ title: "Error", description: error?.message || "Failed to remove assignment", variant: "destructive" })
    } finally {
      setRemovingId(null)
    }
  }

  const handleConfirmRevoke = async () => {
    if (!revokeTarget) return
    setRevoking(true)
    try {
      await api.delete(`/placements/coordinators?studentId=${revokeTarget.id}`)
      toast({ title: "Access Revoked", description: `${revokeTarget.name} is no longer a Placement Coordinator.` })
      setRevokeTarget(null)
      await fetchData(true)
    } catch (error: any) {
      toast({ title: "Error", description: error?.message || "Failed to revoke coordinator", variant: "destructive" })
    } finally {
      setRevoking(false)
    }
  }

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return coordinators
    return coordinators.filter((c) =>
      (c.name || "").toLowerCase().includes(q) ||
      (c.rollNo || "").toLowerCase().includes(q) ||
      (c.branch || "").toLowerCase().includes(q) ||
      (c.coordinatorRole || "").toLowerCase().includes(q)
    )
  }, [coordinators, searchQuery])

  const leadsCount = coordinators.filter((c) => c.coordinatorRole === "Lead Coordinator").length
  const totalAssignments = coordinators.reduce((sum, c) => sum + (c.coordinatorAssignments?.length || 0), 0)
  const activeDrivesCount = drives.filter((d) => !["completed", "cancelled"].includes((d.status || "").toLowerCase())).length

  return (
    <div className="space-y-4 pb-8">
      <PageHeader
        title="Placement Coordinators"
        description="Designate student coordinators and assign them to manage drives, panel rosters, and candidate communications."
        className="mb-4"
        action={
          <Button size="sm" onClick={() => setDialogOpen(true)} className="h-9 cursor-pointer">
            <UserPlus className="mr-1.5 h-3.5 w-3.5" /> Assign Coordinator
          </Button>
        }
      />

      {/* Compact 4-Card KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Coordinators</p>
            <p className="text-xl font-bold font-display tabular-nums mt-0.5">{coordinators.length}</p>
          </div>
          <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-brown-800/10 text-brown-800">
            <Users className="h-4 w-4" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Lead Coordinators</p>
            <p className="text-xl font-bold font-display tabular-nums mt-0.5">{leadsCount}</p>
          </div>
          <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-amber-500/10 text-amber-600">
            <ShieldCheck className="h-4 w-4" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Drive Mappings</p>
            <p className="text-xl font-bold font-display tabular-nums mt-0.5">{totalAssignments}</p>
          </div>
          <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-brown-800/10 text-brown-800">
            <Briefcase className="h-4 w-4" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Active Drives</p>
            <p className="text-xl font-bold font-display tabular-nums mt-0.5">{activeDrivesCount}</p>
          </div>
          <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-success/10 text-success">
            <UserCheck className="h-4 w-4" />
          </div>
        </div>
      </div>

      {/* Directory Card */}
      <Card className="overflow-hidden py-0 gap-0">
        <CardHeader className="border-b border-border/60 bg-muted/10 py-3 px-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base font-bold">Coordinator Directory</CardTitle>
              <CardDescription className="text-xs">
                Students listed here automatically unlock the Coordinator Desk in their portal.
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search name, roll no, branch..."
                  className="pl-9 h-9 w-[230px] text-xs bg-card"
                />
              </div>
              {searchQuery && (
                <Button variant="ghost" size="sm" onClick={() => setSearchQuery("")} className="h-9 px-2.5 text-xs">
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
                  <TableHead>Student</TableHead>
                  <TableHead>Branch</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Assigned Drives</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="py-12 text-center text-xs text-muted-foreground">
                      No placement coordinators found. Click <strong>Assign Coordinator</strong> to designate one.
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell>
                        <div className="font-semibold text-xs text-foreground">{c.name}</div>
                        <div className="text-[11px] text-muted-foreground font-mono">
                          {c.rollNo || c.admissionId} • {c.user?.email}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs">{c.branch || "N/A"}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-[10px] font-bold uppercase tracking-wider border-brown-800/30 bg-brown-800/5 text-brown-800 dark:text-amber-400">
                          {c.coordinatorRole || "Drive Coordinator"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {c.coordinatorRole === "Lead Coordinator" ? (
                          <span className="text-xs text-muted-foreground">All active drives</span>
                        ) : !c.coordinatorAssignments || c.coordinatorAssignments.length === 0 ? (
                          <span className="text-xs italic text-muted-foreground">None assigned</span>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {c.coordinatorAssignments.map((a: any) => (
                              <Badge key={a.id} variant="secondary" className="flex items-center gap-1 text-[11px] py-0.5 pl-2 pr-1">
                                <span>{a.drive?.company?.name} — {a.drive?.role}</span>
                                <button
                                  type="button"
                                  disabled={removingId === a.id}
                                  onClick={() => handleRemoveAssignment(a.id)}
                                  className="rounded-sm hover:bg-destructive/20 hover:text-destructive p-0.5 cursor-pointer"
                                  title="Remove drive assignment"
                                >
                                  {removingId === a.id ? <Loader2 className="h-2.5 w-2.5 animate-spin" /> : <X className="h-2.5 w-2.5" />}
                                </button>
                              </Badge>
                            ))}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setRevokeTarget(c)}
                          className="h-8 px-2.5 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive cursor-pointer"
                        >
                          <Trash2 className="mr-1 h-3.5 w-3.5" /> Revoke
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <CoordinatorsDialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open)
          if (!open) void fetchData(true)
        }}
        drives={drives}
      />

      <AlertDialog open={!!revokeTarget} onOpenChange={(open) => { if (!open && !revoking) setRevokeTarget(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Revoke Coordinator Access?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {revokeTarget?.name} will lose access to the Coordinator Desk and all assigned placement drive controls.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={revoking} onClick={() => setRevokeTarget(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault()
                void handleConfirmRevoke()
              }}
              disabled={revoking}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 cursor-pointer"
            >
              {revoking ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" /> Revoking...
                </span>
              ) : (
                "Revoke Access"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
