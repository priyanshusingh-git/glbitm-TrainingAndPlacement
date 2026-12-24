export type OfferType = 'FTE' | 'INTERNSHIP' | 'INTERNSHIP_PPO';

export interface OfferDetails {
  offerType: OfferType;
  stipend?: string;
  internshipDuration?: string;
  fullTimeCtc?: string;
}

export interface ExternalPortalConfig {
  required: boolean;
  portalUrl?: string;
  idLabel?: string;
  requireEmail?: boolean;
  requireProofUrl?: boolean;
  instructions?: string;
  customFields?: string[];
}

export interface EligibilityCriteria {
  minCgpa?: number;
  allowedBranches?: string[];
  allowedPassingYears?: number[];
  maxBacklogs?: number;
  minClass10?: number;
  minClass12?: number;
  minAttendance?: number;
  tier?: string;
  externalPortal?: ExternalPortalConfig;
  offerDetails?: OfferDetails;
}

/**
 * Extracts structured internship stipend + full-time CTC offer details from `eligibilityCriteria`.
 */
export function parseOfferDetails(raw?: string | null, fallbackCtc?: string | null): OfferDetails {
  if (raw) {
    try {
      const trimmed = raw.trim();
      if (trimmed.startsWith('{')) {
        const parsed = JSON.parse(trimmed);
        const od = parsed?.offerDetails;
        if (od && (od.offerType === 'FTE' || od.offerType === 'INTERNSHIP' || od.offerType === 'INTERNSHIP_PPO')) {
          return {
            offerType: od.offerType,
            stipend: typeof od.stipend === 'string' ? od.stipend.trim() : undefined,
            internshipDuration: typeof od.internshipDuration === 'string' ? od.internshipDuration.trim() : undefined,
            fullTimeCtc: typeof od.fullTimeCtc === 'string' ? od.fullTimeCtc.trim() : undefined,
          };
        }
      }
    } catch {
      // Fall back to default FTE
    }
  }
  return {
    offerType: 'FTE',
    fullTimeCtc: fallbackCtc || undefined,
  };
}

/**
 * Extracts optional external company portal registration settings from `eligibilityCriteria`.
 */
export function parseExternalPortalConfig(raw?: string | null): ExternalPortalConfig {
  if (!raw) return { required: false };
  try {
    const trimmed = raw.trim();
    if (!trimmed.startsWith('{')) return { required: false };
    const parsed = JSON.parse(trimmed);
    const ext = parsed?.externalPortal;
    if (!ext || !ext.required) return { required: false };
    return {
      required: true,
      portalUrl: typeof ext.portalUrl === 'string' ? ext.portalUrl.trim() : undefined,
      idLabel: typeof ext.idLabel === 'string' && ext.idLabel.trim() ? ext.idLabel.trim() : 'External Application ID',
      requireEmail: Boolean(ext.requireEmail),
      requireProofUrl: Boolean(ext.requireProofUrl),
      instructions: typeof ext.instructions === 'string' ? ext.instructions.trim() : undefined,
      customFields: Array.isArray(ext.customFields)
        ? ext.customFields.map((f: any) => String(f).trim()).filter(Boolean)
        : [],
    };
  } catch {
    return { required: false };
  }
}

export interface StudentEligibilityProfile {
  cgpa?: number | null;
  branch?: string | null;
  year?: number | null;
  class10Percentage?: number | null;
  class12Percentage?: number | null;
  attendancePercentage?: number | null;
  isOptedOut?: boolean | null;
  isDebarred?: boolean | null;
  debarredUntil?: string | Date | null;
  semesterResults?: Array<{
    sgpa?: number | null;
    backlogs?: number | null;
  }> | null;
}

export interface EligibilityResult {
  isEligible: boolean;
  reasons: string[];
}

/**
 * Parses a drive's `eligibilityCriteria` field (JSON object or legacy text heuristics).
 */
export function parseEligibilityCriteria(raw?: string | null): EligibilityCriteria {
  if (!raw) return {};

  try {
    const trimmed = raw.trim();
    if (trimmed.startsWith('{')) {
      const parsed = JSON.parse(trimmed);
      return {
        minCgpa: parsed.minCgpa !== undefined && parsed.minCgpa !== null && parsed.minCgpa !== ''
          ? Number(parsed.minCgpa)
          : undefined,
        allowedBranches: Array.isArray(parsed.allowedBranches) ? parsed.allowedBranches : undefined,
        allowedPassingYears: Array.isArray(parsed.allowedPassingYears)
          ? parsed.allowedPassingYears.map((y: any) => Number(y)).filter((y: number) => !Number.isNaN(y))
          : undefined,
        maxBacklogs: parsed.maxBacklogs !== undefined && parsed.maxBacklogs !== null && parsed.maxBacklogs !== ''
          ? Number(parsed.maxBacklogs)
          : undefined,
        minClass10: parsed.minClass10 !== undefined && parsed.minClass10 !== null && parsed.minClass10 !== ''
          ? Number(parsed.minClass10)
          : undefined,
        minClass12: parsed.minClass12 !== undefined && parsed.minClass12 !== null && parsed.minClass12 !== ''
          ? Number(parsed.minClass12)
          : undefined,
        minAttendance: parsed.minAttendance !== undefined && parsed.minAttendance !== null && parsed.minAttendance !== ''
          ? Number(parsed.minAttendance)
          : undefined,
        tier: parsed.tier,
      };
    }

    // Legacy text heuristic: e.g. "CGPA >= 7.5" or "CGPA ≥ 7.5"
    const criteria: EligibilityCriteria = {};
    const cgpaMatch = trimmed.match(/cgpa\s*(?:>=|[≥>])\s*([\d.]+)/i);
    if (cgpaMatch) {
      criteria.minCgpa = parseFloat(cgpaMatch[1]);
    }
    return criteria;
  } catch {
    return {};
  }
}

/**
 * Computes effective CGPA from profile or semester SGPA average.
 */
export function computeStudentCgpa(student: StudentEligibilityProfile): number {
  if (typeof student.cgpa === 'number' && student.cgpa > 0) {
    return student.cgpa;
  }

  const validSgpas = (student.semesterResults || [])
    .map((r) => r.sgpa)
    .filter((s): s is number => typeof s === 'number' && s > 0);

  if (validSgpas.length > 0) {
    return validSgpas.reduce((sum, val) => sum + val, 0) / validSgpas.length;
  }

  return 0;
}

/**
 * Computes total active backlogs from semester results.
 */
export function computeStudentBacklogs(student: StudentEligibilityProfile): number {
  return (student.semesterResults || []).reduce(
    (acc, sem) => acc + (sem.backlogs || 0),
    0
  );
}

/**
 * Evaluates whether a student meets a placement drive's eligibility criteria.
 */
export function evaluateStudentEligibility(
  student: StudentEligibilityProfile | null | undefined,
  drive: { eligibilityCriteria?: string | null }
): EligibilityResult {
  if (!student) {
    return { isEligible: false, reasons: ['Student profile not found'] };
  }

  const criteria = parseEligibilityCriteria(drive.eligibilityCriteria);
  const reasons: string[] = [];

  const studentCgpa = computeStudentCgpa(student);
  const studentBranch = (student.branch || '').trim();
  const totalBacklogs = computeStudentBacklogs(student);

  if (criteria.minCgpa !== undefined && !Number.isNaN(criteria.minCgpa) && studentCgpa < criteria.minCgpa) {
    reasons.push(
      `Requires CGPA ≥ ${criteria.minCgpa} (Your CGPA: ${studentCgpa > 0 ? studentCgpa.toFixed(2) : 'N/A'})`
    );
  }

  if (criteria.allowedBranches && criteria.allowedBranches.length > 0) {
    const normalizedStudent = studentBranch.toLowerCase();
    const isAllowed =
      studentBranch.length > 0 &&
      criteria.allowedBranches.some((raw) => {
        const b = raw.trim().toLowerCase();
        if (b === normalizedStudent) return true;
        // Alias equivalence: AI/DS <-> AIDS, MCA <-> Computer Applications, MBA <-> Management Studies
        if ((b === 'ai/ds' && normalizedStudent === 'aids') || (b === 'aids' && normalizedStudent === 'ai/ds')) return true;
        if ((b === 'mca' && normalizedStudent === 'computer applications') || (b === 'computer applications' && normalizedStudent === 'mca')) return true;
        if ((b === 'mba' && (normalizedStudent.startsWith('mba -') || normalizedStudent === 'management studies')) || (b === 'management studies' && normalizedStudent.startsWith('mba'))) return true;
        if (b === 'm.tech' && normalizedStudent.startsWith('m.tech')) return true;
        return false;
      });

    if (!isAllowed) {
      reasons.push(
        `Eligible branches: ${criteria.allowedBranches.join(', ')} (Your Branch: ${studentBranch || 'N/A'})`
      );
    }
  }

  if (criteria.allowedPassingYears && criteria.allowedPassingYears.length > 0) {
    const rawYear = typeof student.year === 'number' ? student.year : null;
    const studentPassingYear =
      rawYear === null
        ? null
        : rawYear >= 2000
        ? rawYear
        : new Date().getFullYear() + Math.max(0, 4 - rawYear);

    if (studentPassingYear === null || !criteria.allowedPassingYears.includes(studentPassingYear)) {
      reasons.push(
        `Eligible passing year(s): ${criteria.allowedPassingYears.join(', ')} (Your Year: ${studentPassingYear ?? 'N/A'})`
      );
    }
  }

  if (criteria.maxBacklogs !== undefined && !Number.isNaN(criteria.maxBacklogs) && totalBacklogs > criteria.maxBacklogs) {
    reasons.push(
      `Max ${criteria.maxBacklogs} active backlogs allowed (Your Active Backlogs: ${totalBacklogs})`
    );
  }

  if (
    criteria.minClass10 !== undefined &&
    !Number.isNaN(criteria.minClass10) &&
    (student.class10Percentage || 0) < criteria.minClass10
  ) {
    reasons.push(
      `Requires Class 10 ≥ ${criteria.minClass10}% (Your Score: ${student.class10Percentage ?? 'N/A'}%)`
    );
  }

  if (
    criteria.minClass12 !== undefined &&
    !Number.isNaN(criteria.minClass12) &&
    (student.class12Percentage || 0) < criteria.minClass12
  ) {
    reasons.push(
      `Requires Class 12 ≥ ${criteria.minClass12}% (Your Score: ${student.class12Percentage ?? 'N/A'}%)`
    );
  }

  if (
    criteria.minAttendance !== undefined &&
    !Number.isNaN(criteria.minAttendance) &&
    criteria.minAttendance > 0 &&
    (student.attendancePercentage || 0) < criteria.minAttendance
  ) {
    reasons.push(
      `Requires CDC Attendance ≥ ${criteria.minAttendance}% (Your Attendance: ${(student.attendancePercentage ?? 0).toFixed(1)}%)`
    );
  }

  if (student.isOptedOut) {
    reasons.push('You have opted out of campus placements.');
  }

  if (student.isDebarred) {
    const until = student.debarredUntil ? new Date(student.debarredUntil) : null;
    if (!until || until > new Date()) {
      reasons.push(
        until
          ? `Temporarily debarred from placements until ${until.toLocaleDateString('en-IN')}.`
          : 'Currently debarred from campus placements. Contact the T&P Office.'
      );
    }
  }

  return {
    isEligible: reasons.length === 0,
    reasons,
  };
}
