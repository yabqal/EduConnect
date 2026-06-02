import { apiRequest } from "./client";
import type { EnrollmentStatusValue } from "./enums";

export type EnrollmentRecord = {
  enrollmentId: string;
  learnerId: string;
  courseId: string;
  status: EnrollmentStatusValue;
  enrolledAt?: string;
  learnerName?: string;
  courseTitle?: string;
};

const normalizeEnrollment = (raw: Record<string, unknown>): EnrollmentRecord => ({
  enrollmentId: String(raw.enrollmentId ?? raw.EnrollmentId ?? raw.id ?? raw.Id ?? ""),
  learnerId: String(raw.learnerId ?? raw.LearnerId ?? ""),
  courseId: String(raw.courseId ?? raw.CourseId ?? ""),
  status: Number(raw.status ?? raw.Status ?? 0) as EnrollmentStatusValue,
  enrolledAt: String(raw.enrolledAt ?? raw.EnrolledAt ?? ""),
  learnerName: String(raw.learnerName ?? raw.LearnerName ?? ""),
  courseTitle: String(raw.courseTitle ?? raw.CourseTitle ?? ""),
});

export const enrollByAdmin = async (learnerId: string, courseId: string) =>
  apiRequest<unknown>("/api/enrollment", {
    method: "POST",
    body: { learnerId, courseId },
  });

export const fetchAllEnrollments = async (startDate?: string, endDate?: string) => {
  const params = new URLSearchParams();
  if (startDate) params.append("startDate", startDate);
  if (endDate) params.append("endDate", endDate);
  const qs = params.toString() ? `?${params.toString()}` : "";
  const data = await apiRequest<Record<string, unknown>[]>(`/api/enrollment${qs}`);
  return (data ?? []).map(normalizeEnrollment);
};

export const fetchCourseEnrollments = async (courseId: string) => {
  const data = await apiRequest<Record<string, unknown>[]>(`/api/enrollment/course/${courseId}`);
  return (data ?? []).map(normalizeEnrollment);
};

export const fetchEnrollmentsByLearner = async (learnerId: string) => {
  const data = await apiRequest<Record<string, unknown>[]>(`/api/enrollment/learner/${learnerId}`);
  return (data ?? []).map(normalizeEnrollment);
};

export const fetchMyEnrollments = async () => {
  const data = await apiRequest<Record<string, unknown>[]>(`/api/enrollment/my`);
  return (data ?? []).map(normalizeEnrollment);
};

export const updateEnrollmentStatus = async (
  enrollmentId: string,
  status: EnrollmentStatusValue
) =>
  apiRequest<void>(`/api/enrollment/${enrollmentId}/status?status=${status}`, {
    method: "PUT",
  });

export const unenrollByAdmin = async (learnerId: string, courseId: string) =>
  apiRequest<void>("/api/enrollment", {
    method: "DELETE",
    body: { learnerId, courseId },
  });
