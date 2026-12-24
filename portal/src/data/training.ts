export const TRAINING_BRANCHES = [
  "CSE",
  "CSAI",
  "CSDS",
  "CSAIML",
  "AIML",
  "AIDS",
  "IT",
  "ECE",
  "EEE",
  "ME",
  "CE",
  "MCA",
  "MBA",
  "M.Tech - CSE",
  "BCA",
  "BBA",
] as const;

export const TRAINER_MODULES = [
  { id: "Technical", label: "Technical Core" },
  { id: "Aptitude", label: "Aptitude Hub" },
  { id: "Verbal", label: "Verbal Hub" },
] as const;

export const SESSION_TYPES = [
  { id: "Technical", label: "Technical" },
  { id: "Aptitude", label: "Aptitude" },
  { id: "Verbal", label: "Verbal" },
  { id: "Mock Interview", label: "Mock Interview" },
] as const;

export const SESSION_MODES = ["Offline", "Online"] as const;

export const TRAINING_WEEKDAYS = [
  { id: 1, short: "Mon", label: "Monday" },
  { id: 2, short: "Tue", label: "Tuesday" },
  { id: 3, short: "Wed", label: "Wednesday" },
  { id: 4, short: "Thu", label: "Thursday" },
  { id: 5, short: "Fri", label: "Friday" },
  { id: 6, short: "Sat", label: "Saturday" },
] as const;

export const getTrainingYearOptions = () => {
  const currentYear = new Date().getFullYear();
  return [
    (currentYear + 3).toString(),
    (currentYear + 2).toString(),
    (currentYear + 1).toString(),
    currentYear.toString(),
  ];
};
