import type { AuthRole } from "./session";

const ROLE_CLAIM = "http://schemas.microsoft.com/ws/2008/06/identity/claims/role";

const decodeBase64Url = (value: string) => {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
  try {
    return atob(padded);
  } catch {
    return null;
  }
};

export const parseJwtPayload = (token: string): Record<string, unknown> | null => {
  const segments = token.split(".");
  if (segments.length < 2) return null;
  const decoded = decodeBase64Url(segments[1]);
  if (!decoded) return null;
  try {
    return JSON.parse(decoded) as Record<string, unknown>;
  } catch {
    return null;
  }
};

export const extractRoleFromPayload = (payload: Record<string, unknown>): AuthRole | null => {
  const claim = payload.role ?? payload[ROLE_CLAIM];
  const value = Array.isArray(claim) ? claim[0] : claim;
  if (typeof value !== "string") return null;
  if (value === "Admin" || value === "Instructor" || value === "Learner" || value === "Institution") {
    return value;
  }
  return null;
};

export const getRoleFromToken = (token: string): AuthRole | null => {
  const payload = parseJwtPayload(token);
  if (!payload) return null;
  return extractRoleFromPayload(payload);
};

export const getUserIdFromToken = (token: string): string | null => {
  const payload = parseJwtPayload(token);
  if (!payload) return null;
  const id =
    payload.sub ??
    payload["http://schemas.microsoft.com/ws/2008/06/identity/claims/nameidentifier"];
  return typeof id === "string" ? id : null;
};
