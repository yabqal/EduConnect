import { apiRequest } from "./client";

export type LessonProgressRecord = {
  lessonId: string;
  isCompleted: boolean;
  completedAt?: string | null;
  lastAccessedAt?: string;
};

export type AssessmentProgressRecord = {
  assessmentId: string;
  title: string;
  bestScore?: number | null;
  passed: boolean;
  status: string;
};

export type CourseProgressRecord = {
  courseId: string;
  totalLessons: number;
  completedLessons: number;
  percentageComplete: number;
  lessons: LessonProgressRecord[];
  assessments: AssessmentProgressRecord[];
};

export const getCourseProgress = async (courseId: string) =>
  apiRequest<CourseProgressRecord>(`/api/progress/${courseId}`);

export const markLessonComplete = async (payload: { lessonId: string; courseId: string }) =>
  apiRequest<Record<string, unknown>>(`/api/progress/complete`, { method: "POST", body: payload });
