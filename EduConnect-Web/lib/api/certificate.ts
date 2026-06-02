import { apiRequest, getApiBaseUrl } from "./client";
import { getTokenCookie } from "../auth/cookies";

export type CertificateVerification = {
  isValid: boolean;
  verificationCode: string;
  learnerName: string;
  courseTitle: string;
  institutionName?: string | null;
  issueDate: string;
  verifyUrl: string;
};

export type CertificateRecord = {
  certificateId: string;
  learnerId: string;
  courseId: string;
  issueDate: string;
  certificateUrl: string;
  verificationCode: string;
};

const normalizeCertificate = (raw: Record<string, unknown>): CertificateRecord => ({
  certificateId: String(raw.certificateId ?? raw.CertificateId ?? raw.id ?? ""),
  learnerId: String(raw.learnerId ?? raw.LearnerId ?? ""),
  courseId: String(raw.courseId ?? raw.CourseId ?? ""),
  issueDate: String(raw.issueDate ?? raw.IssueDate ?? ""),
  certificateUrl: String(raw.certificateUrl ?? raw.CertificateUrl ?? ""),
  verificationCode: String(raw.verificationCode ?? raw.VerificationCode ?? ""),
});

export const verifyCertificate = async (code: string) => {
  const data = await apiRequest<Record<string, unknown>>(`/api/certificate/verify/${code}`, {
    skipAuthRedirect: true,
  });
  return {
    isValid: Boolean(data.isValid ?? data.IsValid),
    verificationCode: String(data.verificationCode ?? data.VerificationCode ?? code),
    learnerName: String(data.learnerName ?? data.LearnerName ?? ""),
    courseTitle: String(data.courseTitle ?? data.CourseTitle ?? ""),
    institutionName: (data.institutionName ?? data.InstitutionName) as string | null,
    issueDate: String(data.issueDate ?? data.IssueDate ?? ""),
    verifyUrl: String(data.verifyUrl ?? data.VerifyUrl ?? ""),
  } as CertificateVerification;
};

export const getCertificateById = async (certificateId: string) =>
  normalizeCertificate(
    (await apiRequest<Record<string, unknown>>(`/api/certificate/${certificateId}`)) ?? {}
  );

export const generateCertificate = async (
  courseId: string,
  learnerId: string,
  courseTitle?: string
) =>
  normalizeCertificate(
    (await apiRequest<Record<string, unknown>>("/api/certificate", {
      method: "POST",
      body: { courseId, learnerId, courseTitle: courseTitle ?? "" },
    })) ?? {}
  );

export const getMyCertificates = async () => {
  const data = await apiRequest<Record<string, unknown>[]>(`/api/certificate/my`);
  return (data ?? []).map(normalizeCertificate);
};

export const getCertificateEligibility = async (courseId: string) =>
  apiRequest<Record<string, unknown>>(`/api/certificate/eligibility/${courseId}`);

export const issueCertificate = async (courseId: string) =>
  apiRequest<Record<string, unknown>>(`/api/certificate/issue/${courseId}`, { method: "POST" });

export const downloadCertificatePdf = async (certificateId: string) => {
  const url = `${getApiBaseUrl()}/api/certificate/${certificateId}/download`;
  const headers: Record<string, string> = {};
  const token = getTokenCookie();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(url, { method: "GET", headers });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(text || `Failed to download certificate: ${res.status}`);
  }
  return await res.arrayBuffer();
};
