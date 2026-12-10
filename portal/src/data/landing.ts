export type LandingIconKey =
  | "trophy"
  | "trending-up"
  | "building"
  | "graduation-cap"
  | "globe"
  | "clipboard-list"
  | "target"
  | "file-check"
  | "handshake"
  | "brain"
  | "code"
  | "message-square"
  | "users"
  | "factory"
  | "bot"
  | "cloud"
  | "shield"
  | "layers"
  | "rocket"
  | "line-chart"
  | "briefcase"
  | "cog"
  | "landmark"
  | "compass"
  | "network"
  | "book-open"
  | "award"
  | "lightbulb"
  | "file-text"
  | "mail"
  | "phone"
  | "map-pin"
  | "sparkles"
  | "user-check"
  | "presentation"

export const navLinks = [
  { name: "Placements", href: "#placements", section: "placements" },
  { name: "Process", href: "#process", section: "process" },
  { name: "Training", href: "#training", section: "training" },
  { name: "Programs", href: "#cdc", section: "cdc" },
  { name: "Recruiters", href: "#recruiters", section: "recruiters" },
  { name: "Alumni", href: "#alumni", section: "alumni" },
  { name: "Team", href: "#team", section: "team" },
]

export const heroContent = {
  title: "Where Excellence Meets Opportunity",
  emphasis: "Excellence",
  subtitle:
    "GL Bajaj Institute's Training & Placement Cell prepares 2,800+ engineers and management graduates annually for marquee roles — backed by 600+ hiring partners and a 4-year industry-linked readiness architecture.",
  primaryCta: { label: "Partner With Us", href: "#contact" },
  secondaryCta: { label: "Explore Placement Record", href: "#placements" },
  quickLinks: [
    { label: "Student & Alumni Login", href: "/login", external: false },
    { label: "Placement Brochure", href: "https://www.glbitm.org/placements", external: true },
  ],
}

export const heroBento = {
  cycleLabel: "Campus Placement Ledger",
  cycleTag: "2024–25 Verified",
  flagshipStats: [
    {
      icon: "trophy" as LandingIconKey,
      prefix: "₹",
      value: "58",
      suffix: "LPA",
      label: "All-Time Domestic Peak",
      meta: "+61% growth since 2021",
    },
    {
      icon: "globe" as LandingIconKey,
      prefix: "₹",
      value: "2.5",
      suffix: "Cr",
      label: "Highest International Offer",
      meta: "Global product placement",
    },
  ],
  secondaryStats: [
    {
      icon: "trending-up" as LandingIconKey,
      prefix: "₹",
      value: "7.35",
      suffix: "LPA",
      label: "Average CTC",
      delta: "+27% vs 2021",
    },
    {
      icon: "building" as LandingIconKey,
      value: "600",
      suffix: "+",
      label: "Recruiting Partners",
      delta: "853 UG · 378 PG placed",
    },
  ],
  trajectoryLabel: "Highest Package Progression (LPA)",
  trajectory: [
    { year: "2022", value: 32, display: "₹32L" },
    { year: "2023", value: 46.3, display: "₹46.3L" },
    { year: "2024", value: 58, display: "₹58L" },
    { year: "2025*", value: 57, display: "₹57L" },
  ],
  pathways: [
    { label: "Student Portal", href: "/login" },
    { label: "Recruiter Desk", href: "#contact" },
    { label: "CDC Bootcamps", href: "#cdc" },
  ],
}

export const heroHighlights = [
  { icon: "trophy" as LandingIconKey, prefix: "₹", value: "58", suffix: "L", label: "All-Time Highest Package" },
  { icon: "trending-up" as LandingIconKey, prefix: "₹", value: "7.35", suffix: "L", label: "Average Package 2024" },
  { icon: "building" as LandingIconKey, value: "600", suffix: "+", label: "Recruiters in 2024" },
  { icon: "graduation-cap" as LandingIconKey, value: "853", label: "UG Students Placed" },
  { icon: "globe" as LandingIconKey, prefix: "₹", value: "2.5", suffix: "Cr", label: "Highest International Offer" },
]

export const tickerItems = [
  { value: "₹58 LPA", label: "All-Time Highest Package" },
  { value: "600+", label: "Companies Recruited 2024" },
  { value: "853", label: "UG Students Placed · NIRF 2025" },
  { value: "₹7.35 LPA", label: "Average Package" },
  { value: "92%", label: "Placement Rate" },
  { value: "₹2.5 Cr", label: "Highest International Offer" },
  { value: "30%", label: "Students Receive PPOs" },
  { value: "20+", label: "Packages Above ₹13 LPA" },
  { value: "NAAC A", label: "Grade · 3.23 CGPA" },
  { value: "NBA", label: "Accredited · UGC Autonomous" },
]

export const placementStats = [
  {
    icon: "trophy" as LandingIconKey,
    prefix: "₹",
    value: "58",
    suffix: "L",
    ariaLabel: "58 lakh",
    label: "All-Time Highest Package",
    note: "61% peak growth since 2021",
  },
  {
    icon: "trending-up" as LandingIconKey,
    prefix: "₹",
    value: "7.35",
    suffix: "L",
    ariaLabel: "7.35 lakh",
    label: "Average Package 2024",
    note: "+27% uplift since 2021",
  },
  {
    icon: "building" as LandingIconKey,
    value: "600",
    suffix: "+",
    ariaLabel: "600 plus",
    label: "Recruiters in 2024",
    note: "300+ multi-year alliances",
  },
  {
    icon: "graduation-cap" as LandingIconKey,
    value: "92",
    suffix: "%",
    ariaLabel: "92 percent",
    label: "Placement Rate",
    note: "853 UG · 378 PG placed",
  },
]

export const placementTable = [
  {
    batch: "2025*",
    highest: "₹57 LPA",
    average: "₹7.35 LPA",
    median: "₹4.5–5 LPA",
    placed: "In Progress",
    recruiters: "500+",
    status: "Ongoing",
    highlight: "Super-dream offers from Meesho & global product teams",
  },
  {
    batch: "2024",
    highest: "₹58 LPA",
    average: "₹7.35 LPA",
    median: "₹4.5 LPA",
    placed: "853 UG, 378 PG",
    recruiters: "600+",
    status: "Best Year",
    highlight: "Record 600+ recruiters & 30% internship-to-PPO conversion",
  },
  {
    batch: "2023",
    highest: "₹46.3 LPA",
    average: "₹7 LPA",
    median: "₹4.2 LPA",
    placed: "800+",
    recruiters: "400+",
    status: "Strong",
    highlight: "Strong product hiring surge across CSE, IT & ECE cohorts",
  },
  {
    batch: "2022",
    highest: "₹32 LPA",
    average: "₹6.5 LPA",
    median: "₹4 LPA",
    placed: "750+",
    recruiters: "350+",
    status: "Growth",
    highlight: "Expanded core engineering & cloud consulting footprints",
  },
]

export const packageDistribution = [
  { label: "₹0–3 LPA", value: 8, shareNote: "Entry & Apprenticeship" },
  { label: "₹3–5 LPA", value: 36, shareNote: "Graduate Engineer & Analyst" },
  { label: "₹5–10 LPA", value: 39, shareNote: "Digital & Specialist Roles" },
  { label: "₹10–20 LPA", value: 12, shareNote: "Product & Consulting" },
  { label: "₹20 LPA+", value: 5, accent: true, shareNote: "Super-Dream & Global" },
]

export const placementMiniStats = [
  { value: "75", suffix: "%", label: "Roles in Technology" },
  { value: "30", suffix: "%", label: "Students with PPOs" },
  { value: "30", suffix: "%", label: "YoY Domain Growth" },
  { value: "20", suffix: "+", label: "Offers Above ₹13 LPA" },
]

export const processSteps = [
  {
    n: "01",
    phase: "Onboarding",
    icon: "user-check" as LandingIconKey,
    t: "Registration & Eligibility",
    d: "Students register with the T&P Cell. Eligibility is verified on CGPA, branch, and academic standing.",
  },
  {
    n: "02",
    phase: "Readiness",
    icon: "book-open" as LandingIconKey,
    t: "Pre-Placement Training",
    d: "Year-round aptitude tests, mock interviews, GDs, and personality development by certified industry trainers.",
  },
  {
    n: "03",
    phase: "Briefing",
    icon: "presentation" as LandingIconKey,
    t: "Pre-Placement Talk",
    d: "Recruiters brief students on role expectations, engineering culture, compensation, and growth paths.",
  },
  {
    n: "04",
    phase: "Evaluation",
    icon: "briefcase" as LandingIconKey,
    t: "Campus Drive",
    d: "Online assessments, group discussions, and multi-round technical and HR interviews at campus scale.",
  },
  {
    n: "05",
    phase: "Closure",
    icon: "file-check" as LandingIconKey,
    t: "Result & Offer Letter",
    d: "The placement office coordinates final results, offer verification, and onboarding communication.",
  },
  {
    n: "06",
    phase: "Dream Upgrade",
    icon: "sparkles" as LandingIconKey,
    t: "Dream Company Provision",
    d: "Placed CSE/IT students may still appear for approved Dream Status product companies.",
  },
]

export const policyGroups = [
  {
    id: "core-rules",
    icon: "clipboard-list" as LandingIconKey,
    title: "Core Rules",
    summary: "Guaranteed baseline opportunity with clear product & core branch mobility.",
    items: [
      "Every eligible student is entitled to at least one placement opportunity through the T&P Cell.",
      'Placed CSE/IT students may apply for product-based "Dream Status" companies.',
      "Once placed by a product or core company, no further drives are permitted.",
      "Core branch students placed in software companies may still attend core engineering drives.",
      "Multiple-offer conflicts are adjudicated transparently by the T&P Cell.",
    ],
  },
  {
    id: "dream-status",
    icon: "target" as LandingIconKey,
    title: "Dream Status Companies",
    summary: "Upward compensation pathways for top performers in service roles.",
    items: [
      'Product companies offering significantly above-average packages qualify as "Dream Status."',
      "CSE/IT students placed in service companies may appear for one Dream Status drive.",
      "Accepting a Dream Status offer concludes all further placement participation.",
      "The T&P Cell publishes the updated Dream Status company list each academic year.",
    ],
  },
  {
    id: "registration",
    icon: "file-check" as LandingIconKey,
    title: "Student Registration",
    summary: "Profile integrity and academic compliance criteria before drive participation.",
    items: [
      "All students must register on the T&P Portal before participating in any drive.",
      "Incomplete academic profiles block drive applications — keep CGPA and records current.",
      "Students must satisfy minimum CGPA and backlog thresholds set by each recruiter.",
      "Training attendance and disciplinary standing may factor into company eligibility.",
    ],
  },
  {
    id: "recruiter-guidelines",
    icon: "handshake" as LandingIconKey,
    title: "Recruiter Guidelines",
    summary: "Structured scheduling, JD transparency, and timely result disclosures.",
    items: [
      "Companies are requested to disclose results promptly to prevent slot conflicts.",
      "Pre-placement talks and campus dates are scheduled through the T&P office in advance.",
      "Complete job descriptions and eligibility criteria are shared prior to student screening.",
      "All official recruiter-student coordination is facilitated through the T&P desk.",
    ],
  },
]

export const trainingModules = [
  {
    icon: "brain" as LandingIconKey,
    tag: "Quantitative & Logic",
    title: "Aptitude & Reasoning",
    description:
      "Quantitative aptitude, logical reasoning, and verbal ability aligned with live company test formats — conducted year-round by certified trainers.",
  },
  {
    icon: "code" as LandingIconKey,
    tag: "DSA & Engineering",
    title: "Technical Skill Development",
    description:
      "Coding bootcamps, DSA workshops, and branch-specific training in AI/ML, cloud, data science, and embedded systems.",
  },
  {
    icon: "message-square" as LandingIconKey,
    tag: "Executive Presence",
    title: "Soft Skills & Personality",
    description:
      "Structured communication, group discussion dynamics, leadership, and workplace etiquette benchmarked to recruiter feedback.",
  },
  {
    icon: "users" as LandingIconKey,
    tag: "1-on-1 Debriefs",
    title: "Mock Interviews & GDs",
    description:
      "Simulated HR and technical bar-raiser interviews with industry professionals, complete with scorecards and personal debriefs.",
  },
  {
    icon: "factory" as LandingIconKey,
    tag: "NCR Corporate Immersion",
    title: "Industry Visits & Guest Lectures",
    description:
      "Regular immersion visits to NCR tech parks and engineering centres alongside live practitioner workshops on hiring trends.",
  },
  {
    icon: "graduation-cap" as LandingIconKey,
    tag: "GATE & Global Admits",
    title: "Higher Studies & GATE",
    description:
      "Dedicated mentoring for IITs, NITs, international universities, MBA pathways, and GATE with monthly study-plan reviews.",
  },
]

export const certificationTracks = [
  {
    badge: "Microsoft",
    title: "MTA Certification",
    description: "Technology Associate tracks in database, networking, and security.",
  },
  {
    badge: "Java",
    title: "Java Programming",
    description: "Core Java, OOP architecture, and Spring Framework pathways.",
  },
  {
    badge: ".NET",
    title: ".NET Development",
    description: "Full-stack .NET engineering with C# and ASP.NET Core.",
  },
  {
    badge: "Cloud",
    title: "Cloud Computing",
    description: "AWS, Azure, and GCP associate-level architecture tracks.",
  },
  {
    badge: "Robotics",
    title: "Robotics & Automation",
    description: "Mechatronic design, simulation, and embedded robotics exposure.",
  },
  {
    badge: "Big Data",
    title: "Big Data & Analytics",
    description: "Hadoop, Apache Spark, and scalable data pipeline fundamentals.",
  },
]

export const cdcFeatures = [
  {
    icon: "bot" as LandingIconKey,
    track: "Applied AI",
    title: "AI / ML & Data Science",
    description:
      "Bootcamps in machine learning, deep learning, NLP, and computer vision — one of GL Bajaj's fastest-scaling placement tracks.",
    tags: ["Python", "TensorFlow", "PyTorch", "Scikit-learn"],
  },
  {
    icon: "cloud" as LandingIconKey,
    track: "Infrastructure",
    title: "Cloud Engineering",
    description:
      "AWS, Azure, and GCP certification prep built for cloud platform, SRE, and DevOps-aligned campus roles.",
    tags: ["AWS", "Azure", "GCP", "DevOps"],
  },
  {
    icon: "shield" as LandingIconKey,
    track: "Defense & VAPT",
    title: "Cybersecurity",
    description:
      "Ethical hacking, network defense, and VAPT labs tailored to security product and enterprise resilience recruiters.",
    tags: ["CEH", "VAPT", "CompTIA"],
  },
  {
    icon: "layers" as LandingIconKey,
    track: "Product Engineering",
    title: "Full Stack Development",
    description:
      "End-to-end web and mobile engineering cohorts producing deployed portfolio systems reviewed by visiting tech leads.",
    tags: ["React", "Node.js", "Spring", "Flutter"],
  },
  {
    icon: "rocket" as LandingIconKey,
    track: "Build Sprints",
    title: "Hackathons & Innovation",
    description:
      "Annual 24-hour engineering hackathons judged by industry mentors, feeding directly into PPO fast-tracks and incubation.",
    tags: ["Problem Solving", "Prototyping", "Pitching"],
  },
  {
    icon: "line-chart" as LandingIconKey,
    track: "Decision Science",
    title: "Analytics & Consulting",
    description:
      "Business analytics, SQL modeling, and product-strategy prep tuned for consulting and high-growth analyst cohorts.",
    tags: ["SQL", "Tableau", "Power BI"],
  },
]

export const internshipCallout = {
  value: "30",
  suffix: "%",
  label: "of eligible students convert internships into PPOs",
  description:
    "The T&P Cell facilitates 6-month industry immersion internships with NCR and national technology leaders — creating a direct pre-placement offer pipeline before final-year drives open.",
  cards: [
    { title: "6-Month Industry Immersions", description: "Embedded roles across NCR & pan-India engineering teams" },
    { title: "Live Corporate Capstones", description: "Production problem statements mentored by hiring partners" },
  ],
}

export const recruiterCategories = [
  {
    icon: "rocket" as LandingIconKey,
    title: "Product & SaaS",
    count: "85+ Partners",
    companies: ["Amazon", "Microsoft", "Autodesk", "Commvault", "Palo Alto Networks", "Intuit", "Adobe", "Meesho", "ServiceNow"],
  },
  {
    icon: "briefcase" as LandingIconKey,
    title: "IT & Digital Services",
    count: "240+ Partners",
    companies: ["TCS", "Infosys", "Wipro", "Accenture", "Capgemini", "HCL Technologies", "Cognizant", "Tech Mahindra"],
  },
  {
    icon: "cog" as LandingIconKey,
    title: "Core Engineering",
    count: "160+ Partners",
    companies: ["Bosch", "Ashok Leyland", "UNO Minda", "Grindwell Norton", "L&T", "Godrej", "Adidas"],
  },
  {
    icon: "landmark" as LandingIconKey,
    title: "Finance & Consulting",
    count: "115+ Partners",
    companies: ["Morgan Stanley", "American Express", "Axis Bank", "Deloitte", "Paytm", "Walmart Global", "IDBI Bank"],
  },
]

export const recruiterShowcase = [
  { initial: "AM", name: "Amazon", sector: "Product" },
  { initial: "MS", name: "Microsoft", sector: "Product" },
  { initial: "PA", name: "Palo Alto", sector: "Cybersecurity" },
  { initial: "AD", name: "Adobe", sector: "Product" },
  { initial: "ME", name: "Meesho", sector: "E-Commerce" },
  { initial: "IN", name: "Intuit", sector: "FinTech" },
  { initial: "TC", name: "TCS", sector: "IT Services" },
  { initial: "IF", name: "Infosys", sector: "IT Services" },
  { initial: "AC", name: "Accenture", sector: "Consulting" },
  { initial: "DL", name: "Deloitte", sector: "Consulting" },
  { initial: "BS", name: "Bosch", sector: "Core Engg" },
  { initial: "WM", name: "Walmart Global", sector: "Product" },
]

export const advisoryMembers = [
  {
    initial: "RK",
    name: "Rajesh Kumar",
    role: "VP Engineering & Technology Leadership",
    company: "Microsoft India",
  },
  {
    initial: "PS",
    name: "Priya Sharma",
    role: "Head of Talent Acquisition & Campus Hiring",
    company: "Accenture",
  },
  {
    initial: "AV",
    name: "Anil Verma",
    role: "Senior Director, Product & Engineering",
    company: "Autodesk",
  },
  {
    initial: "MK",
    name: "Dr. Manju Khatri",
    role: "Director, Training & Placement",
    company: "GL Bajaj Institute",
  },
]

export const guidanceFeatures = [
  {
    icon: "compass" as LandingIconKey,
    title: "Placement Counselling",
    description:
      "One-on-one roadmap sessions aligning student strengths, domain aptitude, and target company tiers across all four academic years.",
  },
  {
    icon: "network" as LandingIconKey,
    title: "Global Alumni Network",
    description:
      "900+ graduates across national and international product firms returning regularly for mentorship, mock panels, and alumni-led hiring.",
    highlight: true,
    cta: { label: "Explore Alumni Portal", href: "https://www.glbitm.org/alumni" },
  },
  {
    icon: "book-open" as LandingIconKey,
    title: "Higher Studies Guidance",
    description:
      "Structured advising for IITs, NITs, international graduate admissions, MBA tracks, and monthly study-plan checkpoints.",
  },
  {
    icon: "award" as LandingIconKey,
    title: "Competitive Exam Prep",
    description:
      "Expert-led workshops and assessment clinics for GATE, GRE, GMAT, and CAT running throughout the academic calendar.",
  },
  {
    icon: "lightbulb" as LandingIconKey,
    title: "Entrepreneurship Support",
    description:
      "Venture mentoring, campus incubation access, and early investor introductions through GL Bajaj's startup ecosystem.",
  },
  {
    icon: "file-text" as LandingIconKey,
    title: "Resume & LinkedIn Coaching",
    description:
      "ATS-tuned resume clinics and technical portfolio reviews conducted by industry mentors prior to every hiring wave.",
  },
]

export const landingTestimonials = [
  {
    package: "₹57 LPA",
    company: "Meesho",
    tag: "Product",
    quote:
      "The AI/ML bootcamp changed my trajectory completely. Meesho hired me for a project I built during the programme — before placement season officially started.",
    name: "Dev Priya Gupta",
    meta: "ML Engineer · Meesho · CSE 2025",
    initial: "DG",
    accent: "from-brown-800 to-amber-500",
  },
  {
    package: "Dream Offer",
    company: "Palo Alto Networks",
    tag: "Product",
    quote:
      "Guest lectures from Palo Alto engineers led directly to my cybersecurity internship, which converted to a full-time offer before the drive even opened for my batch.",
    name: "Rahul Singh",
    meta: "Security Engineer · Palo Alto Networks · CSE 2024",
    initial: "RS",
    accent: "from-brown-900 to-brown-800",
  },
  {
    package: "₹44 LPA",
    company: "Amazon",
    tag: "Product",
    quote:
      "DSA bootcamps, mock bar-raiser interviews, and continuous placement cell coaching made the Amazon process feel completely familiar when the real rounds started.",
    name: "Aarav Sharma",
    meta: "SDE · Amazon · IT 2024",
    initial: "AS",
    accent: "from-brown-800 to-amber-500",
  },
  {
    package: "₹7 LPA",
    company: "TCS",
    tag: "IT Services",
    quote:
      "The mock TCS NQT tests were extremely close to the real exam. The aptitude training transformed how I approached timed assessments.",
    name: "Saurabh Kumar",
    meta: "Systems Engineer · TCS · ECE 2024",
    initial: "SK",
    accent: "from-brown-900 to-brown-700",
  },
  {
    package: "₹8.5 LPA",
    company: "Capgemini",
    tag: "PPO",
    quote:
      "My PPO came from a T&P-arranged internship. The team coached me before every review meeting and stayed involved through the final conversion.",
    name: "Neha Verma",
    meta: "Analyst · Capgemini · CSE 2024",
    initial: "NV",
    accent: "from-brown-800 to-brown-600",
  },
  {
    package: "₹6.8 LPA",
    company: "Bosch",
    tag: "Core Engg",
    quote:
      "As a mechanical student, I was worried about being overshadowed. The placement office ran targeted core drives and helped me land Bosch through that channel.",
    name: "Arjun Mehta",
    meta: "Graduate Engineer Trainee · Bosch · ME 2024",
    initial: "AM",
    accent: "from-brown-900 to-brown-600",
  },
  {
    package: "GATE 742",
    company: "IIT Delhi",
    tag: "Higher Studies",
    quote:
      "Most people only talk about placements, but the mentoring for higher studies was just as serious. That consistency helped me convert IIT Delhi.",
    name: "Kavya Tripathi",
    meta: "M.Tech AI · IIT Delhi · CSE 2024",
    initial: "KT",
    accent: "from-amber-700 to-brown-900",
  },
]

export const placementTeam = [
  {
    role: "Director · T&P",
    name: "Dr. Manju Khatri",
    detail: "Leadership & Corporate Partnerships",
    phone: "+91 98115 54591",
    initial: "MK",
  },
  {
    role: "GM · Placements",
    name: "Sanjay Kumar",
    detail: "Corporate Connect & Drives",
    phone: "+91 93507 53651",
    initial: "SK",
  },
  {
    role: "Training Head",
    name: "Anant Aggarwal",
    detail: "Aptitude & Technical Training",
    phone: "+91 98184 84644",
    initial: "AA",
  },
  {
    role: "Dean · Placements",
    name: "V.R. Mishra",
    detail: "Corporate Relations & Training",
    phone: "+91 99530 77590",
    initial: "VRM",
  },
  {
    role: "Placement Executive",
    name: "Amit Pandey",
    detail: "Drive Coordination & Logistics",
    phone: "+91 99990 08082",
    initial: "AP",
  },
]

export const teamMembers = placementTeam

export const campusCard = {
  role: "Campus Headquarters",
  icon: "map-pin" as LandingIconKey,
  name: "Greater Noida Campus",
  description: "Plot No. 2, APJ Abdul Kalam Road, Knowledge Park III, Greater Noida - 201306",
  website: "https://www.glbitm.org",
}

export const ctaContent = {
  eyebrow: "Recruiter Connect",
  title: "Ready to Hire GL Bajaj Talent?",
  subtitle:
    "Connect with the placement office to schedule a campus drive, request the recruiter brochure, or launch a 6-month internship pipeline with our training cell.",
  contacts: [
    {
      icon: "mail" as LandingIconKey,
      label: "Placement Office",
      value: "placement@glbitm.org",
      copyable: true,
      href: "mailto:placement@glbitm.org",
      detail: "Campus hiring & corporate enquiries",
    },
    {
      icon: "phone" as LandingIconKey,
      label: "GM · Placements",
      value: "+91 93507 53651",
      copyable: true,
      href: "tel:+919350753651",
      detail: "Sanjay Kumar — Corporate Relations",
    },
    {
      icon: "globe" as LandingIconKey,
      label: "Official Placements Portal",
      value: "www.glbitm.org/placements",
      copyable: false,
      href: "https://www.glbitm.org/placements",
      detail: "Placement brochure & institutional reports",
    },
  ],
  primaryCta: {
    label: "Register to Recruit",
    href: "mailto:placement@glbitm.org?subject=Campus%20Recruitment%20Enquiry",
  },
  secondaryCta: {
    label: "Download Brochure",
    href: "https://www.glbitm.org/placements",
  },
  address: "Plot No. 2, Knowledge Park III, Greater Noida, Gautam Budh Nagar, Uttar Pradesh 201306",
}

export const footerLinks = {
  overview:
    "UP's first UGC-autonomous private engineering institute with a training and placement ecosystem built around recruiter readiness, structured upskilling, and year-round student support.",
  quick: [
    { name: "Placement Record", href: "#placements" },
    { name: "Placement Process", href: "#process" },
    { name: "Training Modules", href: "#training" },
    { name: "Recruiters", href: "#recruiters" },
  ],
  training: [
    { name: "Skill Enhancement", href: "#cdc" },
    { name: "Alumni Stories", href: "#alumni" },
    { name: "Meet the Team", href: "#team" },
    { name: "Placement Brochure", href: "https://www.glbitm.org/placements", external: true },
  ],
  contact: {
    email: "placement@glbitm.org",
    phone: "+91 93507 53651",
    address: "Plot No. 2, APJ Abdul Kalam Road, Knowledge Park III, Greater Noida - 201306",
    website: "https://www.glbitm.org",
  },
  credentials: ["UGC Autonomous", "NAAC A · 3.23", "NBA Accredited", "600+ Recruiters"],
}
