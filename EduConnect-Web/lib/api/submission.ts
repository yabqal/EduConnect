import { apiRequest } from "./client";
import type { SubmissionStatusValue } from "./enums";

export type SubmissionRecord = {
  submissionId: string;
  assessmentId: string;
  learnerId: string;
  learnerName?: string;
  status: SubmissionStatusValue;
  score?: number | null;
  feedback?: string;
  answersJson?: string;
  content?: string;
  fileUrl?: string;
  submittedAt?: string;
  attemptNumber?: number;
};

const normSubmission = (raw: Record<string, unknown>): SubmissionRecord => ({
  submissionId: String(raw.submissionId ?? raw.SubmissionId ?? raw.id ?? ""),
  assessmentId: String(raw.assessmentId ?? raw.AssessmentId ?? ""),
  learnerId: String(raw.learnerId ?? raw.LearnerId ?? ""),
  learnerName: String(raw.learnerName ?? raw.LearnerName ?? "") || undefined,
  status: Number(
    raw.submissionStatus ?? raw.SubmissionStatus ?? raw.status ?? raw.Status ?? 0
  ) as SubmissionStatusValue,
  score: raw.score != null || raw.Score != null ? Number(raw.score ?? raw.Score) : null,
  feedback: String(raw.feedback ?? raw.Feedback ?? ""),
  answersJson: String(raw.answersJson ?? raw.AnswersJson ?? ""),
  content: String(raw.content ?? raw.Content ?? ""),
  fileUrl: String(raw.fileUrl ?? raw.FileUrl ?? "") || undefined,
  submittedAt: String(raw.submittedAt ?? raw.SubmittedAt ?? "") || undefined,
  attemptNumber: Number(raw.attemptNumber ?? raw.AttemptNumber ?? 0) || undefined,
});

export const fetchSubmissionsByAssessment = async (assessmentId: string) => {
  const data = await apiRequest<Record<string, unknown>[]>(`/api/submission/assessment/${assessmentId}`);
  return (data ?? []).map(normSubmission);
};

export const gradeSubmission = async (submissionId: string, score: number, feedback: string) =>
  apiRequest<unknown>(`/api/submission/${submissionId}/grade`, {
    method: "PUT",
    body: { score, feedback },
  });

export const fetchSubmissionById = async (submissionId: string) =>
  normSubmission((await apiRequest<Record<string, unknown>>(`/api/submission/${submissionId}`)) ?? {});

export const fetchSubmissionsByLearner = async () => {
  const data = await apiRequest<Record<string, unknown>[]>(`/api/submission/learner`);
  return (data ?? []).map(normSubmission);
};

export type StartAssessmentResponse = {
  submissionId: string;
  startedAt: string;
  timeLimitMinutes?: number | null;
  attemptNumber: number;
};

export const startAssessment = async (assessmentId: string) => {
  const raw = await apiRequest<Record<string, unknown>>(`/api/submission/start/${assessmentId}`, {
    method: "POST",
  });
  return {
    submissionId: String(raw.submissionId ?? raw.SubmissionId ?? ""),
    startedAt: String(raw.startedAt ?? raw.StartedAt ?? ""),
    timeLimitMinutes:
      raw.timeLimitMinutes != null || raw.TimeLimitMinutes != null
        ? Number(raw.timeLimitMinutes ?? raw.TimeLimitMinutes)
        : null,
    attemptNumber: Number(raw.attemptNumber ?? raw.AttemptNumber ?? 1),
  } as StartAssessmentResponse;
};

/** POST /api/submission/submit — quiz/exam answers keyed by question ID */
export const submitAssessment = async (payload: {
  assessmentId: string;
  answers?: Record<string, string>;
  content?: string;
}) =>
  apiRequest<Record<string, unknown>>(`/api/submission/submit`, {
    method: "POST",
    body: {
      assessmentId: payload.assessmentId,
      answers: payload.answers ?? {},
      content: payload.content ?? "",
    },
  });

/** POST /api/submission/assignment/submit — PDF multipart */
export const submitAssignment = async (payload: {
  assessmentId: string;
  file: File;
  content?: string;
}) => {
  const formData = new FormData();
  formData.append("assessmentId", payload.assessmentId);
  formData.append("file", payload.file);
  if (payload.content) formData.append("content", payload.content);
  return apiRequest<Record<string, unknown>>(`/api/submission/assignment/submit`, {
    method: "POST",
    body: formData,
  });
};

/** POST /api/submission — generic learner submission (multipart) */
export const createSubmission = async (payload: {
  assessmentId: string;
  content?: string;
  fileUrl?: string;
  file?: File;
}) => {
  const formData = new FormData();
  formData.append("assessmentId", payload.assessmentId);
  if (payload.content) formData.append("content", payload.content);
  if (payload.fileUrl) formData.append("fileUrl", payload.fileUrl);
  if (payload.file) formData.append("file", payload.file);
  return apiRequest<Record<string, unknown>>(`/api/submission`, { method: "POST", body: formData });
};
