"use client"

import React, { useEffect, useMemo, useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { api } from "@/lib/api"
import { useToast } from "@/hooks/use-toast"
import {
  UserCheck,
  Search,
  Plus,
  Trash2,
  Loader2,
  X,
  ShieldCheck,
  Briefcase,
  Copy,
  CheckCircle2,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { PROGRAM_GROUPS } from "@/data/programs"

interface CoordinatorsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  drives: any[]
}

const ROLE_PRESETS = [
  "Lead Coordinator",
  "Drive Coordinator",
  "Panel & Lab Coordinator",
  "Attendance & Shortlist",
]

export function CoordinatorsDialog({ open, onOpenChange, drives }: CoordinatorsDialogProps) {
  const { toast } = useToast()
  const [coordinators, setCoordinators] = useState<any[]>([])
  const [students, setStudents] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [removingId, setRemovingId] = useState<string | null>(null)

  const [studentSearch, setStudentSearch] = useState("")
  const [selectedStudentId, setSelectedStudentId] = useState<string>("")
  const [selectedRole, setSelectedRole] = useState<string>("Drive Coordinator")
  const [selectedDriveIds, setSelectedDriveIds] = useState<string[]>([])
  const [assignMode, setAssignMode] = useState<"existing" | "create_new">("existing")
  const [newName, setNewName] = useState("")
  const [newEmail, setNewEmail] = useState("")
  const [newRollNo, setNewRollNo] = useState("")
  const [newBranch, setNewBranch] = useState("CSE")
  const [newYear, setNewYear] = useState(String(new Date().getFullYear() + 1))
  const [credentials, setCredentials] = useState<{ email: string; password: string } | null>(null)

  const loadData = async (silent = false) => {
    try {
      if (!silent) setLoading(true)
      const [coordsData, studentsData] = await Promise.all([
        api.get("/placements/coordinators", { fresh: true }),
        api.get("/students"),
      ])
      setCoordinators(Array.isArray(coordsData) ? coordsData : [])
      setStudents(Array.isArray(studentsData) ? studentsData : [])
    } catch (error: any) {
      toast({
        title: "Error loading coordinators",
        description: error?.message || "Could not load placement coordinators.",
        variant: "destructive",
      })
    } finally {
      if (!silent) setLoading(false)
    }
  }

  useEffect(() => {
    if (open) {
      void loadData()
    }
  }, [open])

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase()
    const list = students.filter((s) => {
      if (!q) return true
      return (
        (s.name || "").toLowerCase().includes(q) ||
        (s.rollNo || "").toLowerCase().includes(q) ||
        (s.admissionId || "").toLowerCase().includes(q) ||
        (s.branch || "").toLowerCase().includes(q)
      )
    })
    return list.slice(0, 12)
  }, [students, studentSearch])

  const activeDrives = useMemo(
    () => drives.filter((d) => !["completed", "cancelled"].includes((d.status || "").toLowerCase())),
    [drives]
  )

  const handleAssignCoordinator = async (e: React.FormEvent) => {
    e.preventDefault()
    if (assignMode === "existing" && !selectedStudentId) {
      toast({
        title: "Select a student",
        description: "Please choose a student from the list to designate as coordinator.",
        variant: "destructive",
      })
      return
    }
    if (assignMode === "create_new" && (!newName.trim() || !newEmail.trim())) {
      toast({
        title: "Missing details",
        description: "Enter the student's full name and email address.",
        variant: "destructive",
      })
      return
    }
    setSubmitting(true)
    try {
      const payload =
        assignMode === "create_new"
          ? {
              mode: "create_new",
              coordinatorRole: selectedRole,
              driveIds: selectedDriveIds,
              newStudent: {
                name: newName.trim(),
                email: newEmail.trim(),
                rollNo: newRollNo.trim() || undefined,
                branch: newBranch,
                year: newYear,
              },
            }
          : {
              mode: "existing",
              studentId: selectedStudentId,
              coordinatorRole: selectedRole,
              driveIds: selectedDriveIds,
            }
      const res = await api.post("/placements/coordinators", payload)
      toast({ title: "Coordinator Updated", description: res.message || "Student coordinator assigned." })
      setSelectedStudentId("")
      setStudentSearch("")
      setSelectedDriveIds([])
      setNewName("")
      setNewEmail("")
      setNewRollNo("")
      if (res.credentials) setCredentials(res.credentials)
      await loadData(true)
    } catch (error: any) {
      toast({
        title: "Assignment Failed",
        description: error?.message || "Could not assign coordinator.",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleRemoveAssignment = async (assignmentId: string) => {
    setRemovingId(assignmentId)
    try {
      await api.delete(`/placements/coordinators?assignmentId=${assignmentId}`)
      toast({ title: "Drive Removed", description: "Coordinator drive assignment removed." })
      await loadData(true)
    } catch (error: any) {
      toast({ title: "Error", description: error?.message || "Failed to remove assignment", variant: "destructive" })
    } finally {
      setRemovingId(null)
    }
  }

  const handleRevokeCoordinator = async (studentId: string) => {
    setRemovingId(studentId)
    try {
      await api.delete(`/placements/coordinators?studentId=${studentId}`)
      toast({ title: "Access Revoked", description: "Student coordinator privileges removed." })
      await loadData(true)
    } catch (error: any) {
      toast({ title: "Error", description: error?.message || "Failed to revoke coordinator", variant: "destructive" })
    } finally {
      setRemovingId(null)
    }
  }

  return (
    <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] flex flex-col p-0 gap-0 overflow-hidden">
        <DialogHeader className="p-6 pb-4 bg-muted/20 border-b border-border/60 shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-brown-800/10 text-brown-800 border border-brown-800/20 shrink-0">
              <UserCheck className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-xl font-bold font-display">
                Student Placement Coordinators
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Designate student coordinators and assign them to manage drive pipelines, panel rosters, and announcements.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Designate / Assign Form */}
          <form onSubmit={handleAssignCoordinator} className="rounded-md border border-border/70 bg-muted/15 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                Designate Student Coordinator / Assign Drives
              </Label>
              <div className="inline-flex rounded-md border border-border/70 bg-card p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setAssignMode("existing")}
                  className={cn(
                    "px-2.5 py-1 rounded-sm font-semibold cursor-pointer transition-colors",
                    assignMode === "existing" ? "bg-brown-800 text-white" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  Existing Student
                </button>
                <button
                  type="button"
                  onClick={() => setAssignMode("create_new")}
                  className={cn(
                    "px-2.5 py-1 rounded-sm font-semibold cursor-pointer transition-colors",
                    assignMode === "create_new" ? "bg-brown-800 text-white" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  + New Student
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {assignMode === "existing" ? (
                <div className="space-y-2">
                  <Label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    Search Student (Name, Roll No, Branch)
                  </Label>
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      value={studentSearch}
                      onChange={(e) => setStudentSearch(e.target.value)}
                      placeholder="Type name or roll no..."
                      className="pl-9 h-9 text-xs bg-card"
                    />
                  </div>
                  <div className="max-h-36 overflow-y-auto rounded-md border border-border/60 bg-card divide-y divide-border/40">
                    {filteredStudents.length === 0 ? (
                      <p className="p-3 text-xs text-muted-foreground text-center">
                        No matching students. Use <strong>+ New Student</strong> above to onboard directly.
                      </p>
                    ) : (
                      filteredStudents.map((s) => {
                        const isSelected = selectedStudentId === s.id
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => setSelectedStudentId(s.id)}
                            className={cn(
                              "w-full flex items-center justify-between px-3 py-2 text-left text-xs transition-colors",
                              isSelected
                                ? "bg-brown-800 text-white font-semibold"
                                : "hover:bg-muted/60 text-foreground"
                            )}
                          >
                            <div className="min-w-0">
                              <p className="truncate font-semibold">{s.name}</p>
                              <p className={cn("text-[10px] truncate", isSelected ? "text-white/80" : "text-muted-foreground")}>
                                {s.rollNo || s.admissionId} • {s.branch || "N/A"}
                              </p>
                            </div>
                            {s.isCoordinator && (
                              <Badge variant="outline" className={cn("text-[9px] shrink-0", isSelected ? "border-white/40 text-white" : "")}>
                                Coordinator
                              </Badge>
                            )}
                          </button>
                        )
                      })
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <Label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    Quick-Register Unregistered Student
                  </Label>
                  <Input
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Full Name *"
                    className="h-9 text-xs bg-card"
                  />
                  <Input
                    type="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="College Email * (login & temp password sent)"
                    className="h-9 text-xs bg-card"
                  />
                  <div className="grid grid-cols-3 gap-2">
                    <Input
                      value={newRollNo}
                      onChange={(e) => setNewRollNo(e.target.value)}
                      placeholder="Roll No"
                      className="h-9 text-xs bg-card"
                    />
                    <select
                      value={newBranch}
                      onChange={(e) => setNewBranch(e.target.value)}
                      className="h-9 rounded-md border border-input bg-card px-2 text-xs text-foreground"
                      aria-label="Program / Branch"
                    >
                      {PROGRAM_GROUPS.map((group) => (
                        <optgroup key={group.id} label={group.label}>
                          {group.branches.map((b) => (
                            <option key={b} value={b}>{b}</option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                    <Input
                      value={newYear}
                      onChange={(e) => setNewYear(e.target.value)}
                      placeholder="Batch Yr"
                      className="h-9 text-xs bg-card"
                    />
                  </div>
                  <p className="text-[10px] text-muted-foreground">
                    Generates a temporary password (forced change on first login). Their profile starts unlocked so they can complete academics &amp; resume anytime.
                  </p>
                </div>
              )}

              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    Coordinator Role
                  </Label>
                  <div className="flex flex-wrap gap-1.5">
                    {ROLE_PRESETS.map((role) => (
                      <button
                        key={role}
                        type="button"
                        onClick={() => setSelectedRole(role)}
                        className={cn(
                          "px-2.5 py-1 rounded-sm text-[11px] font-semibold border transition-colors",
                          selectedRole === role
                            ? "bg-brown-800 text-white border-brown-800"
                            : "bg-card text-muted-foreground border-border hover:border-brown-800/40"
                        )}
                      >
                        {role}
                      </button>
                    ))}
                  </div>
                  <p className="text-[10px] text-muted-foreground">
                    <strong>Lead Coordinator</strong> has access to all active drives; other roles manage their assigned drives.
                  </p>
                </div>

                {selectedRole !== "Lead Coordinator" && (
                  <div className="space-y-1.5">
                    <Label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      Assign to Drives ({selectedDriveIds.length} selected)
                    </Label>
                    <div className="max-h-24 overflow-y-auto rounded-md border border-border/60 bg-card p-2 space-y-1.5">
                      {activeDrives.length === 0 ? (
                        <p className="text-[11px] text-muted-foreground text-center py-2">No active drives</p>
                      ) : (
                        activeDrives.map((d) => {
                          const checked = selectedDriveIds.includes(d.id)
                          return (
                            <label key={d.id} className="flex items-center gap-2 text-xs cursor-pointer hover:bg-muted/40 px-1.5 py-1 rounded">
                              <Checkbox
                                checked={checked}
                                onCheckedChange={(val) => {
                                  setSelectedDriveIds((prev) =>
                                    val ? [...prev, d.id] : prev.filter((id) => id !== d.id)
                                  )
                                }}
                              />
                              <span className="truncate font-medium">
                                {d.company?.name} — {d.role}
                              </span>
                            </label>
                          )
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                size="sm"
                disabled={submitting || (assignMode === "existing" ? !selectedStudentId : (!newName.trim() || !newEmail.trim()))}
                className="cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> Saving...
                  </>
                ) : (
                  <>
                    <Plus className="mr-1.5 h-3.5 w-3.5" /> {assignMode === "create_new" ? "Register & Assign" : "Assign Coordinator"}
                  </>
                )}
              </Button>
            </div>
          </form>

          {/* Active Coordinators List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                Active Placement Coordinators ({coordinators.length})
              </h4>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-8 text-xs text-muted-foreground">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading coordinators...
              </div>
            ) : coordinators.length === 0 ? (
              <div className="rounded-md border border-dashed border-border/70 p-6 text-center text-xs text-muted-foreground">
                No student placement coordinators designated yet.
              </div>
            ) : (
              <div className="space-y-2.5">
                {coordinators.map((c) => (
                  <div key={c.id} className="rounded-md border border-border/70 bg-card p-3.5 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-sm text-foreground">{c.name}</span>
                          <Badge variant="outline" className="text-[10px] font-bold uppercase tracking-wider border-brown-800/30 bg-brown-800/5 text-brown-800 dark:text-amber-400">
                            <ShieldCheck className="mr-1 h-3 w-3" />
                            {c.coordinatorRole || "Drive Coordinator"}
                          </Badge>
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          {c.rollNo || c.admissionId} • {c.branch || "N/A"} • {c.user?.email}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={removingId === c.id}
                        onClick={() => handleRevokeCoordinator(c.id)}
                        className="h-8 px-2.5 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive cursor-pointer shrink-0"
                      >
                        {removingId === c.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <>
                            <Trash2 className="mr-1 h-3.5 w-3.5" /> Revoke
                          </>
                        )}
                      </Button>
                    </div>

                    {c.coordinatorRole === "Lead Coordinator" ? (
                      <p className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                        <Briefcase className="h-3.5 w-3.5 text-amber-600" />
                        Campus-wide access to all active placement drives.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {(!c.coordinatorAssignments || c.coordinatorAssignments.length === 0) ? (
                          <span className="text-[11px] italic text-muted-foreground">No specific drives assigned yet.</span>
                        ) : (
                          c.coordinatorAssignments.map((a: any) => (
                            <Badge key={a.id} variant="secondary" className="flex items-center gap-1.5 text-[11px] py-1 pl-2.5 pr-1.5">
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
                          ))
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="p-4 border-t border-border/60 bg-muted/10 shrink-0">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} className="cursor-pointer">
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    {credentials && (
      <Dialog open={!!credentials} onOpenChange={() => setCredentials(null)}>
        <DialogContent className="sm:max-w-md max-h-[90dvh] overflow-y-auto p-0 gap-0">
          <DialogHeader className="p-6 pb-4 bg-muted/20 border-b border-border/60">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-sm bg-success/10 text-success border border-success/20">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-lg font-bold font-display">Coordinator Account Ready</DialogTitle>
                <DialogDescription className="text-xs">
                  Welcome email sent. Student will set a new password on first login.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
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
        </DialogContent>
      </Dialog>
    )}
    </>
  )
}
