import { apiRequest, getApiBaseUrl } from "./client";
import type {
  CourseRecord,
  CreateCourseRequest,
  CreateLessonRequest,
  CreateMaterialRequest,
  CreateModuleRequest,
  LessonRecord,
  MaterialRecord,
  ModuleRecord,
  ReorderRequest,
  UpdateCourseRequest,
  UpdateLessonRequest,
  UpdateMaterialRequest,
  UpdateModuleRequest,
} from "./types";

const normCourse = (raw: Record<string, unknown>): CourseRecord => ({
  courseId: String(raw.courseId ?? raw.CourseId ?? raw.id ?? raw.Id ?? ""),
  title: String(raw.title ?? raw.Title ?? ""),
  description: String(raw.description ?? raw.Description ?? ""),
  category: String(raw.category ?? raw.Category ?? ""),
  mode: Number(raw.mode ?? raw.Mode ?? 0) as CourseRecord["mode"],
  price: Number(raw.price ?? raw.Price ?? 0),
  courseStatus: Number(raw.courseStatus ?? raw.CourseStatus ?? 0) as CourseRecord["courseStatus"],
  level: String(raw.level ?? raw.Level ?? ""),
  institutionId: String(raw.institutionId ?? raw.InstitutionId ?? "") || undefined,
  ownerInstructorId: String(raw.ownerInstructorId ?? raw.OwnerInstructorId ?? raw.ownerInstructor ?? raw.OwnerInstructor ?? "") || undefined,
  prerequisiteCourseId: String(raw.prerequisiteCourseId ?? raw.PrerequisiteCourseId ?? "") || undefined,
  createdAt: String(raw.createdAt ?? raw.CreatedAt ?? ""),
  updatedAt: String(raw.updatedAt ?? raw.UpdatedAt ?? ""),
  enrollmentCount: Number(raw.enrollmentCount ?? raw.EnrollmentCount ?? 0),
  thumbnailUrl: (raw.thumbnailUrl ?? raw.ThumbnailUrl ?? null) as string | null | undefined,
});

export const resolveCourseThumbnailUrl = (thumbnailUrl?: string | null) => {
  if (!thumbnailUrl) return null;
  if (thumbnailUrl.startsWith("http://") || thumbnailUrl.startsWith("https://")) return thumbnailUrl;
  const base = getApiBaseUrl().replace(/\/$/, "");
  const path = thumbnailUrl.startsWith("/") ? thumbnailUrl : `/${thumbnailUrl}`;
  return `${base}${path}`;
};

const normModule = (raw: Record<string, unknown>): ModuleRecord => ({
  moduleId: String(raw.moduleId ?? raw.ModuleId ?? ""),
  courseId: String(raw.courseId ?? raw.CourseId ?? ""),
  title: String(raw.title ?? raw.Title ?? ""),
  description: String(raw.description ?? raw.Description ?? ""),
  orderIndex: Number(raw.orderIndex ?? raw.OrderIndex ?? 0),
  moduleStatus: Number(raw.moduleStatus ?? raw.ModuleStatus ?? 0) as ModuleRecord["moduleStatus"],
  createdAt: String(raw.createdAt ?? raw.CreatedAt ?? ""),
  updatedAt: String(raw.updatedAt ?? raw.UpdatedAt ?? ""),
});

const normLesson = (raw: Record<string, unknown>): LessonRecord => ({
  lessonId: String(raw.lessonId ?? raw.LessonId ?? ""),
  moduleId: String(raw.moduleId ?? raw.ModuleId ?? ""),
  title: String(raw.title ?? raw.Title ?? ""),
  orderIndex: Number(raw.orderIndex ?? raw.OrderIndex ?? 0),
  summary: String(raw.summary ?? raw.Summary ?? ""),
  lessonStatus: Number(raw.lessonStatus ?? raw.LessonStatus ?? 0) as LessonRecord["lessonStatus"],
  createdAt: String(raw.createdAt ?? raw.CreatedAt ?? ""),
  updatedAt: String(raw.updatedAt ?? raw.UpdatedAt ?? ""),
});

const normMaterial = (raw: Record<string, unknown>): MaterialRecord => ({
  materialId: String(raw.materialId ?? raw.MaterialId ?? ""),
  lessonId: String(raw.lessonId ?? raw.LessonId ?? ""),
  materialType: Number(raw.materialType ?? raw.MaterialType ?? 0) as MaterialRecord["materialType"],
  description: String(raw.description ?? raw.Description ?? ""),
  textContent: String(raw.textContent ?? raw.TextContent ?? ""),
  contentUrl: String(raw.contentUrl ?? raw.ContentUrl ?? ""),
  fileName: String(raw.fileName ?? raw.FileName ?? ""),
  fileSize: Number(raw.fileSize ?? raw.FileSize ?? 0),
  mimeType: String(raw.mimeType ?? raw.MimeType ?? ""),
  orderIndex: Number(raw.orderIndex ?? raw.OrderIndex ?? 0),
  materialStatus: Number(raw.materialStatus ?? raw.MaterialStatus ?? 0) as MaterialRecord["materialStatus"],
  createdAt: String(raw.createdAt ?? raw.CreatedAt ?? ""),
  updatedAt: String(raw.updatedAt ?? raw.UpdatedAt ?? ""),
});

export type CourseSearchParams = {
  query?: string;
  category?: string;
  mode?: number;
  level?: string;
  ownerInstructorId?: string;
  page?: number;
  pageSize?: number;
};

export type PagedCourses = {
  items: CourseRecord[];
  totalCount: number;
  page: number;
  pageSize: number;
};

export const searchCourses = async (params: CourseSearchParams = {}) => {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== "") qs.set(k, String(v));
  });
  const data = await apiRequest<Record<string, unknown>>(`/api/course/search?${qs}`);
  const items = (data.items ?? data.Items ?? []) as Record<string, unknown>[];
  return {
    items: items.map(normCourse),
    totalCount: Number(data.totalCount ?? data.TotalCount ?? 0),
    page: Number(data.page ?? data.Page ?? 1),
    pageSize: Number(data.pageSize ?? data.PageSize ?? 20),
  } as PagedCourses;
};

export const createCourse = async (payload: CreateCourseRequest & { institutionId?: string; ownerInstructorId?: string }) => {
  const formData = new FormData();
  formData.append("title", payload.title);
  formData.append("description", payload.description);
  formData.append("category", payload.category);
  formData.append("mode", payload.mode.toString());
  formData.append("price", payload.price.toString());
  formData.append("courseStatus", payload.courseStatus.toString());
  if (payload.level) formData.append("level", payload.level);
  if (payload.prerequisiteCourseId) formData.append("prerequisiteCourseId", payload.prerequisiteCourseId);
  if (payload.institutionId) formData.append("institutionId", payload.institutionId);
  if (payload.ownerInstructorId) formData.append("ownerInstructorId", payload.ownerInstructorId);
  if (payload.thumbnail) formData.append("thumbnail", payload.thumbnail);

  return normCourse(
    (await apiRequest<Record<string, unknown>>("/api/course", {
      method: "POST",
      body: formData,
    })) ?? {}
  );
};

export const getCourseById = async (courseId: string) =>
  normCourse((await apiRequest<Record<string, unknown>>(`/api/course/${courseId}`)) ?? {});

export const getCourseByInstructorId = async (instructorId: string) => {
  const data = await apiRequest<Record<string, unknown>[]>(`/api/course/instructor/${instructorId}`);
  return (data ?? []).map(normCourse);
};

export const updateCourse = async (courseId: string, payload: UpdateCourseRequest) =>
  normCourse(
    (await apiRequest<Record<string, unknown>>(`/api/course/update/${courseId}`, {
      method: "PUT",
      body: payload,
    })) ?? {}
  );

export const publishCourse = async (courseId: string) =>
  apiRequest<unknown>(`/api/course/${courseId}/publish`, { method: "PUT" });

export const unpublishCourse = async (courseId: string) =>
  apiRequest<unknown>(`/api/course/${courseId}/unpublish`, { method: "PUT" });

export const uploadCourseThumbnail = async (courseId: string, file: File) => {
  const formData = new FormData();
  formData.append("thumbnail", file);
  return normCourse(
    (await apiRequest<Record<string, unknown>>(`/api/course/${courseId}/thumbnail`, {
      method: "PUT",
      body: formData,
    })) ?? {}
  );
};

export const removeCourseThumbnail = async (courseId: string) => {
  const formData = new FormData();
  formData.append("removeThumbnail", "true");
  return normCourse(
    (await apiRequest<Record<string, unknown>>(`/api/course/${courseId}/thumbnail`, {
      method: "PUT",
      body: formData,
    })) ?? {}
  );
};

export const createModule = async (payload: CreateModuleRequest) =>
  apiRequest<ModuleRecord>("/api/course/module", { method: "POST", body: payload });

export const getCourseModules = async (courseId: string) => {
  const data = await apiRequest<Record<string, unknown>[]>(`/api/course/${courseId}/modules`);
  return (data ?? []).map(normModule);
};

export const updateModule = async (moduleId: string, payload: UpdateModuleRequest) =>
  apiRequest<unknown>(`/api/course/update/module/${moduleId}`, { method: "PUT", body: payload });

export const reorderModules = async (courseId: string, payload: ReorderRequest) =>
  apiRequest<void>(`/api/course/${courseId}/modules/reorder`, { method: "PUT", body: payload });

export const createLesson = async (payload: CreateLessonRequest) =>
  apiRequest<LessonRecord>("/api/course/lesson", { method: "POST", body: payload });

export const getModuleLessons = async (moduleId: string) => {
  const data = await apiRequest<Record<string, unknown>[]>(`/api/course/${moduleId}/lessons`);
  return (data ?? []).map(normLesson);
};

export const updateLesson = async (lessonId: string, payload: UpdateLessonRequest) =>
  apiRequest<unknown>(`/api/course/update/lesson/${lessonId}`, { method: "PUT", body: payload });

export const reorderLessons = async (moduleId: string, payload: ReorderRequest) =>
  apiRequest<void>(`/api/course/module/${moduleId}/lessons/reorder`, { method: "PUT", body: payload });

export const createMaterial = async (payload: FormData) =>
  apiRequest<MaterialRecord>("/api/course/material", { method: "POST", body: payload });

export const getLessonMaterials = async (lessonId: string) => {
  const data = await apiRequest<Record<string, unknown>[]>(`/api/course/${lessonId}/materials`);
  return (data ?? []).map(normMaterial);
};

export const updateMaterial = async (materialId: string, payload: UpdateMaterialRequest) =>
  apiRequest<unknown>(`/api/course/update/material/${materialId}`, { method: "PUT", body: payload });

export const reorderMaterials = async (lessonId: string, payload: ReorderRequest) =>
  apiRequest<void>(`/api/course/lessons/${lessonId}/materials/reorder`, { method: "PUT", body: payload });

export const deleteMaterial = async (materialId: string) =>
  apiRequest<void>(`/api/course/material/${materialId}`, { method: "DELETE" });

export const fetchFeaturedCourses = async () => {
  const data = await apiRequest<Record<string, unknown>[]>(`/api/course/featured`);
  return (data ?? []).map(normCourse);
};

export const addCourseInstructor = async (courseId: string, instructorId: string, role = "Instructor") =>
  apiRequest<unknown>(`/api/course/${courseId}/instructors`, {
    method: "POST",
    body: { instructorId, role },
  });

export const fetchCourseInstructors = async (courseId: string) => {
  const data = await apiRequest<Record<string, unknown>[]>(`/api/course/${courseId}/instructors`);
  return (data ?? []).map((raw) => ({
    instructorId: String(raw.instructorId ?? raw.InstructorId ?? ""),
    fullName: String(raw.fullName ?? raw.FullName ?? ""),
    email: String(raw.email ?? raw.Email ?? ""),
    role: String(raw.role ?? raw.Role ?? ""),
  }));
};

export const removeCourseInstructor = async (courseId: string, instructorId: string) =>
  apiRequest<void>(`/api/course/${courseId}/instructors/${instructorId}`, { method: "DELETE" });

export const buildMaterialFormData = (payload: CreateMaterialRequest) => {
  const formData = new FormData();
  formData.append("lessonId", payload.lessonId);
  formData.append("materialType", payload.materialType.toString());
  formData.append("description", payload.description);
  formData.append("orderIndex", payload.orderIndex.toString());
  if (payload.textContent) formData.append("textContent", payload.textContent);
  if (payload.file) formData.append("file", payload.file);
  return formData;
};
