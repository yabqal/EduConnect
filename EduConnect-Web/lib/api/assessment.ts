import { apiRequest } from "./client";
import { QuestionType } from "./enums";
import type { AssessmentStatusValue, AssessmentTypeValue, QuestionTypeValue } from "./enums";

const parseQuestionOptions = (raw: Record<string, unknown>): string[] => {
  if (Array.isArray(raw.options)) return (raw.options as unknown[]).map(String);
  if (Array.isArray(raw.Options)) return (raw.Options as unknown[]).map(String);
  const optionsJson = raw.optionsJson ?? raw.OptionsJson;
  if (typeof optionsJson === "string" && optionsJson.trim()) {
    try {
      const parsed = JSON.parse(optionsJson) as unknown;
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  }
  return [];
};

export type QuestionRecord = {
  questionId?: string;
  text: string;
  questionType: QuestionTypeValue;
  options: string[];
  correctAnswer: string;
  points: number;
  orderIndex: number;
};

export type AssessmentRecord = {
  assessmentId: string;
  courseId: string;
  courseTitle?: string;
  lessonId?: string | null;
  title: string;
  description: string;
  assessmentType: AssessmentTypeValue;
  assessmentStatus: AssessmentStatusValue;
  autoGrade: boolean;
  maxScore: number;
  passingScore: number;
  dueDate?: string | null;
  isScheduled?: boolean;
  hasDeadline?: boolean;
  timeLimitMinutes?: number | null;
  maxAttempts: number;
};

const normAssessment = (raw: Record<string, unknown>): AssessmentRecord => ({
  assessmentId: String(raw.assessmentId ?? raw.AssessmentId ?? raw.id ?? raw.Id ?? ""),
  courseId: String(raw.courseId ?? raw.CourseId ?? ""),
  courseTitle: raw.courseTitle != null || raw.CourseTitle != null
    ? String(raw.courseTitle ?? raw.CourseTitle)
    : undefined,
  lessonId: (raw.lessonId ?? raw.LessonId) as string | null | undefined,
  title: String(raw.title ?? raw.Title ?? ""),
  description: String(raw.description ?? raw.Description ?? ""),
  assessmentType: Number(raw.assessmentType ?? raw.AssessmentType ?? 0) as AssessmentTypeValue,
  assessmentStatus: Number(raw.assessmentStatus ?? raw.AssessmentStatus ?? 0) as AssessmentStatusValue,
  autoGrade: Boolean(raw.autoGrade ?? raw.AutoGrade ?? false),
  maxScore: Number(raw.maxScore ?? raw.MaxScore ?? 100),
  passingScore: Number(raw.passingScore ?? raw.PassingScore ?? 50),
  dueDate: (raw.dueDate ?? raw.DueDate) as string | null | undefined,
  isScheduled: Boolean(raw.isScheduled ?? raw.IsScheduled ?? false),
  hasDeadline: Boolean(raw.hasDeadline ?? raw.HasDeadline ?? false),
  timeLimitMinutes: Number(raw.timeLimitMinutes ?? raw.TimeLimitMinutes ?? 0) || null,
  maxAttempts: Number(raw.maxAttempts ?? raw.MaxAttempts ?? 3),
});

export type CreateAssessmentPayload = {
  courseId: string;
  lessonId?: string;
  title: string;
  description?: string;
  assessmentType: AssessmentTypeValue;
  assessmentStatus: AssessmentStatusValue;
  autoGrade: boolean;
  maxScore: number;
  passingScore: number;
  dueDate?: string | null;
  isScheduled?: boolean;
  hasDeadline?: boolean;
  timeLimitMinutes?: number | null;
  maxAttempts: number;
  questions: QuestionRecord[];
};

export type UpdateAssessmentPayload = {
  title?: string;
  description?: string;
  assessmentType?: AssessmentTypeValue;
  assessmentStatus?: AssessmentStatusValue;
  autoGrade?: boolean;
  maxScore?: number;
  passingScore?: number;
  dueDate?: string | null;
  isScheduled?: boolean;
  hasDeadline?: boolean;
  timeLimitMinutes?: number | null;
  maxAttempts?: number;
  questions?: QuestionRecord[];
};

export const fetchAllAssessments = async () => {
  const data = await apiRequest<Record<string, unknown>[]>("/api/assessment");
  return (data ?? []).map(normAssessment);
};

export const fetchAssessmentsByCourse = async (courseId: string) => {
  const data = await apiRequest<Record<string, unknown>[]>(`/api/assessment/course/${courseId}`);
  return (data ?? []).map(normAssessment);
};

export const fetchAssessment = async (id: string) =>
  normAssessment((await apiRequest<Record<string, unknown>>(`/api/assessment/${id}`)) ?? {});

export const fetchAssessmentQuestions = async (id: string) => {
  const data = await apiRequest<Record<string, unknown>[]>(`/api/assessment/${id}/questions`);
  return (data ?? []).map((raw) => ({
    questionId: String(raw.questionId ?? raw.QuestionId ?? raw.id ?? ""),
    text: String(raw.text ?? raw.Text ?? ""),
    questionType: Number(raw.questionType ?? raw.QuestionType ?? 0) as QuestionTypeValue,
    options: parseQuestionOptions(raw),
    correctAnswer: String(raw.correctAnswer ?? raw.CorrectAnswer ?? ""),
    points: Number(raw.points ?? raw.Points ?? 1),
    orderIndex: Number(raw.orderIndex ?? raw.OrderIndex ?? 0),
  }));
};

export const normalizeQuestionsForPayload = (questions: QuestionRecord[]) =>
  questions
    .map((question, index) => ({
      ...question,
      options:
        question.questionType === QuestionType.MultipleChoice
          ? question.options.filter(Boolean)
          : [],
      orderIndex: index,
    }))
    .filter((question) => question.text.trim().length > 0);

export const createAssessment = async (payload: CreateAssessmentPayload) =>
  normAssessment((await apiRequest<Record<string, unknown>>("/api/assessment", { method: "POST", body: payload })) ?? {});

export const updateAssessment = async (id: string, payload: UpdateAssessmentPayload) =>
  normAssessment(
    (await apiRequest<Record<string, unknown>>(`/api/assessment/${id}`, { method: "PUT", body: payload })) ?? {}
  );

export const deleteAssessment = async (id: string) =>
  apiRequest<void>(`/api/assessment/${id}`, { method: "DELETE" });
