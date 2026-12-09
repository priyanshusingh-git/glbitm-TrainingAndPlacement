import type { LucideIcon } from "lucide-react"
import {
 LayoutDashboard,
 User,
 Users,
 BookOpen,
 FileText,
 Briefcase,
 FolderKanban,
 Award,
 BarChart3,
 Building2,
 Settings,
 Calendar,
 Activity,
 Code,
 Trophy,
 UserCheck,
} from"lucide-react"

export type NavItem =
  | { type: "header"; label: string; hideInSidebar?: boolean }
  | {
      type?: undefined
      label: string
      href: string
      icon: LucideIcon
      bottomNav?: boolean
      bottomNavLabel?: string
      hideInSidebar?: boolean
    }

export const studentNavItems: NavItem[] = [
  { type: "header", label: "MAIN" },
  { label: "Overview", href: "/student", icon: LayoutDashboard, bottomNav: true, bottomNavLabel: "Home" },

  { type: "header", label: "TRAINING" },
  { label: "Training", href: "/student/training", icon: BookOpen, bottomNav: true, bottomNavLabel: "Training" },
  { label: "Bootcamps", href: "/student/bootcamps", icon: Award },
  { label: "Tests & Results", href: "/student/tests", icon: FileText, bottomNav: true, bottomNavLabel: "Tests" },

  { type: "header", label: "PLACEMENT" },
  { label: "Placements", href: "/student/placements", icon: Briefcase, bottomNav: true, bottomNavLabel: "Drives" },

  { type: "header", label: "PROFILE", hideInSidebar: true },
  { label: "My Profile", href: "/student/profile", icon: User, hideInSidebar: true },

  { type: "header", label: "TECHNICAL PROFILE" },
  { label: "My Projects", href: "/student/portfolio/projects", icon: FolderKanban },
  { label: "Certifications", href: "/student/portfolio/certifications", icon: Award },
  { label: "Coding Profiles", href: "/student/portfolio/coding-profiles", icon: Code },
  { label: "Hackathons", href: "/student/portfolio/hackathons", icon: Trophy },
]

export const adminNavItems: NavItem[] = [
 { type:"header", label:"Overview" },
 { label:"Dashboard", href:"/admin", icon: LayoutDashboard, bottomNav: true, bottomNavLabel: "Overview" },
 { label:"Analytics", href:"/admin/analytics", icon: BarChart3 },

 { type:"header", label:"Management" },
 { label:"Manage Students", href:"/admin/students", icon: Users, bottomNav: true, bottomNavLabel: "Students" },
 { label:"Manage Trainers", href:"/admin/trainers", icon: User },

 { type:"header", label:"Learning & Logistics" },
 { label:"Training Groups", href:"/admin/training", icon: BookOpen },
 { label:"Manage Sessions", href:"/admin/sessions", icon: Calendar },
 { label:"Bootcamps", href:"/admin/bootcamps", icon: Award },
 { label:"Tests", href:"/admin/tests", icon: FileText },

  { type: "header", label: "Corporate Relations" },
  { label: "Companies", href: "/admin/companies", icon: Building2, bottomNav: true, bottomNavLabel: "Companies" },
  { label: "Placements", href: "/admin/placements", icon: Briefcase, bottomNav: true, bottomNavLabel: "Drives" },
  { label: "Recruiters", href: "/admin/recruiters", icon: UserCheck },

 { type:"header", label:"System Administration" },
 { label:"Activity Log", href:"/admin/activity", icon: Activity },
 { label:"Settings", href:"/admin/settings", icon: Settings },
]

export const trainerNavItems: NavItem[] = [
 { type:"header", label:"Overview" },
 { label:"Dashboard", href:"/trainer", icon: LayoutDashboard, bottomNav: true, bottomNavLabel: "Home" },

 { type:"header", label:"Instruction" },
 { label:"My Groups", href:"/trainer/groups", icon: Users, bottomNav: true, bottomNavLabel: "Groups" },
 { label:"My Schedule", href:"/trainer/schedule", icon: Calendar, bottomNav: true, bottomNavLabel: "Schedule" },

 { type:"header", label:"System" },
 { label:"Settings", href:"/trainer/settings", icon: Settings, bottomNav: true, bottomNavLabel: "Settings" },
]

export const recruiterNavItems: NavItem[] = [
 { type:"header", label:"Overview" },
 { label:"Dashboard", href:"/recruiter", icon: LayoutDashboard },
]
