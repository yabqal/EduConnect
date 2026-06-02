import { apiRequest } from "./client";

export type SessionRecord = {
  sessionId: string;
  courseId?: string;
  title: string;
  startTime: string;
  endTime: string;
  meetingUrl: string;
  status?: number;
};

const normSession = (raw: Record<string, unknown>): SessionRecord => ({
  sessionId: String(raw.sessionId ?? raw.SessionId ?? raw.id ?? ""),
  courseId: String(raw.courseId ?? raw.CourseId ?? ""),
  title: String(raw.title ?? raw.Title ?? ""),
  startTime: String(raw.startTime ?? raw.StartTime ?? ""),
  endTime: String(raw.endTime ?? raw.EndTime ?? ""),
  meetingUrl: String(raw.meetingUrl ?? raw.MeetingUrl ?? ""),
  status: Number(raw.status ?? raw.Status ?? 0),
});

export const createSession = async (payload: {
  courseId: string;
  title: string;
  startTime: string;
  endTime: string;
  meetingUrl: string;
}) => apiRequest<unknown>("/api/coursesession", { method: "POST", body: payload });

export const fetchSessionsByCourse = async (courseId: string) => {
  const data = await apiRequest<Record<string, unknown>[]>(`/api/coursesession/${courseId}`);
  return (data ?? []).map(normSession);
};

export const cancelSession = async (sessionId: string) =>
  apiRequest<string>(`/api/coursesession/cancel/${sessionId}`, { method: "DELETE" });

export const completeSession = async (sessionId: string) =>
  apiRequest<unknown>(`/api/coursesession/complete/${sessionId}`, { method: "PUT" });

export const updateSession = async (
  sessionId: string,
  payload: { title: string; startTime: string; endTime: string; meetingUrl: string }
) => apiRequest<unknown>(`/api/coursesession/update/${sessionId}`, { method: "PUT", body: payload });
