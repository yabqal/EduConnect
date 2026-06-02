import { clearAuthSession } from "../auth/session";
import { getTokenCookie } from "../auth/cookies";

type ApiRequestOptions = Omit<RequestInit, "body"> & {
  body?: BodyInit | Record<string, unknown>;
  token?: string | null;
  skipAuthRedirect?: boolean;
};

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ??
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  "http://localhost:5001";

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

const buildUrl = (path: string) => {
  const normalizedBase = API_BASE_URL.endsWith("/") ? API_BASE_URL.slice(0, -1) : API_BASE_URL;
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${normalizedBase}${normalizedPath}`;
};

const extractErrorMessage = (payload: unknown, fallback: string): string => {
  if (!payload || typeof payload !== "object") return fallback;
  const record = payload as Record<string, unknown>;
  if (typeof record.message === "string" && record.message) return record.message;
  if (record.success === false && typeof record.message === "string") return record.message;
  return fallback;
};

export const apiRequest = async <T>(path: string, options: ApiRequestOptions = {}): Promise<T> => {
  const { body, token, headers, skipAuthRedirect, ...rest } = options;
  const requestHeaders = new Headers(headers);
  const authToken = token ?? getTokenCookie();

  if (authToken) {
    requestHeaders.set("Authorization", `Bearer ${authToken}`);
  }

  let resolvedBody: BodyInit | undefined = body as BodyInit | undefined;

  if (
    body &&
    typeof body === "object" &&
    !(body instanceof FormData) &&
    !(body instanceof Blob)
  ) {
    requestHeaders.set("Content-Type", "application/json");
    resolvedBody = JSON.stringify(body);
  }

  const response = await fetch(buildUrl(path), {
    ...rest,
    headers: requestHeaders,
    body: resolvedBody,
  });

  if (!response.ok) {
    let message = response.statusText;
    try {
      const errorPayload = await response.json();
      message = extractErrorMessage(errorPayload, message);
    } catch {
      try {
        const text = await response.text();
        if (text) message = text;
      } catch {
        /* ignore */
      }
    }

    if (response.status === 401 && !skipAuthRedirect && typeof window !== "undefined") {
      clearAuthSession();
      const next = encodeURIComponent(window.location.pathname);
      window.location.href = `/auth/login?next=${next}`;
    }

    throw new ApiError(message, response.status);
  }

  if (response.status === 204) {
    return null as T;
  }

  const contentType = response.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    return (await response.json()) as T;
  }

  return (await response.text()) as unknown as T;
};

export const getApiBaseUrl = () => API_BASE_URL;
