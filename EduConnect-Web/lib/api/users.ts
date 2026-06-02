import { apiRequest } from "./client";
import type { ApiResponse } from "./types";
import type { InstitutionStatusValue, UserRoleValue } from "./enums";
import { UserRole } from "./enums";

type NormalizeUser = Record<string, unknown>;

export type UserRecord = {
  id: string;
  fullName: string;
  email: string;
  phoneNumber?: string | null;
  role: UserRoleValue;
  verified: InstitutionStatusValue;
  verifiedBy?: string | null;
  institutionProfileId?: string | null;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export const normalizeUserRecord = (raw: NormalizeUser): UserRecord => ({
  id: String(raw.id ?? raw.Id ?? ""),
  fullName: String(raw.fullName ?? raw.FullName ?? ""),
  email: String(raw.email ?? raw.Email ?? ""),
  phoneNumber: (raw.phoneNumber ?? raw.PhoneNumber) as string | null | undefined,
  role: Number(raw.role ?? raw.Role ?? 2) as UserRoleValue,
  verified: Number(raw.verified ?? raw.Verified ?? 0) as InstitutionStatusValue,
  verifiedBy: (raw.verifiedBy ?? raw.VerifiedBy) as string | null | undefined,
  institutionProfileId: String(raw.institutionProfileId ?? raw.InstitutionProfileId ?? "") || null,
  isActive: Boolean(raw.isActive ?? raw.IsActive ?? false),
  createdAt: String(raw.createdAt ?? raw.CreatedAt ?? ""),
  updatedAt: String(raw.updatedAt ?? raw.UpdatedAt ?? ""),
});

export const fetchUsers = async () => {
  const data = await apiRequest<NormalizeUser[]>("/api/users");
  return (data ?? []).map(normalizeUserRecord);
};

export const getUserById = async (userId: string) => {
  const data = await apiRequest<NormalizeUser>(`/api/users/${userId}`);
  return normalizeUserRecord(data);
};

export const changeUserRole = async (userId: string, role: UserRoleValue) => {
  const data = await apiRequest<NormalizeUser>(`/api/users/${userId}/role`, {
    method: "PUT",
    body: { role },
  });
  return normalizeUserRecord(data);
};

export const resetUserPassword = async (userId: string, newPassword: string) => {
  const response = await apiRequest<ApiResponse<string>>(`/api/users/${userId}/reset-password`, {
    method: "PUT",
    body: { newPassword },
  });
  return response.message ?? "Password reset.";
};

export const activateUser = async (userId: string) =>
  apiRequest<void>(`/api/users/activate/${userId}`, { method: "PUT" });

export const deactivateUser = async (userId: string) =>
  apiRequest<void>(`/api/users/deactivate/${userId}`, { method: "DELETE" });

export const deleteUser = async (userId: string) =>
  apiRequest<void>(`/api/users/${userId}`, { method: "DELETE" });

export const requestAffiliation = async (institutionProfileId: string) => {
  const data = await apiRequest<NormalizeUser>("/api/users/affiliation/request", {
    method: "POST",
    body: { institutionProfileId },
  });
  return normalizeUserRecord(data);
};

export const leaveInstitutionAffiliation = async () => {
  const data = await apiRequest<NormalizeUser>("/api/users/affiliation/leave", {
    method: "POST",
  });
  return normalizeUserRecord(data);
};

export const getCurrentUser = async () =>{
  const data = await apiRequest<NormalizeUser>(`/api/users/me`);
  return normalizeUserRecord(data);
}

export const verifyInstitutionUser = async (userId: string, status: InstitutionStatusValue) => {
  const data = await apiRequest<NormalizeUser>(`/api/users/${userId}/verify`, {
    method: "PUT",
    body: { status },
  });
  return normalizeUserRecord(data);
};
