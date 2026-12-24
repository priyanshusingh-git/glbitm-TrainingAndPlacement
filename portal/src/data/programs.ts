export interface ProgramBranchOption {
  value: string;
  label: string;
  course: string;
  shortDegree: "B.Tech" | "M.Tech" | "MCA" | "MBA" | "BCA" | "BBA";
  totalSemesters: number;
}

export interface ProgramGroup {
  id: "BTECH" | "MCA" | "MBA" | "MTECH" | "UG_MGMT";
  label: string;
  course: string;
  shortDegree: string;
  branches: readonly string[];
}

export const COURSE_OPTIONS = [
  "Bachelor of Technology",
  "Master of Computer Applications",
  "Master of Business Administration",
  "Master of Technology",
  "Bachelor of Computer Applications",
  "Bachelor of Business Administration",
] as const;

export const JEE_QUOTA_OPTIONS = [
  "General / UR",
  "EWS",
  "OBC-NCL (BC)",
  "SC",
  "ST",
] as const;

export const JEE_ALLOTMENT_CATEGORIES = [
  "OPEN",
  "OPEN (GL / Female)",
  "OPEN (AF)",
  "OPEN (FF)",
  "OPEN (PH / PwD)",
  "OPEN (FW)",
  "EWS",
  "EWS (GL / Female)",
  "EWS (PH / PwD)",
  "BC / OBC-NCL",
  "BC (GL / Female)",
  "BC (AF)",
  "BC (FF)",
  "BC (PH / PwD)",
  "SC",
  "SC (GL / Female)",
  "SC (AF)",
  "SC (PH / PwD)",
  "ST",
  "ST (GL / Female)",
  "ST (PH / PwD)",
] as const;

export const JEE_ALLOTMENT_QUOTAS = [
  "Home State (HS)",
  "All India (AI)",
  "Other State (OS)",
  "Tuition Fee Waiver (TFW / FW)",
  "Kashmiri Migrant (KM)",
] as const;

export const PROGRAM_GROUPS: readonly ProgramGroup[] = [
  {
    id: "BTECH",
    label: "B.Tech",
    course: "Bachelor of Technology",
    shortDegree: "B.Tech",
    branches: ["CSE", "CSAI", "CSDS", "CSAIML", "AIML", "AIDS", "AI/DS", "IT", "ECE", "EEE", "ME", "CE"],
  },
  {
    id: "MCA",
    label: "MCA",
    course: "Master of Computer Applications",
    shortDegree: "MCA",
    branches: ["MCA"],
  },
  {
    id: "MBA",
    label: "MBA",
    course: "Master of Business Administration",
    shortDegree: "MBA",
    branches: ["MBA", "MBA - Finance", "MBA - HR", "MBA - Marketing", "MBA - IT", "MBA - Operations"],
  },
  {
    id: "MTECH",
    label: "M.Tech",
    course: "Master of Technology",
    shortDegree: "M.Tech",
    branches: ["M.Tech - CSE", "M.Tech - ECE", "M.Tech - ME"],
  },
  {
    id: "UG_MGMT",
    label: "BCA / BBA",
    course: "Undergraduate (CA / Management)",
    shortDegree: "BCA/BBA",
    branches: ["BCA", "BBA"],
  },
] as const;

export const PROGRAM_BRANCH_OPTIONS: readonly ProgramBranchOption[] = [
  // B.Tech
  { value: "CSE", label: "CSE - Computer Science & Engineering", course: "Bachelor of Technology", shortDegree: "B.Tech", totalSemesters: 8 },
  { value: "CS", label: "CS - Computer Science", course: "Bachelor of Technology", shortDegree: "B.Tech", totalSemesters: 8 },
  { value: "CSAI", label: "CSAI - Computer Science & AI", course: "Bachelor of Technology", shortDegree: "B.Tech", totalSemesters: 8 },
  { value: "CSDS", label: "CSDS - Computer Science & Data Science", course: "Bachelor of Technology", shortDegree: "B.Tech", totalSemesters: 8 },
  { value: "CSAIML", label: "CSAIML - Computer Science (AI & ML)", course: "Bachelor of Technology", shortDegree: "B.Tech", totalSemesters: 8 },
  { value: "AIML", label: "AIML - Artificial Intelligence & ML", course: "Bachelor of Technology", shortDegree: "B.Tech", totalSemesters: 8 },
  { value: "AIDS", label: "AIDS - AI & Data Science", course: "Bachelor of Technology", shortDegree: "B.Tech", totalSemesters: 8 },
  { value: "AI/DS", label: "AI/DS - AI & Data Science", course: "Bachelor of Technology", shortDegree: "B.Tech", totalSemesters: 8 },
  { value: "IT", label: "IT - Information Technology", course: "Bachelor of Technology", shortDegree: "B.Tech", totalSemesters: 8 },
  { value: "ECE", label: "ECE - Electronics & Communication Engineering", course: "Bachelor of Technology", shortDegree: "B.Tech", totalSemesters: 8 },
  { value: "EEE", label: "EEE - Electrical & Electronics Engineering", course: "Bachelor of Technology", shortDegree: "B.Tech", totalSemesters: 8 },
  { value: "ME", label: "ME - Mechanical Engineering", course: "Bachelor of Technology", shortDegree: "B.Tech", totalSemesters: 8 },
  { value: "CE", label: "CE - Civil Engineering", course: "Bachelor of Technology", shortDegree: "B.Tech", totalSemesters: 8 },
  // MCA
  { value: "MCA", label: "MCA - Master of Computer Applications", course: "Master of Computer Applications", shortDegree: "MCA", totalSemesters: 4 },
  // MBA
  { value: "MBA", label: "MBA - Master of Business Administration", course: "Master of Business Administration", shortDegree: "MBA", totalSemesters: 4 },
  { value: "MBA - Finance", label: "MBA - Finance", course: "Master of Business Administration", shortDegree: "MBA", totalSemesters: 4 },
  { value: "MBA - HR", label: "MBA - Human Resources", course: "Master of Business Administration", shortDegree: "MBA", totalSemesters: 4 },
  { value: "MBA - Marketing", label: "MBA - Marketing", course: "Master of Business Administration", shortDegree: "MBA", totalSemesters: 4 },
  { value: "MBA - IT", label: "MBA - Information Technology", course: "Master of Business Administration", shortDegree: "MBA", totalSemesters: 4 },
  { value: "MBA - Operations", label: "MBA - Operations Management", course: "Master of Business Administration", shortDegree: "MBA", totalSemesters: 4 },
  // M.Tech
  { value: "M.Tech - CSE", label: "M.Tech - Computer Science & Engineering", course: "Master of Technology", shortDegree: "M.Tech", totalSemesters: 4 },
  { value: "M.Tech - ECE", label: "M.Tech - Electronics & Communication", course: "Master of Technology", shortDegree: "M.Tech", totalSemesters: 4 },
  { value: "M.Tech - ME", label: "M.Tech - Mechanical Engineering", course: "Master of Technology", shortDegree: "M.Tech", totalSemesters: 4 },
  // BCA / BBA
  { value: "BCA", label: "BCA - Bachelor of Computer Applications", course: "Bachelor of Computer Applications", shortDegree: "BCA", totalSemesters: 6 },
  { value: "BBA", label: "BBA - Bachelor of Business Administration", course: "Bachelor of Business Administration", shortDegree: "BBA", totalSemesters: 6 },
] as const;

export const LEGACY_BRANCH_OPTIONS: readonly { value: string; label: string }[] = [
  { value: "Computer Science and Engineering", label: "Computer Science and Engineering" },
  { value: "Information Technology", label: "Information Technology" },
  { value: "Electronics and Communication Engineering", label: "Electronics and Communication Engineering" },
  { value: "Mechanical Engineering", label: "Mechanical Engineering" },
  { value: "Civil Engineering", label: "Civil Engineering" },
  { value: "Electrical Engineering", label: "Electrical Engineering" },
  { value: "Management Studies", label: "Management Studies (MBA)" },
  { value: "Computer Applications", label: "Computer Applications (MCA)" },
];

/** Compact list of canonical branch codes for drive eligibility, filters, staff departments, and quick-add forms. */
export const ALL_BRANCH_CODES: readonly string[] = [
  "CSE",
  "CSAI",
  "CSDS",
  "CSAIML",
  "AIML",
  "AIDS",
  "AI/DS",
  "IT",
  "ECE",
  "EEE",
  "ME",
  "CE",
  "MCA",
  "MBA",
  "MBA - Finance",
  "MBA - HR",
  "MBA - Marketing",
  "MBA - IT",
  "MBA - Operations",
  "M.Tech - CSE",
  "M.Tech - ECE",
  "M.Tech - ME",
  "BCA",
  "BBA",
];

export function inferDegreeFromBranch(
  branch?: string | null,
  course?: string | null
): { short: string; full: string; totalSemesters: number } {
  const b = (branch || "").trim().toLowerCase();
  const c = (course || "").trim().toLowerCase();

  if (b === "mca" || b.includes("computer applications") && b.includes("master") || c.includes("mca") || c.includes("master of computer")) {
    return { short: "MCA", full: "Master of Computer Applications", totalSemesters: 4 };
  }
  if (b.startsWith("mba") || b.includes("management studies") || c.includes("mba") || c.includes("master of business")) {
    return { short: "MBA", full: "Master of Business Administration", totalSemesters: 4 };
  }
  if (b.startsWith("m.tech") || b.startsWith("mtech") || c.includes("m.tech") || c.includes("master of technology")) {
    return { short: "M.Tech", full: "Master of Technology", totalSemesters: 4 };
  }
  if (b === "bca" || c.includes("bca") || c.includes("bachelor of computer")) {
    return { short: "BCA", full: "Bachelor of Computer Applications", totalSemesters: 6 };
  }
  if (b === "bba" || c.includes("bba") || c.includes("bachelor of business")) {
    return { short: "BBA", full: "Bachelor of Business Administration", totalSemesters: 6 };
  }
  if (b === "computer applications") {
    return { short: "MCA", full: "Master of Computer Applications", totalSemesters: 4 };
  }
  return { short: "B.Tech", full: "Bachelor of Technology", totalSemesters: 8 };
}

export interface OccupationGroup {
  label: string;
  options: readonly string[];
}

export const PARENT_OCCUPATION_GROUPS: readonly OccupationGroup[] = [
  {
    label: "Home & Status",
    options: ["Homemaker / Housewife", "Retired", "Pensioner", "Deceased"],
  },
  {
    label: "Government & Public Sector",
    options: [
      "Central Government Employee",
      "State Government Employee",
      "PSU Employee",
      "Indian Armed Forces (Army / Navy / Air Force)",
      "Paramilitary / CAPF",
      "Police Officer / Law Enforcement",
      "IAS / IPS / IFS / Civil Services",
      "Judiciary / Magistrate",
      "Public Sector Bank Employee",
      "Railway Employee",
      "Postal Services",
      "Municipal / Local Body Employee",
      "Politician / Public Representative",
    ],
  },
  {
    label: "Private Sector & Corporate",
    options: [
      "Private Sector Employee",
      "Software Engineer / IT Professional",
      "Manager / Team Lead",
      "Executive / Senior Management",
      "Corporate Director / VP / CXO",
      "HR / Recruitment Professional",
      "Sales & Marketing Professional",
      "Finance / Banking / Insurance",
      "Operations / Supply Chain",
      "Consultant / Analyst",
      "Real Estate Professional",
      "Media / PR / Communications",
      "Hospitality / Tourism",
    ],
  },
  {
    label: "Business & Self-Employed",
    options: [
      "Business Owner / Entrepreneur",
      "Shopkeeper / Retail Trader",
      "Wholesale Trader / Distributor",
      "Manufacturer / Industrialist",
      "Contractor / Builder",
      "Self-Employed",
      "Freelancer",
      "Transport / Logistics Owner",
      "Hotel / Restaurant Owner",
      "Travel Agent / Tour Operator",
    ],
  },
  {
    label: "Education & Research",
    options: [
      "School Teacher",
      "Private Tutor",
      "College Professor / Lecturer",
      "Principal / School Administrator",
      "Research Scientist / Scholar",
      "Librarian",
      "Education Counselor",
    ],
  },
  {
    label: "Healthcare & Medicine",
    options: [
      "Doctor / Physician",
      "Surgeon / Specialist",
      "Dentist",
      "Pharmacist",
      "Nurse / Healthcare Worker",
      "Physiotherapist",
      "Veterinarian",
      "Lab Technician / Radiologist",
      "Ayurvedic / Homeopathic Practitioner",
      "Hospital Administrator",
    ],
  },
  {
    label: "Engineering, Technical & Trades",
    options: [
      "Civil Engineer",
      "Mechanical Engineer",
      "Electrical / Electronics Engineer",
      "Architect",
      "Technician / Electrician",
      "Mechanic / Automobile Technician",
      "Plumber / Carpenter / Mason",
      "Factory Worker / Industrial Technician",
      "Driver / Chauffeur",
    ],
  },
  {
    label: "Law, Accounting & Advisory",
    options: [
      "Advocate / Lawyer",
      "Chartered Accountant (CA)",
      "Company Secretary (CS)",
      "Cost Accountant (CMA)",
      "Tax Consultant / Auditor",
      "Insurance Agent / Advisor",
      "Stock Broker / Financial Advisor",
      "Notary / Legal Advisor",
    ],
  },
  {
    label: "Agriculture & Allied",
    options: [
      "Farmer / Agriculturist",
      "Dairy Farming / Animal Husbandry",
      "Fishery / Poultry Farming",
      "Horticulture / Floriculture",
      "Agricultural Laborer",
    ],
  },
  {
    label: "Arts, Social & Other",
    options: [
      "Artist / Designer",
      "Journalist / Writer",
      "Actor / Musician / Performer",
      "Social Worker / NGO",
      "Religious / Spiritual Worker",
      "Security Guard",
      "Tailor / Beautician / Artisan",
      "Sportsperson / Coach",
      "Other",
    ],
  },
] as const;

export const ALL_PARENT_OCCUPATIONS: readonly string[] = PARENT_OCCUPATION_GROUPS.flatMap(
  (g) => g.options
);
