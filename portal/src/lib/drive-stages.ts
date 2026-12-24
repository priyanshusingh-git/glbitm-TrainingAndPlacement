export interface DriveStage {
  id: string;
  label: string;
  color: string;
}

export interface StudentTimelineStage {
  label: string;
  status: 'completed' | 'current' | 'rejected' | 'pending';
}

export const COMMON_ROUND_PRESETS = [
  'Aptitude Test',
  'Verbal & Reasoning',
  'Coding Test',
  'Group Discussion (GD)',
  'Technical Round 1',
  'Technical Round 2',
  'Managerial Round',
  'HR Round',
] as const;

const LEGACY_MIDDLE_STAGES: DriveStage[] = [
  { id: 'shortlisted', label: 'Test Shortlisted', color: 'bg-amber-500/10 text-amber-700 border-amber-500/30' },
  { id: 'interview_round_1', label: 'Tech Round 1', color: 'bg-amber-500/10 text-amber-800 border-amber-500/30' },
  { id: 'interview_round_2', label: 'Tech Round 2', color: 'bg-brown-800/10 text-brown-800 border-brown-800/30' },
  { id: 'hr_round', label: 'HR Round', color: 'bg-brown-800/15 text-brown-900 border-brown-800/30 dark:text-amber-400' },
];

const MIDDLE_STAGE_COLORS = [
  'bg-amber-500/10 text-amber-700 border-amber-500/30',
  'bg-amber-500/10 text-amber-800 border-amber-500/30',
  'bg-brown-800/10 text-brown-800 border-brown-800/30 dark:text-amber-400',
  'bg-brown-800/15 text-brown-900 border-brown-800/30 dark:text-amber-400',
];

function slugifyRound(label: string, index: number): string {
  const slug = label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return slug ? `round_${slug}` : `round_${index + 1}`;
}

/**
 * Parses custom round names from `eligibilityCriteria.customRounds` or `selectionProcess` text.
 */
export function parseCustomRounds(drive?: {
  selectionProcess?: string | null;
  eligibilityCriteria?: string | null;
} | null): string[] {
  if (!drive) return [];

  if (drive.eligibilityCriteria) {
    try {
      const trimmed = drive.eligibilityCriteria.trim();
      if (trimmed.startsWith('{')) {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed.customRounds) && parsed.customRounds.length > 0) {
          return parsed.customRounds.map((r: any) => String(r).trim()).filter(Boolean);
        }
      }
    } catch {
      // Fall through to selectionProcess parsing
    }
  }

  if (drive.selectionProcess) {
    const parts = drive.selectionProcess
      .split(/\s*(?:->|→|=>|\||,|›|>)\s*/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length > 0) {
      return parts;
    }
  }

  return [];
}

/**
 * Builds the full ordered list of pipeline stages for a given placement drive.
 * Always starts with `applied` and ends with `placed` and `rejected`.
 */
export function buildDriveStages(drive?: {
  selectionProcess?: string | null;
  eligibilityCriteria?: string | null;
} | null): DriveStage[] {
  const customNames = parseCustomRounds(drive);

  const middleStages: DriveStage[] =
    customNames.length > 0
      ? customNames.map((label, idx) => ({
          id: slugifyRound(label, idx),
          label,
          color: MIDDLE_STAGE_COLORS[idx % MIDDLE_STAGE_COLORS.length],
        }))
      : LEGACY_MIDDLE_STAGES;

  return [
    { id: 'applied', label: 'Applied', color: 'bg-muted/60 text-muted-foreground border-border' },
    ...middleStages,
    { id: 'placed', label: 'Placed / Offered', color: 'bg-success/10 text-success border-success/30' },
    { id: 'rejected', label: 'Not Selected', color: 'bg-destructive/10 text-destructive border-destructive/30' },
  ];
}

/**
 * Builds the student-facing timeline stages for a drive application.
 */
export function buildStudentTimelineStages(
  drive: { selectionProcess?: string | null; eligibilityCriteria?: string | null } | null | undefined,
  status = 'applied'
): StudentTimelineStage[] {
  const allStages = buildDriveStages(drive).filter((s) => s.id !== 'rejected');
  const normalized = status.toLowerCase();

  if (normalized === 'rejected') {
    return allStages.map((s, i) => ({
      label: s.label,
      status: i === 0 ? 'completed' : i === 1 ? 'rejected' : 'pending',
    }));
  }

  const effectiveStatus = normalized === 'offered' ? 'placed' : normalized;
  let currentIdx = allStages.findIndex((s) => s.id === effectiveStatus);

  // Fallback for legacy statuses if drive uses custom rounds
  if (currentIdx === -1) {
    if (effectiveStatus === 'shortlisted' || effectiveStatus === 'test_shortlisted') {
      currentIdx = Math.min(1, allStages.length - 1);
    } else if (effectiveStatus === 'interview' || effectiveStatus === 'interview_round_1') {
      currentIdx = Math.min(2, allStages.length - 1);
    } else if (effectiveStatus === 'interview_round_2') {
      currentIdx = Math.min(3, allStages.length - 1);
    } else if (effectiveStatus === 'hr_round') {
      currentIdx = Math.max(1, allStages.length - 2);
    } else {
      currentIdx = 0;
    }
  }

  return allStages.map((s, i) => ({
    label: s.label,
    status: i < currentIdx ? 'completed' : i === currentIdx ? 'current' : 'pending',
  }));
}
