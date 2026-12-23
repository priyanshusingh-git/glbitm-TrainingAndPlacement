// Admin Dashboard
export const adminSessionMeta = {
  cycleLabel: "Academic Session 2025–26",
  statusLabel: "Placement Season Active",
};

export const adminQuickActions = [
  { label: "New Student", href: "/admin/students?action=new", iconName: "UserPlus", colorClass: "text-brown-800", bgClass: "bg-brown-800/10" },
  { label: "Add Company", href: "/admin/companies?action=new", iconName: "Building2", colorClass: "text-amber-600", bgClass: "bg-amber-500/10" },
  { label: "Schedule Drive", href: "/admin/placements", iconName: "Briefcase", colorClass: "text-emerald-700", bgClass: "bg-emerald-600/10" },
  { label: "Import Data", href: "/admin/students?action=import", iconName: "FileSpreadsheet", colorClass: "text-amber-700", bgClass: "bg-amber-500/10" },
  { label: "Send Notice", href: "/admin/updates", iconName: "Send", colorClass: "text-brown-900", bgClass: "bg-brown-900/10" },
];

export const adminOverviewConfig = [
  {
    key: "totalStudents",
    title: "Total Students",
    label: "Registered Batch",
    href: "/admin/students",
    actionLabel: "Directory",
    toneClass: "tone-brown",
    hoverClass: "hover:border-brown-800/30",
    iconName: "Users",
  },
  {
    key: "placedStudents",
    title: "Placed Students",
    label: "Successful Offers",
    href: "/admin/placements",
    actionLabel: "Drives",
    toneClass: "tone-success",
    hoverClass: "hover:border-emerald-600/30",
    iconName: "UserCheck",
  },
  {
    key: "avgScore",
    title: "Assessment Mean",
    label: "CDC Readiness Score",
    href: "/admin/tests",
    actionLabel: "Tests",
    toneClass: "tone-amber",
    hoverClass: "hover:border-amber-500/30",
    iconName: "TrendingUp",
  },
  {
    key: "activeCompanies",
    title: "Active Partners",
    label: "Recruiting Companies",
    href: "/admin/companies",
    actionLabel: "Partners",
    toneClass: "tone-brown-light",
    hoverClass: "hover:border-brown-900/30",
    iconName: "Building2",
  }
];

export const adminErpModules = [
  {
    id: "students",
    title: "Student Registry",
    subtitle: "Profiles, verification & cohorts",
    href: "/admin/students",
    iconName: "Users",
    metricKey: "totalStudentsCount",
    metricLabel: "enrolled",
    toneClass: "tone-brown",
  },
  {
    id: "training",
    title: "CDC Training",
    subtitle: "Groups, trainers & attendance",
    href: "/admin/training",
    iconName: "BookOpen",
    metricKey: "trainingGroups",
    metricLabel: "groups",
    toneClass: "tone-amber",
  },
  {
    id: "assessments",
    title: "Assessments",
    subtitle: "Aptitude & technical tests",
    href: "/admin/tests",
    iconName: "FileText",
    metricKey: "upcomingTests",
    metricLabel: "upcoming",
    toneClass: "tone-brown-light",
  },
  {
    id: "placements",
    title: "Placement Drives",
    subtitle: "Drives, eligibility & offers",
    href: "/admin/placements",
    iconName: "Briefcase",
    metricKey: "upcomingDrives",
    metricLabel: "scheduled",
    toneClass: "tone-success",
  },
  {
    id: "recruiters",
    title: "Corporate & Recruiters",
    subtitle: "Partners & recruiter accounts",
    href: "/admin/recruiters",
    iconName: "UserCheck",
    metricKey: "totalRecruiters",
    metricLabel: "accounts",
    toneClass: "tone-brown",
  },
  {
    id: "governance",
    title: "Notices & Audit",
    subtitle: "Broadcasts & system logs",
    href: "/admin/activity",
    iconName: "ShieldCheck",
    metricKey: "unlockedProfiles",
    metricLabel: "open profiles",
    toneClass: "tone-amber",
  },
];

// Student Dashboard
export const getStudentGreeting = (name?: string) => {
  const hour = new Date().getHours();
  let timeOfDay = "Good evening";
  if (hour < 12) timeOfDay = "Good morning";
  else if (hour < 17) timeOfDay = "Good afternoon";
  
  return { timeOfDay, name: name?.split(' ')[0] || "Student" };
};

export const dashboardBanner = {
  status: "Placement Season Active",
  message: "Welcome to your personal placement portal. Track your progress below.",
  metrics: [
    { key: "cgpa", label: "CGPA", fallback: "—" },
    { key: "attendancePercentage", label: "Attendance", suffix: "%", fallback: "—" },
    { key: "applied", label: "Applied", fallback: "0" }
  ]
};

export const pipelineData = {
  company: "Microsoft",
  role: "SDE Role",
  status: "In Progress",
  stages: [
    { label: "Applied", status: "completed" },
    { label: "Shortlisted", status: "completed" },
    { label: "Aptitude", status: "current" },
    { label: "Technical", status: "pending" },
    { label: "HR", status: "pending" },
    { label: "Offer", status: "pending" },
  ],
  nextEvent: {
    label: "Aptitude test scheduled for",
    highlight: "Dec 15, 2024 — 10:00 AM"
  }
};

export const upcomingDrives = [
  { id: "1", name: "Microsoft", role: "SDE", package: "₹42 LPA", date: "Dec 15, 2024" },
  { id: "2", name: "Amazon", role: "SDE-1", package: "₹38 LPA", date: "Dec 18, 2024" },
  { id: "3", name: "Google", role: "Backend", package: "₹45 LPA", date: "Jan 05, 2025" },
];

export const statCards = [
  { 
    id: "trainingLevel",
    label: "Training Level", 
    badge: "Progress", 
    badgeColor: "amber",
    tag: "Trophy"
  },
  { 
    id: "eligibleDrives",
    label: "Drives Applied", 
    badge: "Active", 
    badgeColor: "amber",
    tag: "Briefcase"
  },
  { 
    id: "avgTestScore",
    label: "Avg Test Score", 
    badge: "Score", 
    badgeColor: "brown",
    tag: "CheckCircle",
    suffix: "%"
  },
  { 
    id: "problemsSolved",
    label: "Problems Solved", 
    badge: "Coding", 
    badgeColor: "brown",
    tag: "BookOpen"
  }
];
