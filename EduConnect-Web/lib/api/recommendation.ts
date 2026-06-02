import { apiRequest } from "./client";

export type RecommendationRecord = {
  courseId: string;
  title: string;
  description: string;
  category: string;
  price: number;
  mode: string;
  reasonForRecommendation: string;
};

const normalizeRecommendation = (raw: Record<string, unknown>): RecommendationRecord => ({
  courseId: String(raw.courseId ?? raw.CourseId ?? ""),
  title: String(raw.title ?? raw.Title ?? ""),
  description: String(raw.description ?? raw.Description ?? ""),
  category: String(raw.category ?? raw.Category ?? ""),
  price: Number(raw.price ?? raw.Price ?? 0),
  mode: String(raw.mode ?? raw.Mode ?? ""),
  reasonForRecommendation: String(raw.reasonForRecommendation ?? raw.ReasonForRecommendation ?? ""),
});

export const fetchRecommendations = async (topN = 5) => {
  const data = await apiRequest<Record<string, unknown>[]>(`/api/recommendation?topN=${topN}`);
  return (data ?? []).map(normalizeRecommendation);
};

export const fetchRecommendationsForLearner = async (learnerId: string, topN = 5) => {
  const data = await apiRequest<Record<string, unknown>[]>(
    `/api/recommendation/${learnerId}?topN=${topN}`
  );
  return (data ?? []).map(normalizeRecommendation);
};

export const trackRecommendationInteraction = async (payload: {
  courseId?: string;
  category?: string;
  interactionType: string;
}) =>
  apiRequest<{ message: string }>("/api/recommendation/track", {
    method: "POST",
    body: payload,
  });
