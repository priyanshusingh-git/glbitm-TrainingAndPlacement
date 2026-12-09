import {
  evaluateStudentEligibility,
  parseEligibilityCriteria,
} from '../eligibility';

describe('parseEligibilityCriteria', () => {
  it('parses structured JSON criteria', () => {
    const parsed = parseEligibilityCriteria(
      JSON.stringify({
        minCgpa: 7.5,
        allowedBranches: ['CSE', 'IT'],
        maxBacklogs: 1,
        minClass10: 70,
        minClass12: 75,
      })
    );

    expect(parsed).toEqual({
      minCgpa: 7.5,
      allowedBranches: ['CSE', 'IT'],
      maxBacklogs: 1,
      minClass10: 70,
      minClass12: 75,
      tier: undefined,
    });
  });

  it('parses legacy text CGPA heuristics', () => {
    expect(parseEligibilityCriteria('CGPA >= 8.0 and no backlogs')).toEqual({
      minCgpa: 8.0,
    });
    expect(parseEligibilityCriteria('CGPA ≥ 7.25')).toEqual({
      minCgpa: 7.25,
    });
  });
});

describe('evaluateStudentEligibility', () => {
  const drive = {
    eligibilityCriteria: JSON.stringify({
      minCgpa: 7.5,
      allowedBranches: ['CSE', 'IT'],
      maxBacklogs: 0,
      minClass10: 70,
      minClass12: 70,
    }),
  };

  it('returns eligible when student meets all criteria', () => {
    const result = evaluateStudentEligibility(
      {
        cgpa: 8.2,
        branch: 'cse',
        class10Percentage: 88,
        class12Percentage: 84,
        semesterResults: [{ sgpa: 8.2, backlogs: 0 }],
      },
      drive
    );

    expect(result.isEligible).toBe(true);
    expect(result.reasons).toHaveLength(0);
  });

  it('computes CGPA from semesterResults when profile cgpa is 0/null', () => {
    const result = evaluateStudentEligibility(
      {
        cgpa: 0,
        branch: 'IT',
        class10Percentage: 75,
        class12Percentage: 75,
        semesterResults: [
          { sgpa: 7.5, backlogs: 0 },
          { sgpa: 8.5, backlogs: 0 },
        ],
      },
      drive
    );

    expect(result.isEligible).toBe(true);
  });

  it('rejects students failing CGPA, branch, or backlog criteria', () => {
    const result = evaluateStudentEligibility(
      {
        cgpa: 6.9,
        branch: 'ME',
        class10Percentage: 65,
        class12Percentage: 80,
        semesterResults: [{ sgpa: 6.9, backlogs: 2 }],
      },
      drive
    );

    expect(result.isEligible).toBe(false);
    expect(result.reasons.length).toBe(4);
  });

  it('rejects students with missing branch when allowedBranches is specified', () => {
    const result = evaluateStudentEligibility(
      {
        cgpa: 8.5,
        branch: null,
        class10Percentage: 90,
        class12Percentage: 90,
        semesterResults: [],
      },
      drive
    );

    expect(result.isEligible).toBe(false);
  });
});
