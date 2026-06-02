import type { PlatformStats } from "@/lib/api/admin";

/** Derived from live platform stats — not mocked. */
export const computePlatformHealth = (stats: PlatformStats | null): number => {
  if (!stats) return 0;
  const publishRatio =
    stats.totalCourses > 0 ? stats.publishedCourses / stats.totalCourses : 0;
  const enrollmentRatio =
    stats.totalEnrollments > 0 ? stats.activeEnrollments / stats.totalEnrollments : 0;
  const gradingRatio =
    stats.totalSubmissions > 0 ? stats.gradedSubmissions / stats.totalSubmissions : 1;
  const verificationPenalty =
    stats.totalInstitutions > 0
      ? stats.pendingInstitutionVerifications / stats.totalInstitutions
      : 0;

  const score =
    publishRatio * 28 +
    enrollmentRatio * 28 +
    gradingRatio * 24 +
    (1 - Math.min(verificationPenalty, 1)) * 20;

  return Math.round(Math.min(100, Math.max(0, score)));
};

export const computeInstitutionHealth = (input: {
  verified: boolean;
  courseCount: number;
  publishedCount: number;
  activeEnrollments: number;
  pendingInstructorReviews: number;
  instructorCount: number;
}): number => {
  if (!input.verified) return Math.max(12, 100 - 55);
  const publish =
    input.courseCount > 0 ? input.publishedCount / input.courseCount : 0;
  const staffLoad =
    input.instructorCount > 0
      ? 1 - Math.min(input.pendingInstructorReviews / input.instructorCount, 1)
      : 1;
  const enrollmentSignal = Math.min(input.activeEnrollments / 50, 1);
  return Math.round(
    Math.min(100, publish * 35 + staffLoad * 35 + enrollmentSignal * 30)
  );
};

export const computeInstructorHealth = (input: {
  verified: boolean;
  courseCount: number;
  studentCount: number;
  ungradedCount: number;
  assignmentCount: number;
}): number => {
  if (!input.verified) return 18;
  const grading =
    input.assignmentCount > 0
      ? 1 - Math.min(input.ungradedCount / (input.assignmentCount * 3), 1)
      : 1;
  const reach = Math.min(input.studentCount / 30, 1);
  const catalog = Math.min(input.courseCount / 5, 1);
  return Math.round(Math.min(100, grading * 40 + reach * 35 + catalog * 25));
};
