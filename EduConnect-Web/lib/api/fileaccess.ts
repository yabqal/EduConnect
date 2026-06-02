import { apiRequest } from "./client";

export const requestMaterialAccess = async (materialId: string, payload?: Record<string, unknown>) =>
  apiRequest<Record<string, unknown>>(`/api/files/materials/${materialId}/access`, {
    method: "POST",
    body: payload ?? {},
  });

export const requestInstitutionAccess = async (profileId: string, payload?: Record<string, unknown>) =>
  apiRequest<Record<string, unknown>>(`/api/files/institution/${profileId}/access`, {
    method: "POST",
    body: payload ?? {},
  });

export const getAccessByToken = async (token: string) =>
  apiRequest<Record<string, unknown>>(`/api/files/access/${token}`);

export const getAccessByTokenAndAlias = async (token: string, alias: string) =>
  apiRequest<Record<string, unknown>>(`/api/files/access/${token}/${alias}`);

export default {};
