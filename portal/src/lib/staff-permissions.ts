export type StaffRoleId =
  | "SUPER_ADMIN"
  | "PLACEMENT_OFFICER"
  | "CDC_STAFF"
  | "DEPT_COORDINATOR"
  | "OPERATIONS_STAFF"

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

export const ALL_STAFF_PERMISSIONS: {
  id: StaffPermission
  label: string
  category: "Placements" | "Training & CDC" | "Students & Comms" | "Administration"
}[] = [
  { id: "manage_drives", label: "Placement Drives & Pipelines", category: "Placements" },
  { id: "manage_companies", label: "Companies Directory", category: "Placements" },
  { id: "manage_recruiters", label: "Recruiters Management", category: "Placements" },
  { id: "manage_coordinators", label: "Student Placement Coordinators", category: "Placements" },
  { id: "manage_training", label: "Training Groups & Sessions", category: "Training & CDC" },
  { id: "manage_trainers", label: "Manage Trainers", category: "Training & CDC" },
  { id: "manage_tests", label: "Tests & Bootcamps", category: "Training & CDC" },
  { id: "manage_students", label: "Student Directory & Profiles", category: "Students & Comms" },
  { id: "send_broadcasts", label: "Broadcasts & Announcements", category: "Students & Comms" },
  { id: "view_analytics", label: "Analytics & Activity Logs", category: "Administration" },
  { id: "manage_staff", label: "Placement Staff & Access Control", category: "Administration" },
  { id: "system_settings", label: "System Settings & Backups", category: "Administration" },
]

export const STAFF_ROLES: {
  id: StaffRoleId
  label: string
  shortLabel: string
  description: string
  defaultPermissions: StaffPermission[]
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
