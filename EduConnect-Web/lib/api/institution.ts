import { apiRequest, getApiBaseUrl } from "./client";
import type { InstitutionStatusValue } from "./enums";
import { normalizeUserRecord, type UserRecord } from "./users";

export type InstitutionProfile = {
  profileId: string;
  userId: string;
  organizationName: string;
  description: string;
  documentUrl: string;
  status: InstitutionStatusValue;
  submittedAt: string;
  reviewedAt?: string | null;
  reviewedBy?: string | null;
};

export type InstitutionStats = {
  institutionProfileId: string;
  organizationName: string;
  status: InstitutionStatusValue;
  courseCount: number;
  instructorCount: number;
  activeEnrollments: number;
  pendingInstructorReviews: number;
  totalRevenue: number;
};

const normalizeProfile = (raw: Record<string, unknown>): InstitutionProfile => ({
  profileId: String(raw.profileId ?? raw.ProfileId ?? ""),
  userId: String(raw.userId ?? raw.UserId ?? ""),
  organizationName: String(raw.organizationName ?? raw.OrganizationName ?? ""),
  description: String(raw.description ?? raw.Description ?? ""),
  documentUrl: String(raw.documentUrl ?? raw.DocumentUrl ?? ""),
  status: Number(raw.status ?? raw.Status ?? 0) as InstitutionStatusValue,
  submittedAt: String(raw.submittedAt ?? raw.SubmittedAt ?? ""),
  reviewedAt: (raw.reviewedAt ?? raw.ReviewedAt) as string | null | undefined,
  reviewedBy: (raw.reviewedBy ?? raw.ReviewedBy) as string | null | undefined,
});

export const fetchInstitutionProfiles = async () => {
  const data = await apiRequest<Record<string, unknown>[]>("/api/institution");
  return (data ?? []).map(normalizeProfile);
};

export const fetchMyInstitution = async () => {
  const data = await apiRequest<Record<string, unknown>>("/api/institution/my");
  return normalizeProfile(data);
};

const normalizeStats = (data: Record<string, unknown>): InstitutionStats => ({
  institutionProfileId: String(data.institutionProfileId ?? data.InstitutionProfileId ?? ""),
  organizationName: String(data.organizationName ?? data.OrganizationName ?? ""),
  status: Number(data.status ?? data.Status ?? 0) as InstitutionStatusValue,
  courseCount: Number(data.courseCount ?? data.CourseCount ?? 0),
  instructorCount: Number(data.instructorCount ?? data.InstructorCount ?? 0),
  activeEnrollments: Number(data.activeEnrollments ?? data.ActiveEnrollments ?? 0),
  pendingInstructorReviews: Number(data.pendingInstructorReviews ?? data.PendingInstructorReviews ?? 0),
  totalRevenue: Number(data.totalRevenue ?? data.TotalRevenue ?? 0),
});

export const fetchInstitutionStats = async (): Promise<InstitutionStats> => {
  try {
    const data = await apiRequest<Record<string, unknown>>("/api/institution/stats");
    return normalizeStats(data);
  } catch {
    const profile = await fetchMyInstitution();
    return {
      institutionProfileId: profile.profileId,
      organizationName: profile.organizationName,
      status: profile.status,
      courseCount: 0,
      instructorCount: 0,
      activeEnrollments: 0,
      pendingInstructorReviews: 0,
      totalRevenue: 0,
    };
  }
};

export const reviewInstitutionProfile = async (
  profileId: string,
  status: InstitutionStatusValue
) => {
  const data = await apiRequest<Record<string, unknown>>(`/api/institution/${profileId}/review`, {
    method: "PUT",
    body: { status },
  });
  return normalizeProfile(data);
};

export const fetchInstitutionInstructors = async () => {
  const data = await apiRequest<Record<string, unknown>[]>("/api/institution/instructors");
  return (data ?? []).map((u) => normalizeUserRecord(u as Parameters<typeof normalizeUserRecord>[0]));
};

export const reviewInstructorAffiliation = async (
  instructorId: string,
  status: InstitutionStatusValue
) => {
  const data = await apiRequest<Record<string, unknown>>(
    `/api/institution/instructors/${instructorId}/review`,
    { method: "PUT", body: { status } }
  );
  return normalizeUserRecord(data as Parameters<typeof normalizeUserRecord>[0]);
};

export const uploadInstitutionVerification = async (form: FormData) => {
  const data = await apiRequest<Record<string, unknown>>("/api/institution/verify/upload", {
    method: "POST",
    body: form,
  });
  return normalizeProfile(data);
};

export const submitInstitutionVerification = async (payload: {
  organizationName: string;
  description?: string;
  documentUrl?: string;
}) => {
  const data = await apiRequest<Record<string, unknown>>("/api/institution/verify", {
    method: "POST",
    body: payload,
  });
  return normalizeProfile(data);
};

export const getDocumentFullUrl = (documentUrl: string) => {
  if (!documentUrl) return "";
  if (documentUrl.startsWith("http")) return documentUrl;
  const base = getApiBaseUrl().replace(/\/$/, "");
  return `${base}${documentUrl.startsWith("/") ? "" : "/"}${documentUrl}`;
};

export type { UserRecord };
