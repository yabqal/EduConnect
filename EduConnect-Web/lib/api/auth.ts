import { apiRequest } from "./client";
import type { ApiResponse, AuthResponse, LoginRequest, RegisterInstitutionRequest, SignUpRequest, SignUpResponse } from "./types";

export type RegisterInstructorRequest = {
  fullName: string;
  email: string;
  phoneNumber?: string;
  password: string;
  institutionProfileId?: string;
};

export const login = async (request: LoginRequest): Promise<AuthResponse> => {
  const response = await apiRequest<ApiResponse<AuthResponse>>("/api/auth/login", {
    method: "POST",
    body: request,
    skipAuthRedirect: true,
  });

  if (!response.success || !response.data?.token) {
    throw new Error(response.message ?? "Login failed.");
  }

  return response.data;
};

export const signup = async (request: SignUpRequest): Promise<SignUpResponse> => {
  const response = await apiRequest<ApiResponse<SignUpResponse>>("/api/auth/signup", {
    method: "POST",
    body: request,
    skipAuthRedirect: true,
  });

  if (!response.success || !response.data) {
    throw new Error(response.message ?? "Registration failed.");
  }

  return response.data;
};

export const registerInstitution = async (
  request: RegisterInstitutionRequest
): Promise<SignUpResponse> => {
  const response = await apiRequest<ApiResponse<SignUpResponse>>(
    "/api/auth/register/institution",
    { method: "POST", body: request, skipAuthRedirect: true }
  );

  if (!response.success || !response.data) {
    throw new Error(response.message ?? "Registration failed.");
  }

  return response.data;
};

export const registerInstructor = async (
  request: RegisterInstructorRequest
): Promise<SignUpResponse> => {
  const response = await apiRequest<ApiResponse<SignUpResponse>>(
    "/api/auth/register/instructor",
    { method: "POST", body: request, skipAuthRedirect: true }
  );

  if (!response.success || !response.data) {
    throw new Error(response.message ?? "Registration failed.");
  }

  return response.data;
};

export const verifyConfirm = async (email: string, code: string) => {
  const response = await apiRequest<ApiResponse<string>>("/api/auth/verify/confirm", {
    method: "POST",
    body: { email, code },
    skipAuthRedirect: true,
  });

  if (!response.success) {
    throw new Error(response.message ?? "Verification failed.");
  }

  return response.message ?? "Email verified.";
};

export const verifyResend = async (email: string) => {
  const response = await apiRequest<ApiResponse<string>>("/api/auth/verify/resend", {
    method: "POST",
    body: { email },
    skipAuthRedirect: true,
  });

  if (!response.success) {
    throw new Error(response.message ?? "Could not resend code.");
  }

  return response.message ?? "Verification code sent.";
};

export const requestVerification = async (email: string) => {
  const response = await apiRequest<ApiResponse<string>>("/api/auth/verify/request", {
    method: "POST",
    body: { email },
    skipAuthRedirect: true,
  });

  if (!response.success) {
    throw new Error(response.message ?? "Request failed.");
  }

  return response.message ?? "Verification requested.";
};

export const forgotPassword = async (email: string) => {
  const response = await apiRequest<ApiResponse<string>>("/api/auth/forgot-password", {
    method: "POST",
    body: { email },
    skipAuthRedirect: true,
  });

  if (!response.success) {
    throw new Error(response.message ?? "Request failed.");
  }

  return response.message ?? "Check your email for reset instructions.";
};

export const resetPassword = async (email: string, token: string, newPassword: string) => {
  const response = await apiRequest<ApiResponse<string>>("/api/auth/reset-password", {
    method: "POST",
    body: { email, token, newPassword },
    skipAuthRedirect: true,
  });

  if (!response.success) {
    throw new Error(response.message ?? "Reset failed.");
  }

  return response.message ?? "Password reset successful.";
};
