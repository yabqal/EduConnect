import {
  clearAuthCookies,
  getRoleCookie,
  getTokenCookie,
  getUserCookie,
  setRoleCookie,
  setTokenCookie,
  setUserCookie,
} from "./cookies";
import { getRoleFromToken } from "./jwt";

export type AuthUser = {
  id: string;
  fullName: string;
  email: string;
};

export type AuthRole = "Admin" | "Instructor" | "Learner" | "Institution";

export const setAuthSession = (token: string, user: AuthUser) => {
  setTokenCookie(token);
  setUserCookie(user);
  const role = getRoleFromToken(token);
  if (role) setRoleCookie(role);
};

export const getAuthToken = () => getTokenCookie();

export const getAuthUser = (): AuthUser | null => getUserCookie();

export const getAuthRole = (): AuthRole | null => {
  const cached = getRoleCookie();
  if (cached === "Admin" || cached === "Instructor" || cached === "Learner" || cached === "Institution") {
    return cached;
  }
  const token = getAuthToken();
  if (!token) return null;
  const role = getRoleFromToken(token);
  if (role) setRoleCookie(role);
  return role;
};

export const clearAuthSession = () => clearAuthCookies();

export const getDashboardPath = (role: AuthRole | null): string => {
  switch (role) {
    case "Admin":
      return "/admin/dashboard";
    case "Institution":
      return "/institution/dashboard";
    case "Instructor":
      return "/instructor/dashboard";
    case "Learner":
      return "/use-mobile-app";
    default:
      return "/auth/login";
  }
};
