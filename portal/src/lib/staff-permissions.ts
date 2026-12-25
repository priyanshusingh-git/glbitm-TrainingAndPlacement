export type StaffRoleId =
  | "SUPER_ADMIN"
  | "PLACEMENT_OFFICER"
  | "CDC_STAFF"
  | "DEPT_COORDINATOR"
  | "OPERATIONS_STAFF"
  | "LAB_INCHARGE"
  | "TECHNICAL_STAFF"
  | "OFFICE_STAFF"

export type StaffPermission =
  | "manage_drives"
  | "manage_companies"
  | "manage_recruiters"
  | "manage_coordinators"
  | "manage_students"
  | "manage_training"
  | "manage_trainers"
  | "manage_tests"
  | "send_broadcasts"
  | "view_analytics"
  | "manage_staff"
  | "system_settings"

export type StaffAction = "create" | "update" | "delete"
export type StaffPermissionEntry = StaffPermission | `${StaffPermission}:${"view" | StaffAction}`

export const CRUD_ACTIONS: { id: StaffAction; label: string }[] = [
  { id: "create", label: "Add" },
  { id: "update", label: "Modify" },
  { id: "delete", label: "Delete" },
]

export const ALL_STAFF_PERMISSIONS: {
  id: StaffPermission
  label: string
  category: "Placements" | "Training & CDC" | "Students & Comms" | "Administration"
  supportsCrud?: boolean
}[] = [
  { id: "manage_drives", label: "Placement Drives & Pipelines", category: "Placements", supportsCrud: true },
  { id: "manage_companies", label: "Companies Directory", category: "Placements", supportsCrud: true },
  { id: "manage_recruiters", label: "Recruiters Management", category: "Placements", supportsCrud: true },
  { id: "manage_coordinators", label: "Student Placement Coordinators", category: "Placements", supportsCrud: true },
  { id: "manage_training", label: "Training Groups & Sessions", category: "Training & CDC", supportsCrud: true },
  { id: "manage_trainers", label: "Manage Trainers", category: "Training & CDC", supportsCrud: true },
  { id: "manage_tests", label: "Tests & Bootcamps", category: "Training & CDC", supportsCrud: true },
  { id: "manage_students", label: "Student Directory & Profiles", category: "Students & Comms", supportsCrud: true },
  { id: "send_broadcasts", label: "Broadcasts & Announcements", category: "Students & Comms", supportsCrud: false },
  { id: "view_analytics", label: "Analytics & Activity Logs", category: "Administration", supportsCrud: false },
  { id: "manage_staff", label: "Placement Staff & Access Control", category: "Administration", supportsCrud: true },
  { id: "system_settings", label: "System Settings & Backups", category: "Administration", supportsCrud: true },
]

export const STAFF_ROLES: {
  id: StaffRoleId
  label: string
  shortLabel: string
  description: string
  defaultPermissions: StaffPermissionEntry[]
}[] = [
  {
    id: "SUPER_ADMIN",
    label: "Main T&P Head (Super Admin)",
    shortLabel: "T&P Head",
    description: "Unrestricted access to all placement, CDC training, staff, and system settings.",
    defaultPermissions: ALL_STAFF_PERMISSIONS.map((p) => p.id),
  },
  {
    id: "PLACEMENT_OFFICER",
    label: "Placement Officer (TPO)",
    shortLabel: "Placement Officer",
    description: "Manages companies, placement drives, recruiters, coordinators, and student pipelines.",
    defaultPermissions: [
      "manage_drives",
      "manage_companies",
      "manage_recruiters",
      "manage_coordinators",
      "manage_students",
      "send_broadcasts",
      "view_analytics",
    ],
  },
  {
    id: "CDC_STAFF",
    label: "CDC / Training Staff",
    shortLabel: "CDC Staff",
    description: "Manages training cohorts, trainers, sessions, bootcamps, tests, and student attendance.",
    defaultPermissions: [
      "manage_training",
      "manage_trainers",
      "manage_tests",
      "manage_students",
      "send_broadcasts",
    ],
  },
  {
    id: "DEPT_COORDINATOR",
    label: "Department Faculty Coordinator",
    shortLabel: "Dept Coordinator",
    description: "Department-scoped faculty lead monitoring branch students, drives, and placement analytics.",
    defaultPermissions: [
      "manage_drives",
      "manage_students",
      "send_broadcasts",
      "view_analytics",
    ],
  },
  {
    id: "OPERATIONS_STAFF",
    label: "T&P Operations Executive",
    shortLabel: "Operations",
    description: "Handles drive-day logistics, panel/lab rosters, student verification, and notifications.",
    defaultPermissions: [
      "manage_drives",
      "manage_coordinators",
      "manage_students",
      "send_broadcasts",
    ],
  },
  {
    id: "LAB_INCHARGE",
    label: "Lab Incharge / Venue Staff",
    shortLabel: "Lab Incharge",
    description: "Manages computer labs, test venues, interview rooms, and session/drive-day room readiness (no delete by default).",
    defaultPermissions: [
      "manage_drives",
      "manage_drives:view",
      "manage_drives:update",
      "manage_training",
      "manage_training:view",
      "manage_training:update",
      "manage_tests",
      "manage_tests:view",
    ],
  },
  {
    id: "TECHNICAL_STAFF",
    label: "Technical / IT Support Staff",
    shortLabel: "IT / Tech Staff",
    description: "Supports assessment labs, systems, student records verification, and venue operations.",
    defaultPermissions: [
      "manage_tests",
      "manage_tests:view",
      "manage_tests:update",
      "manage_drives",
      "manage_drives:view",
      "manage_students",
      "manage_students:view",
    ],
  },
  {
    id: "OFFICE_STAFF",
    label: "Office / Documentation Staff",
    shortLabel: "Office Staff",
    description: "Handles student records, notices, and clerical documentation without delete privileges.",
    defaultPermissions: [
      "manage_students",
      "manage_students:view",
      "manage_students:create",
      "manage_students:update",
      "send_broadcasts",
    ],
  },
]

export function getStaffRoleMeta(roleId?: string | null) {
  return STAFF_ROLES.find((r) => r.id === roleId) || STAFF_ROLES[0]
}

export function hasStaffPermission(
  user: { role?: string; staffRole?: string | null; staffPermissions?: string[] } | null | undefined,
  permission?: StaffPermission
): boolean {
  if (!permission) return true
  if (!user || user.role !== "ADMIN") return false
  if (!user.staffRole || user.staffRole === "SUPER_ADMIN") return true
  return Array.isArray(user.staffPermissions) && user.staffPermissions.includes(permission)
}

/**
 * Checks granular Add / Modify / Delete permission for a module.
 * - SUPER_ADMIN (or legacy admins with null staffRole) always pass.
 * - Caller must hold the base module permission (`permission`).
 * - Backwards-compatible: if the account has the base module token with NO explicit
 *   `${permission}:*` action tokens yet (legacy pre-CRUD profile), allows the action.
 *   Once configured via the Permission Matrix (which always stores `${permission}:view`),
 *   enforces exact create/update/delete flags.
 */
export function hasStaffActionPermission(
  user: { role?: string; staffRole?: string | null; staffPermissions?: string[] } | null | undefined,
  permission: StaffPermission,
  action: StaffAction
): boolean {
  if (!user || user.role !== "ADMIN") return false
  if (!user.staffRole || user.staffRole === "SUPER_ADMIN") return true
  if (!Array.isArray(user.staffPermissions) || !user.staffPermissions.includes(permission)) {
    return false
  }
  const hasExplicitConfig = user.staffPermissions.some((p) => p.startsWith(`${permission}:`))
  if (!hasExplicitConfig) return true
  return user.staffPermissions.includes(`${permission}:${action}`)
}

export function getModuleActions(permissions: string[], moduleId: StaffPermission) {
  const view = permissions.includes(moduleId)
  if (!view) {
    return { view: false, create: false, update: false, delete: false }
  }
  const hasExplicitConfig = permissions.some((p) => p.startsWith(`${moduleId}:`))
  if (!hasExplicitConfig) {
    return { view: true, create: true, update: true, delete: true }
  }
  return {
    view: true,
    create: permissions.includes(`${moduleId}:create`),
    update: permissions.includes(`${moduleId}:update`),
    delete: permissions.includes(`${moduleId}:delete`),
  }
}

export function setModuleAccess(
  permissions: string[],
  moduleId: StaffPermission,
  enabled: boolean
): string[] {
  const withoutModule = permissions.filter((p) => p !== moduleId && !p.startsWith(`${moduleId}:`))
  if (!enabled) return withoutModule
  const meta = ALL_STAFF_PERMISSIONS.find((p) => p.id === moduleId)
  if (!meta?.supportsCrud) {
    return [...withoutModule, moduleId]
  }
  return [
    ...withoutModule,
    moduleId,
    `${moduleId}:view`,
    `${moduleId}:create`,
    `${moduleId}:update`,
    `${moduleId}:delete`,
  ]
}

export function setModuleAction(
  permissions: string[],
  moduleId: StaffPermission,
  action: StaffAction,
  enabled: boolean
): string[] {
  const current = getModuleActions(permissions, moduleId)
  const next = { ...current, view: true, [action]: enabled }
  const withoutModule = permissions.filter((p) => p !== moduleId && !p.startsWith(`${moduleId}:`))
  const tokens: string[] = [moduleId, `${moduleId}:view`]
  if (next.create) tokens.push(`${moduleId}:create`)
  if (next.update) tokens.push(`${moduleId}:update`)
  if (next.delete) tokens.push(`${moduleId}:delete`)
  return [...withoutModule, ...tokens]
}

export function applyCrudPreset(
  permissions: string[],
  preset: "full" | "no_delete" | "view_only" | "clear"
): string[] {
  if (preset === "clear") return []
  const enabledModules = Array.from(
    new Set(
      preset === "full" && permissions.filter((p) => !p.includes(":")).length === 0
        ? ALL_STAFF_PERMISSIONS.map((m) => m.id)
        : (permissions.filter((p) => !p.includes(":")) as StaffPermission[])
    )
  )
  const result: string[] = []
  for (const modId of enabledModules) {
    const meta = ALL_STAFF_PERMISSIONS.find((m) => m.id === modId)
    if (!meta) continue
    result.push(modId)
    if (!meta.supportsCrud) continue
    result.push(`${modId}:view`)
    if (preset === "full") {
      result.push(`${modId}:create`, `${modId}:update`, `${modId}:delete`)
    } else if (preset === "no_delete") {
      result.push(`${modId}:create`, `${modId}:update`)
    }
  }
  return result
}

export function countEnabledModules(permissions?: string[] | null): number {
  if (!Array.isArray(permissions)) return 0
  return new Set(permissions.filter((p) => !p.includes(":"))).size
}

export function countDeleteBlockedModules(permissions?: string[] | null): number {
  if (!Array.isArray(permissions)) return 0
  let count = 0
  const baseModules = Array.from(new Set(permissions.filter((p) => !p.includes(":")))) as StaffPermission[]
  for (const modId of baseModules) {
    const meta = ALL_STAFF_PERMISSIONS.find((m) => m.id === modId)
    if (!meta?.supportsCrud) continue
    const actions = getModuleActions(permissions, modId)
    if (actions.view && !actions.delete) count++
  }
  return count
}

const ADMIN_PATH_PERMISSIONS: { prefix: string; permission: StaffPermission }[] = [
  { prefix: "/admin/analytics", permission: "view_analytics" },
  { prefix: "/admin/activity", permission: "view_analytics" },
  { prefix: "/admin/students", permission: "manage_students" },
  { prefix: "/admin/trainers", permission: "manage_trainers" },
  { prefix: "/admin/staff", permission: "manage_staff" },
  { prefix: "/admin/venues", permission: "manage_drives" },
  { prefix: "/admin/training", permission: "manage_training" },
  { prefix: "/admin/sessions", permission: "manage_training" },
  { prefix: "/admin/bootcamps", permission: "manage_tests" },
  { prefix: "/admin/tests", permission: "manage_tests" },
  { prefix: "/admin/companies", permission: "manage_companies" },
  { prefix: "/admin/recruiters", permission: "manage_recruiters" },
  { prefix: "/admin/placements", permission: "manage_drives" },
  { prefix: "/admin/coordinators", permission: "manage_coordinators" },
  { prefix: "/admin/settings", permission: "system_settings" },
]

export function getRequiredPermissionForAdminPath(pathname?: string | null): StaffPermission | null {
  if (!pathname) return null
  const cleanPath = pathname.split("?")[0]
  const match = ADMIN_PATH_PERMISSIONS.find(
    (entry) => cleanPath === entry.prefix || cleanPath.startsWith(`${entry.prefix}/`)
  )
  return match?.permission ?? null
}
