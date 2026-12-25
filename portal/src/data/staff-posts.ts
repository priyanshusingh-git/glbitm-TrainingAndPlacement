export interface StaffPostGroup {
  category: string
  posts: readonly string[]
}

export const STAFF_POST_GROUPS: readonly StaffPostGroup[] = [
  {
    category: "Leadership & T&P Cell",
    posts: [
      "Head of Training & Placement (T&P Head)",
      "Senior Placement Officer (TPO)",
      "Assistant Placement Officer",
      "Corporate Relations Officer",
      "Placement Executive",
      "Faculty Placement Coordinator",
      "HOD / Department Representative",
    ],
  },
  {
    category: "CDC & Training",
    posts: [
      "Head of CDC",
      "Technical Trainer",
      "Aptitude & Reasoning Trainer",
      "Soft Skills / Verbal Trainer",
      "Training Coordinator",
      "Bootcamp Mentor",
    ],
  },
  {
    category: "Labs & Infrastructure",
    posts: [
      "Lab Incharge",
      "Assistant Lab Incharge",
      "Lab Technician / Assistant",
      "System Administrator",
      "IT & Network Support Staff",
      "Auditorium / Venue Coordinator",
    ],
  },
  {
    category: "Office & Operations",
    posts: [
      "Office Executive / Admin Staff",
      "Documentation & Records Clerk",
      "Data Entry Operator",
      "Assessment / Exam Cell Staff",
      "Drive-Day Operations Executive",
      "Student Affairs / Discipline Staff",
    ],
  },
] as const

export const ALL_STAFF_POSTS: readonly string[] = STAFF_POST_GROUPS.flatMap((g) => g.posts)
export const CUSTOM_STAFF_POST_VALUE = "__OTHER__"
