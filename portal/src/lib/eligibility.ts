export interface EligibilityCriteria {
  minCgpa?: number;
  allowedBranches?: string[];
  maxBacklogs?: number;
  minClass10?: number;
  minClass12?: number;
  tier?: string;
}

export interface StudentEligibilityProfile {
  cgpa?: number | null;
  branch?: string | null;
  class10Percentage?: number | null;
  class12Percentage?: number | null;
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
        maxBacklogs: parsed.maxBacklogs !== undefined && parsed.maxBacklogs !== null && parsed.maxBacklogs !== ''
          ? Number(parsed.maxBacklogs)
          : undefined,
        minClass10: parsed.minClass10 !== undefined && parsed.minClass10 !== null && parsed.minClass10 !== ''
          ? Number(parsed.minClass10)
          : undefined,
        minClass12: parsed.minClass12 !== undefined && parsed.minClass12 !== null && parsed.minClass12 !== ''
          ? Number(parsed.minClass12)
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
    const isAllowed =
      studentBranch.length > 0 &&
      criteria.allowedBranches.some((b) => b.trim().toLowerCase() === studentBranch.toLowerCase());

    if (!isAllowed) {
      reasons.push(
        `Eligible branches: ${criteria.allowedBranches.join(', ')} (Your Branch: ${studentBranch || 'N/A'})`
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

  return {
    isEligible: reasons.length === 0,
    reasons,
  };
}
