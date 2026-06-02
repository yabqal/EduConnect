import Cookies from "js-cookie";

export const TOKEN_COOKIE = "educonnect_token";
export const ROLE_COOKIE = "educonnect_role";
export const USER_COOKIE = "educonnect_user";

const cookieOptions = {
  path: "/",
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  expires: 7,
};

export const setTokenCookie = (token: string) => {
  Cookies.set(TOKEN_COOKIE, token, cookieOptions);
};

export const setRoleCookie = (role: string) => {
  Cookies.set(ROLE_COOKIE, role, cookieOptions);
};

export const setUserCookie = (user: { id: string; fullName: string; email: string }) => {
  Cookies.set(USER_COOKIE, JSON.stringify(user), cookieOptions);
};

export const getTokenCookie = () => Cookies.get(TOKEN_COOKIE) ?? null;

export const getRoleCookie = () => Cookies.get(ROLE_COOKIE) ?? null;

export const getUserCookie = (): { id: string; fullName: string; email: string } | null => {
  const raw = Cookies.get(USER_COOKIE);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as { id: string; fullName: string; email: string };
  } catch {
    return null;
  }
};

export const clearAuthCookies = () => {
  Cookies.remove(TOKEN_COOKIE, { path: "/" });
  Cookies.remove(ROLE_COOKIE, { path: "/" });
  Cookies.remove(USER_COOKIE, { path: "/" });
};
