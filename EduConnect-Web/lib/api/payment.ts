import { apiRequest } from "./client";

export type PaymentResponseRecord = {
  paymentId: string;
  courseId: string;
  amount: number;
  status: string;
  transactionReference: string;
  enrollmentId?: string | null;
};

export const initiatePayment = async (courseId: string) =>
  apiRequest<{ data?: Record<string, unknown> }>(`/api/payment/initiate`, {
    method: "POST",
    body: { courseId },
  });

export const getPayment = async (paymentId: string) =>
  apiRequest<Record<string, unknown>>(`/api/payment/${paymentId}`);

export const completePayment = async (paymentId: string, outcome: "Success" | "Failed" | "Timeout") =>
  apiRequest<Record<string, unknown>>(`/api/payment/${paymentId}/complete`, {
    method: "POST",
    body: { outcome },
  });

export const refundPayment = async (paymentId: string) =>
  apiRequest<Record<string, unknown>>(`/api/payment/${paymentId}/refund`, {
    method: "POST",
  });
