"use client"

import React, { useCallback, useEffect, useMemo, useState } from "react"
import { api } from "@/lib/api"
import { useRealtime } from "@/contexts/ably-context"
import { useAuth } from "@/contexts/auth-context"
import { useToast } from "@/hooks/use-toast"
import { PageHeader } from "@/components/layout/page-header"
import { DataTableToolbar } from "@/components/layout/dashboard/data-table-toolbar"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ALL_STAFF_POSTS, CUSTOM_STAFF_POST_VALUE, STAFF_POST_GROUPS } from "@/data/staff-posts"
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
  ALL_STAFF_PERMISSIONS,
  STAFF_ROLES,
  StaffRoleId,
  countDeleteBlockedModules,
  countEnabledModules,
  getStaffRoleMeta,
  hasStaffActionPermission,
} from "@/lib/staff-permissions"
import { PermissionMatrix } from "@/modules/auth/components/permission-matrix"
import {
  UserCog,
  UserPlus,
  Search,
  ShieldCheck,
  Briefcase,
  BookOpen,
  Building2,
  MoreHorizontal,
  Pencil,
  Trash2,
  Ban,
  CheckCircle2,
  Loader2,
  Copy,
  AlertTriangle,
  RotateCcw,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { ALL_BRANCH_CODES } from "@/data/programs"

const BRANCH_OPTIONS = ALL_BRANCH_CODES
const ASSIGNABLE_STAFF_ROLES = STAFF_ROLES.filter((r) => r.id !== "SUPER_ADMIN")

function StaffPostSelect({
  value,
  onChange,
}: {
  value: string
  onChange: (next: string) => void
}) {
  const isKnownPreset = value !== "" && ALL_STAFF_POSTS.includes(value)
  const [customMode, setCustomMode] = useState(value !== "" && !isKnownPreset)
  const selectValue = customMode ? CUSTOM_STAFF_POST_VALUE : isKnownPreset ? value : ""

  return (
    <div className="space-y-2">
      <Select
        value={selectValue}
        onValueChange={(val) => {
          if (val === CUSTOM_STAFF_POST_VALUE) {
            setCustomMode(true)
            if (isKnownPreset) onChange("")
          } else {
            setCustomMode(false)
            onChange(val)
          }
        }}
      >
        <SelectTrigger className="h-9 bg-card text-xs">
          <SelectValue placeholder="Select post / designation (e.g. Lab Incharge)" />
        </SelectTrigger>
        <SelectContent className="max-h-72">
          {STAFF_POST_GROUPS.map((group) => (
            <SelectGroup key={group.category}>
              <SelectLabel className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                {group.category}
              </SelectLabel>
              {group.posts.map((post) => (
                <SelectItem key={post} value={post} className="text-xs">
                  {post}
                </SelectItem>
              ))}
            </SelectGroup>
          ))}
          <SelectGroup>
            <SelectLabel className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Custom
            </SelectLabel>
            <SelectItem value={CUSTOM_STAFF_POST_VALUE} className="text-xs font-semibold">
              Other (Enter custom post)
            </SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>

      {customMode && (
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Type exact post / designation (e.g. Seminar Hall Incharge)"
          className="h-9 text-xs"
        />
      )}
    </div>
  )
}

export function StaffClient() {
  const { toast } = useToast()
  const { user: currentUser } = useAuth()
  const { client: ablyClient } = useRealtime()

  const [staff, setStaff] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [accessDenied, setAccessDenied] = useState(false)

  const [searchQuery, setSearchQuery] = useState("")
  const [roleFilter, setRoleFilter] = useState("all")

  // Create Dialog
  const [createOpen, setCreateOpen] = useState(false)
  const [createName, setCreateName] = useState("")
  const [createEmail, setCreateEmail] = useState("")
  const [createRole, setCreateRole] = useState<StaffRoleId>("PLACEMENT_OFFICER")
  const [createPost, setCreatePost] = useState("")
  const [createDepartment, setCreateDepartment] = useState("")
  const [createPermissions, setCreatePermissions] = useState<string[]>(
    getStaffRoleMeta("PLACEMENT_OFFICER").defaultPermissions
  )
  const [submitting, setSubmitting] = useState(false)

  // Credentials Dialog
  const [credentialsOpen, setCredentialsOpen] = useState(false)
  const [newCredentials, setNewCredentials] = useState<{ email: string; password: string } | null>(null)

  // Edit Dialog
  const [editingStaff, setEditingStaff] = useState<any | null>(null)
  const [editRole, setEditRole] = useState<StaffRoleId>("PLACEMENT_OFFICER")
  const [editPost, setEditPost] = useState("")
  const [editDepartment, setEditDepartment] = useState("")
  const [editPermissions, setEditPermissions] = useState<string[]>([])

  // Delete Dialog
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null)
  const [deleting, setDeleting] = useState(false)

  const fetchStaff = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true)
      const data = await api.get("/admin/staff", { fresh: silent })
      setStaff(
        Array.isArray(data)
          ? data.filter((m) => m.staffRole && m.staffRole !== "SUPER_ADMIN")
          : []
      )
      setAccessDenied(false)
    } catch (error: any) {
      if (error?.status === 403) {
        setAccessDenied(true)
      } else if (!silent) {
        toast({
          title: "Error loading staff",
          description: error?.message || "Failed to load placement staff.",
          variant: "destructive",
        })
      }
    } finally {
      if (!silent) setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    fetchStaff()
  }, [fetchStaff])

  useEffect(() => {
    if (!ablyClient) return
    const channel = ablyClient.channels.get("admin_updates")
    const onLiveUpdate = () => {
      void fetchStaff(true)
    }
    channel.subscribe(onLiveUpdate)
    return () => {
      channel.unsubscribe(onLiveUpdate)
    }
  }, [ablyClient, fetchStaff])

  const handleSelectCreateRole = (roleId: StaffRoleId) => {
    setCreateRole(roleId)
    setCreatePermissions(getStaffRoleMeta(roleId).defaultPermissions)
  }

  const handleSelectEditRole = (roleId: StaffRoleId) => {
    setEditRole(roleId)
    setEditPermissions(getStaffRoleMeta(roleId).defaultPermissions)
  }

  const canCreateStaff = hasStaffActionPermission(currentUser, "manage_staff", "create")
  const canUpdateStaff = hasStaffActionPermission(currentUser, "manage_staff", "update")
  const canDeleteStaff = hasStaffActionPermission(currentUser, "manage_staff", "delete")

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!createName.trim() || !createEmail.trim()) return
    setSubmitting(true)
    try {
      const res = await api.post("/admin/staff", {
        name: createName.trim(),
        email: createEmail.trim(),
        staffRole: createRole,
        staffPost: createPost.trim() || null,
        staffDepartment: createDepartment.trim() || null,
        staffPermissions: createPermissions,
      })
      toast({ title: "Staff Account Created", description: `${createName} has been added to Placement Staff.` })
      setCreateOpen(false)
      setCreateName("")
      setCreateEmail("")
      setCreatePost("")
      setCreateDepartment("")
      if (res.credentials) {
        setNewCredentials(res.credentials)
        setCredentialsOpen(true)
      }
      await fetchStaff(true)
    } catch (error: any) {
      toast({
        title: "Creation Failed",
        description: error?.message || "Could not create staff account.",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const openEditDialog = (member: any) => {
    const roleId = (member.staffRole || "SUPER_ADMIN") as StaffRoleId
    setEditingStaff(member)
    setEditRole(roleId)
    setEditPost(member.staffPost || "")
    setEditDepartment(member.staffDepartment || "")
    const perms = Array.isArray(member.staffPermissions) && member.staffPermissions.length > 0
      ? member.staffPermissions
      : getStaffRoleMeta(roleId).defaultPermissions
    setEditPermissions(perms)
  }

  const handleUpdateStaff = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingStaff) return
    setSubmitting(true)
    try {
      await api.patch(`/admin/staff/${editingStaff.id}`, {
        staffRole: editRole,
        staffPost: editPost.trim() || null,
        staffDepartment: editDepartment.trim() || null,
        staffPermissions: editPermissions,
      })
      toast({ title: "Permissions Updated", description: `${editingStaff.name || editingStaff.email} updated.` })
      setEditingStaff(null)
      await fetchStaff(true)
    } catch (error: any) {
      toast({
        title: "Update Failed",
        description: error?.message || "Could not update staff permissions.",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleToggleSuspend = async (member: any) => {
    try {
      await api.patch(`/admin/staff/${member.id}`, { isSuspended: !member.isSuspended })
      toast({
        title: member.isSuspended ? "Staff Reinstated" : "Staff Suspended",
        description: `${member.name || member.email} access updated.`,
      })
      await fetchStaff(true)
    } catch (error: any) {
      toast({ title: "Error", description: error?.message || "Could not update status", variant: "destructive" })
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await api.delete(`/admin/staff/${deleteTarget.id}`)
      toast({ title: "Staff Removed", description: `${deleteTarget.name || deleteTarget.email} deleted.` })
      setDeleteTarget(null)
      await fetchStaff(true)
    } catch (error: any) {
      toast({ title: "Delete Failed", description: error?.message || "Could not delete staff", variant: "destructive" })
    } finally {
      setDeleting(false)
    }
  }

  const filteredStaff = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return staff.filter((m) => {
      const mRole = m.staffRole || "SUPER_ADMIN"
      const matchesRole = roleFilter === "all" || mRole === roleFilter
      const matchesSearch =
        !q ||
        (m.name || "").toLowerCase().includes(q) ||
        (m.email || "").toLowerCase().includes(q) ||
        (m.staffPost || "").toLowerCase().includes(q) ||
        (m.staffDepartment || "").toLowerCase().includes(q)
      return matchesRole && matchesSearch
    })
  }, [staff, searchQuery, roleFilter])

  const counts = useMemo(() => {
    return {
      total: staff.length,
      officers: staff.filter((s) => s.staffRole === "PLACEMENT_OFFICER").length,
      cdc: staff.filter((s) => s.staffRole === "CDC_STAFF").length,
      dept: staff.filter((s) => s.staffRole === "DEPT_COORDINATOR").length,
    }
  }, [staff])

  if (accessDenied) {
    return (
      <div className="space-y-6 pb-10">
        <PageHeader
          title="Placement Staff & Access Control"
          description="Role-based access management for T&P and CDC staff."
          className="mb-6"
        />
        <Card className="p-8 text-center">
          <p className="text-sm font-semibold text-foreground">Restricted Area</p>
          <p className="text-xs text-muted-foreground mt-1">
            Only the Main T&amp;P Head or staff with <code className="font-mono">manage_staff</code> permission can manage staff accounts.
          </p>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-4 pb-8">
      <PageHeader
        title="Staff"
        className="mb-4"
        action={
          canCreateStaff ? (
            <Button size="sm" onClick={() => setCreateOpen(true)} className="h-8 gap-1.5 px-3 text-xs font-semibold cursor-pointer">
              <UserPlus className="h-3.5 w-3.5" /> Add Staff
            </Button>
          ) : undefined
        }
      />

      {/* Compact 4-Card KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Total Staff</p>
            <p className="text-xl font-bold font-display tabular-nums mt-0.5">{counts.total}</p>
          </div>
          <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-brown-800/10 text-brown-800">
            <UserCog className="h-4 w-4" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Placement Officers</p>
            <p className="text-xl font-bold font-display tabular-nums mt-0.5">{counts.officers}</p>
          </div>
          <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-amber-500/10 text-amber-600">
            <Briefcase className="h-4 w-4" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">CDC / Training</p>
            <p className="text-xl font-bold font-display tabular-nums mt-0.5">{counts.cdc}</p>
          </div>
          <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-brown-800/10 text-brown-800">
            <BookOpen className="h-4 w-4" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Dept Coordinators</p>
            <p className="text-xl font-bold font-display tabular-nums mt-0.5">{counts.dept}</p>
          </div>
          <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-amber-500/10 text-amber-600">
            <Building2 className="h-4 w-4" />
          </div>
        </div>
      </div>

      <DataTableToolbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search name, email, dept..."
        inlineFacets={[
          {
            id: "role",
            title: "Role",
            options: [
              { label: "All Roles", value: "all" },
              ...ASSIGNABLE_STAFF_ROLES.map((r) => ({
                label: r.shortLabel,
                value: r.id,
              })),
            ],
            value: roleFilter,
            onChange: setRoleFilter,
          },
        ]}
        onClear={() => {
          setSearchQuery("")
          setRoleFilter("all")
        }}
      />

      {/* Staff Directory Table */}
      <Card className="overflow-hidden py-0 gap-0">
        <CardContent className="p-0">
          {loading ? (
            <div className="p-6">
              <LoadingTable rows={5} cols={5} />
            </div>
          ) : (
            <Table>
              <TableHeader className="bg-muted/30">
                <TableRow>
                  <TableHead>Staff Member</TableHead>
                  <TableHead>Staff Role</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Access Scope</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredStaff.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="py-10 text-center text-xs text-muted-foreground">
                      No staff members match your filters.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredStaff.map((member) => {
                    const roleMeta = getStaffRoleMeta(member.staffRole)
                    const isSuper = !member.staffRole || member.staffRole === "SUPER_ADMIN"
                    const permCount = isSuper
                      ? ALL_STAFF_PERMISSIONS.length
                      : countEnabledModules(member.staffPermissions)
                    const noDeleteCount = isSuper ? 0 : countDeleteBlockedModules(member.staffPermissions)

                    return (
                      <TableRow key={member.id}>
                        <TableCell>
                          <div className="font-semibold text-xs text-foreground flex flex-wrap items-center gap-1.5">
                            {member.name || "T&P Staff"}
                            {member.id === currentUser?.id && (
                              <Badge variant="outline" className="text-[9px] px-1.5 py-0">You</Badge>
                            )}
                          </div>
                          {member.staffPost && (
                            <div className="text-[11px] font-medium text-brown-800 dark:text-amber-400">
                              {member.staffPost}
                            </div>
                          )}
                          <div className="text-[11px] text-muted-foreground font-mono">{member.email}</div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-[10px] font-bold uppercase tracking-wider border-brown-800/30 bg-brown-800/5 text-brown-800 dark:text-amber-400">
                            <ShieldCheck className="mr-1 h-3 w-3" />
                            {roleMeta.shortLabel}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs">
                          {member.staffDepartment ? (
                            <Badge variant="secondary" className="text-[10px] font-semibold">{member.staffDepartment}</Badge>
                          ) : (
                            <span className="text-muted-foreground">All Branches</span>
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {isSuper ? (
                            "Full System Access"
                          ) : (
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span>{permCount} of {ALL_STAFF_PERMISSIONS.length} modules</span>
                              {noDeleteCount > 0 && (
                                <Badge variant="outline" className="text-[9px] px-1.5 py-0 border-amber-500/40 text-amber-700 dark:text-amber-400">
                                  {noDeleteCount} no-delete
                                </Badge>
                              )}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="text-center">
                          {member.isSuspended ? (
                            <Badge className="bg-destructive/10 text-destructive border-destructive/20 text-[10px] uppercase font-bold">
                              Suspended
                            </Badge>
                          ) : (
                            <Badge className="bg-success/10 text-success border-success/20 text-[10px] uppercase font-bold">
                              Active
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {canUpdateStaff && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => openEditDialog(member)}
                                className="h-8 px-2.5 text-xs font-semibold cursor-pointer"
                              >
                                <ShieldCheck className="mr-1.5 h-3.5 w-3.5" /> Change Access
                              </Button>
                            )}
                            {(canUpdateStaff || canDeleteStaff) && (
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" className="h-8 w-8 p-0">
                                    <MoreHorizontal className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-[190px]">
                                  <DropdownMenuLabel>Access Control</DropdownMenuLabel>
                                  {canUpdateStaff && (
                                    <DropdownMenuItem onClick={() => openEditDialog(member)}>
                                      <Pencil className="mr-2 h-4 w-4" /> Edit Role &amp; Access
                                    </DropdownMenuItem>
                                  )}
                                  {member.id !== currentUser?.id && (
                                    <>
                                      {canUpdateStaff && (
                                        <DropdownMenuItem onClick={() => handleToggleSuspend(member)}>
                                          <Ban className="mr-2 h-4 w-4" />
                                          {member.isSuspended ? "Reinstate Access" : "Suspend Access"}
                                        </DropdownMenuItem>
                                      )}
                                      {canDeleteStaff && (
                                        <>
                                          <DropdownMenuSeparator />
                                          <DropdownMenuItem
                                            className="text-destructive focus:text-destructive focus:bg-destructive/10"
                                            onClick={() => setDeleteTarget(member)}
                                          >
                                            <Trash2 className="mr-2 h-4 w-4" /> Delete Staff
                                          </DropdownMenuItem>
                                        </>
                                      )}
                                    </>
                                  )}
                                </DropdownMenuContent>
                              </DropdownMenu>
                            )}
                          </div>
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

      {/* Add Placement Staff Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] flex flex-col p-0 gap-0 overflow-hidden">
          <DialogHeader className="p-6 pb-4 bg-muted/20 border-b border-border/60 shrink-0">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-sm bg-brown-800/10 text-brown-800 border border-brown-800/20 shrink-0">
                <UserPlus className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-xl font-bold font-display">Add Placement Staff</DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  Assign a staff role preset and customize exact module permissions.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <form onSubmit={handleCreateStaff} className="flex-1 flex flex-col min-h-0">
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold uppercase tracking-wider">Full Name *</Label>
                  <Input
                    value={createName}
                    onChange={(e) => setCreateName(e.target.value)}
                    placeholder="e.g. Dr. Rajesh Sharma"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold uppercase tracking-wider">Official Email *</Label>
                  <Input
                    type="email"
                    value={createEmail}
                    onChange={(e) => setCreateEmail(e.target.value)}
                    placeholder="e.g. rajesh.tpo@glbitm.org"
                    required
                  />
                </div>
              </div>

              {/* Post / Designation & Department / Lab */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold uppercase tracking-wider">Post / Designation</Label>
                  <StaffPostSelect value={createPost} onChange={setCreatePost} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold uppercase tracking-wider">
                    Department / Lab / Unit
                  </Label>
                  {createRole === "DEPT_COORDINATOR" ? (
                    <Select value={createDepartment} onValueChange={setCreateDepartment}>
                      <SelectTrigger className="h-9 bg-card text-xs">
                        <SelectValue placeholder="Select branch" />
                      </SelectTrigger>
                      <SelectContent>
                        {BRANCH_OPTIONS.map((b) => (
                          <SelectItem key={b} value={b} className="text-xs">{b}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <Input
                      value={createDepartment}
                      onChange={(e) => setCreateDepartment(e.target.value)}
                      placeholder="e.g. Lab Block B, CS Lab 3, T&P Cell"
                      className="h-9 text-xs"
                    />
                  )}
                </div>
              </div>

              {/* Staff Role Presets */}
              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase tracking-wider">Staff Role &amp; Access Level</Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ASSIGNABLE_STAFF_ROLES.map((role) => {
                    const selected = createRole === role.id
                    return (
                      <button
                        key={role.id}
                        type="button"
                        onClick={() => handleSelectCreateRole(role.id)}
                        className={cn(
                          "rounded-md border p-3 text-left transition-all cursor-pointer",
                          selected
                            ? "border-brown-800 bg-brown-800/5 ring-1 ring-brown-800/30"
                            : "border-border/70 bg-card hover:border-brown-800/40"
                        )}
                      >
                        <div className="font-bold text-xs text-foreground">{role.label}</div>
                        <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">{role.description}</p>
                      </button>
                    )
                  })}
                </div>
              </div>

              {createRole === "DEPT_COORDINATOR" && (
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold uppercase tracking-wider">Assigned Department / Branch</Label>
                  <Select value={createDepartment} onValueChange={setCreateDepartment}>
                    <SelectTrigger className="h-9 bg-card">
                      <SelectValue placeholder="Select branch (e.g. CSE, MCA, MBA)" />
                    </SelectTrigger>
                    <SelectContent>
                      {BRANCH_OPTIONS.map((b) => (
                        <SelectItem key={b} value={b}>{b}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* Granular CRUD Permission Matrix */}
              <PermissionMatrix permissions={createPermissions} onChange={setCreatePermissions} />
            </div>

            <DialogFooter className="p-4 border-t border-border/60 bg-muted/10 shrink-0">
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={submitting} className="cursor-pointer">
                {submitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Creating...</> : "Create Staff Account"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Staff Role & Permissions Dialog */}
      <Dialog open={!!editingStaff} onOpenChange={(open) => { if (!open && !submitting) setEditingStaff(null) }}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] flex flex-col p-0 gap-0 overflow-hidden">
          <DialogHeader className="p-6 pb-4 bg-muted/20 border-b border-border/60 shrink-0">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-sm bg-brown-800/10 text-brown-800 border border-brown-800/20 shrink-0">
                <Pencil className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-xl font-bold font-display">
                  Edit Access — {editingStaff?.name || editingStaff?.email}
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  Update role preset and module permissions for this staff member.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <form onSubmit={handleUpdateStaff} className="flex-1 flex flex-col min-h-0">
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {/* Post / Designation & Department / Lab */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold uppercase tracking-wider">Post / Designation</Label>
                  <StaffPostSelect key={`post-${editingStaff?.id || "none"}`} value={editPost} onChange={setEditPost} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold uppercase tracking-wider">Department / Lab / Unit</Label>
                  {editRole === "DEPT_COORDINATOR" ? (
                    <Select value={editDepartment} onValueChange={setEditDepartment}>
                      <SelectTrigger className="h-9 bg-card text-xs">
                        <SelectValue placeholder="Select branch" />
                      </SelectTrigger>
                      <SelectContent>
                        {BRANCH_OPTIONS.map((b) => (
                          <SelectItem key={b} value={b} className="text-xs">{b}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <Input
                      value={editDepartment}
                      onChange={(e) => setEditDepartment(e.target.value)}
                      placeholder="e.g. Lab Block B, CS Lab 3, T&P Cell"
                      className="h-9 text-xs"
                    />
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase tracking-wider">Staff Role</Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ASSIGNABLE_STAFF_ROLES.map((role) => {
                    const selected = editRole === role.id
                    return (
                      <button
                        key={role.id}
                        type="button"
                        onClick={() => handleSelectEditRole(role.id)}
                        className={cn(
                          "rounded-md border p-3 text-left transition-all cursor-pointer",
                          selected
                            ? "border-brown-800 bg-brown-800/5 ring-1 ring-brown-800/30"
                            : "border-border/70 bg-card hover:border-brown-800/40"
                        )}
                      >
                        <div className="font-bold text-xs text-foreground">{role.label}</div>
                        <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">{role.description}</p>
                      </button>
                    )
                  })}
                </div>
              </div>

              {editRole === "DEPT_COORDINATOR" && (
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold uppercase tracking-wider">Assigned Department / Branch</Label>
                  <Select value={editDepartment} onValueChange={setEditDepartment}>
                    <SelectTrigger className="h-9 bg-card">
                      <SelectValue placeholder="Select branch" />
                    </SelectTrigger>
                    <SelectContent>
                      {BRANCH_OPTIONS.map((b) => (
                        <SelectItem key={b} value={b}>{b}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <PermissionMatrix permissions={editPermissions} onChange={setEditPermissions} />
            </div>

            <DialogFooter className="p-4 border-t border-border/60 bg-muted/10 shrink-0">
              <Button type="button" variant="outline" onClick={() => setEditingStaff(null)}>Cancel</Button>
              <Button type="submit" disabled={submitting} className="cursor-pointer">
                {submitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...</> : "Save Access Changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Credentials Modal */}
      <Dialog open={credentialsOpen} onOpenChange={setCredentialsOpen}>
        <DialogContent className="sm:max-w-md max-h-[90dvh] overflow-y-auto p-0 gap-0">
          <DialogHeader className="p-6 pb-4 bg-muted/20 border-b border-border/60">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-sm bg-success/10 text-success border border-success/20 shrink-0">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-lg font-bold font-display">Staff Account Ready</DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  Share these login credentials with the staff member.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          {newCredentials && (
            <div className="p-6 space-y-3">
              <div className="flex items-center justify-between gap-2 p-2.5 bg-muted/30 border rounded-sm">
                <span className="font-mono text-xs">{newCredentials.email}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={() => {
                    navigator.clipboard.writeText(newCredentials.email)
                    toast({ title: "Copied", description: "Email copied." })
                  }}
                >
                  <Copy className="h-3 w-3" />
                </Button>
              </div>
              <div className="flex items-center justify-between gap-2 p-2.5 bg-muted/30 border rounded-sm">
                <span className="font-mono text-xs">{newCredentials.password}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={() => {
                    navigator.clipboard.writeText(newCredentials.password)
                    toast({ title: "Copied", description: "Password copied." })
                  }}
                >
                  <Copy className="h-3 w-3" />
                </Button>
              </div>
              <Button onClick={() => setCredentialsOpen(false)} className="w-full cursor-pointer">Done</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Staff Confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => { if (!open && !deleting) setDeleteTarget(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Delete Staff Account?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove {deleteTarget?.name || deleteTarget?.email} and revoke their portal access.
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
                "Delete Staff"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
