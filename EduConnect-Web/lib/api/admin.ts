import { apiRequest } from "./client";
import type { CourseStatusValue } from "./enums";

export type PlatformStats = {
  totalUsers: number;
  totalLearners: number;
  totalInstructors: number;
  totalInstitutions: number;
  totalCourses: number;
  publishedCourses: number;
  draftCourses: number;
  totalEnrollments: number;
  activeEnrollments: number;
  totalAssessments: number;
  totalSubmissions: number;
  gradedSubmissions: number;
  totalCertificates: number;
  pendingVerifications: number;
  pendingInstitutionVerifications: number;
  totalNotifications: number;
  pendingPayments: number;
};

const normalizeStats = (raw: Record<string, unknown>): PlatformStats => ({
  totalUsers: Number(raw.totalUsers ?? raw.TotalUsers ?? 0),
  totalLearners: Number(raw.totalLearners ?? raw.TotalLearners ?? 0),
  totalInstructors: Number(raw.totalInstructors ?? raw.TotalInstructors ?? 0),
  totalInstitutions: Number(raw.totalInstitutions ?? raw.TotalInstitutions ?? 0),
  totalCourses: Number(raw.totalCourses ?? raw.TotalCourses ?? 0),
  publishedCourses: Number(raw.publishedCourses ?? raw.PublishedCourses ?? 0),
  draftCourses: Number(raw.draftCourses ?? raw.DraftCourses ?? 0),
  totalEnrollments: Number(raw.totalEnrollments ?? raw.TotalEnrollments ?? 0),
  activeEnrollments: Number(raw.activeEnrollments ?? raw.ActiveEnrollments ?? 0),
  totalAssessments: Number(raw.totalAssessments ?? raw.TotalAssessments ?? 0),
  totalSubmissions: Number(raw.totalSubmissions ?? raw.TotalSubmissions ?? 0),
  gradedSubmissions: Number(raw.gradedSubmissions ?? raw.GradedSubmissions ?? 0),
  totalCertificates: Number(raw.totalCertificates ?? raw.TotalCertificates ?? 0),
  pendingVerifications: Number(raw.pendingVerifications ?? raw.PendingVerifications ?? 0),
  pendingInstitutionVerifications: Number(
    raw.pendingInstitutionVerifications ?? raw.PendingInstitutionVerifications ?? raw.pendingVerifications ?? raw.PendingVerifications ?? 0
  ),
  totalNotifications: Number(raw.totalNotifications ?? raw.TotalNotifications ?? 0),
  pendingPayments: Number(raw.pendingPayments ?? raw.PendingPayments ?? 0),
});

export type AdminCourseItem = {
  courseId: string;
  title: string;
  courseStatus: CourseStatusValue;
  price: number;
  activeEnrollments: number;
  createdAt: string;
  mode?: number;
  institutionId?: string;
};

const normalizeAdminCourse = (raw: Record<string, unknown>): AdminCourseItem => ({
  courseId: String(raw.courseId ?? raw.CourseId ?? ""),
  title: String(raw.title ?? raw.Title ?? ""),
  courseStatus: Number(raw.courseStatus ?? raw.CourseStatus ?? 0) as CourseStatusValue,
  price: Number(raw.price ?? raw.Price ?? 0),
  activeEnrollments: Number(raw.activeEnrollments ?? raw.ActiveEnrollments ?? 0),
  createdAt: String(raw.createdAt ?? raw.CreatedAt ?? ""),
  mode: raw.mode !== undefined || raw.Mode !== undefined ? Number(raw.mode ?? raw.Mode ?? 0) : undefined,
  institutionId: raw.institutionId !== undefined || raw.InstitutionId !== undefined ? String(raw.institutionId ?? raw.InstitutionId ?? "") : undefined,
});

export const fetchAdminStats = async (startDate?: string, endDate?: string) => {
  const params = new URLSearchParams();
  if (startDate) params.append("startDate", startDate);
  if (endDate) params.append("endDate", endDate);
  const qs = params.toString() ? `?${params.toString()}` : "";
  const data = await apiRequest<Record<string, unknown>>(`/api/admin/stats${qs}`);
  return normalizeStats(data);
};

export const fetchAdminCourses = async (startDate?: string, endDate?: string) => {
  const params = new URLSearchParams();
  if (startDate) params.append("startDate", startDate);
  if (endDate) params.append("endDate", endDate);
  const qs = params.toString() ? `?${params.toString()}` : "";
  const data = await apiRequest<Record<string, unknown>[]>(`/api/admin/courses${qs}`);
  return (data ?? []).map((item) => normalizeAdminCourse(item));
};

export const updateAdminCourseStatus = async (courseId: string, courseStatus: CourseStatusValue) =>
  apiRequest<unknown>(`/api/admin/courses/${courseId}/status`, {
    method: "PUT",
    body: { courseStatus },
  });

export const deleteAdminCourse = async (courseId: string, confirmDelete = false) =>
  apiRequest<{
    deleted: boolean;
    message: string;
    activeEnrollments: number;
  }>(`/api/admin/courses/${courseId}?confirmDelete=${confirmDelete}`, {
    method: "DELETE",
  });

export const createAdminUser = async (payload: { fullName: string; email: string; password: string }) =>
  apiRequest<Record<string, unknown>>(`/api/admin/users`, { method: "POST", body: payload });
