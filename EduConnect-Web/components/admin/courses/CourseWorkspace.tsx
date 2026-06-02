"use client";

import { useEffect, useMemo, useState } from "react";

import {
  COURSE_STATUS_LABELS,
  LESSON_STATUS_LABELS,
  MATERIAL_STATUS_LABELS,
  MATERIAL_TYPE_LABELS,
  MODE_LABELS,
  MODULE_STATUS_LABELS,
  type CourseRecord,
  type CourseStatus,
  type CreateCourseRequest,
  type CreateLessonRequest,
  type CreateMaterialRequest,
  type CreateModuleRequest,
  type LessonRecord,
  type LessonStatus,
  type MaterialRecord,
  type MaterialStatus,
  type MaterialType,
  type Mode,
  type ModuleRecord,
  type ModuleStatus,
  type UpdateCourseRequest,
  type UpdateLessonRequest,
  type UpdateMaterialRequest,
  type UpdateModuleRequest,
} from "../../../lib/api/types";
import {
  buildMaterialFormData,
  createCourse,
  createLesson,
  createMaterial,
  createModule,
  getCourseById,
  getCourseModules,
  getLessonMaterials,
  getModuleLessons,
  reorderLessons,
  reorderMaterials,
  reorderModules,
  updateCourse,
  updateLesson,
  updateMaterial,
  updateModule,
} from "../../../lib/api/courses";
import { getAuthToken } from "../../../lib/auth/session";

const inputClassName =
  "w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-blue-100";

const toNumber = (value: unknown, fallback: number) => {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : fallback;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

type NormalizeCourse = CourseRecord & {
  CourseId?: string;
  Title?: string;
  Description?: string;
  Category?: string;
  Mode?: Mode;
  Price?: number;
  CourseStatus?: CourseStatus;
  CreatedAt?: string;
  UpdatedAt?: string;
  EnrollmentCount?: number;
};

type NormalizeModule = ModuleRecord & {
  ModuleId?: string;
  CourseId?: string;
  Title?: string;
  Description?: string;
  OrderIndex?: number;
  ModuleStatus?: ModuleStatus;
  CreatedAt?: string;
  UpdatedAt?: string;
};

type NormalizeLesson = LessonRecord & {
  LessonId?: string;
  ModuleId?: string;
  Title?: string;
  OrderIndex?: number;
  Summary?: string;
  LessonStatus?: LessonStatus;
  CreatedAt?: string;
  UpdatedAt?: string;
};

type NormalizeMaterial = MaterialRecord & {
  MaterialId?: string;
  LessonId?: string;
  MaterialType?: MaterialType;
  Description?: string;
  TextContent?: string;
  ContentUrl?: string;
  FileName?: string;
  FileSize?: number;
  MimeType?: string;
  OrderIndex?: number;
  MaterialStatus?: MaterialStatus;
  CreatedAt?: string;
  UpdatedAt?: string;
};

const normalizeCourse = (raw: NormalizeCourse): CourseRecord => ({
  courseId: raw.courseId ?? raw.CourseId ?? "",
  title: raw.title ?? raw.Title ?? "",
  description: raw.description ?? raw.Description ?? "",
  category: raw.category ?? raw.Category ?? "",
  mode: toNumber(raw.mode ?? raw.Mode, 0) as Mode,
  price: toNumber(raw.price ?? raw.Price, 0),
  courseStatus: toNumber(raw.courseStatus ?? raw.CourseStatus, 0) as CourseStatus,
  createdAt: raw.createdAt ?? raw.CreatedAt,
  updatedAt: raw.updatedAt ?? raw.UpdatedAt,
  enrollmentCount: raw.enrollmentCount ?? raw.EnrollmentCount,
});

const normalizeModule = (raw: NormalizeModule): ModuleRecord => ({
  moduleId: raw.moduleId ?? raw.ModuleId ?? "",
  courseId: raw.courseId ?? raw.CourseId ?? "",
  title: raw.title ?? raw.Title ?? "",
  description: raw.description ?? raw.Description ?? "",
  orderIndex: toNumber(raw.orderIndex ?? raw.OrderIndex, 0),
  moduleStatus: toNumber(raw.moduleStatus ?? raw.ModuleStatus, 0) as ModuleStatus,
  createdAt: raw.createdAt ?? raw.CreatedAt,
  updatedAt: raw.updatedAt ?? raw.UpdatedAt,
});

const normalizeLesson = (raw: NormalizeLesson): LessonRecord => ({
  lessonId: raw.lessonId ?? raw.LessonId ?? "",
  moduleId: raw.moduleId ?? raw.ModuleId ?? "",
  title: raw.title ?? raw.Title ?? "",
  orderIndex: toNumber(raw.orderIndex ?? raw.OrderIndex, 0),
  summary: raw.summary ?? raw.Summary ?? "",
  lessonStatus: toNumber(raw.lessonStatus ?? raw.LessonStatus, 0) as LessonStatus,
  createdAt: raw.createdAt ?? raw.CreatedAt,
  updatedAt: raw.updatedAt ?? raw.UpdatedAt,
});

const normalizeMaterial = (raw: NormalizeMaterial): MaterialRecord => ({
  materialId: raw.materialId ?? raw.MaterialId ?? "",
  lessonId: raw.lessonId ?? raw.LessonId ?? "",
  materialType: toNumber(raw.materialType ?? raw.MaterialType, 0) as MaterialType,
  description: raw.description ?? raw.Description ?? "",
  textContent: raw.textContent ?? raw.TextContent ?? "",
  contentUrl: raw.contentUrl ?? raw.ContentUrl ?? "",
  fileName: raw.fileName ?? raw.FileName ?? "",
  fileSize: raw.fileSize ?? raw.FileSize ?? 0,
  mimeType: raw.mimeType ?? raw.MimeType ?? "",
  orderIndex: toNumber(raw.orderIndex ?? raw.OrderIndex, 0),
  materialStatus: toNumber(raw.materialStatus ?? raw.MaterialStatus, 0) as MaterialStatus,
  createdAt: raw.createdAt ?? raw.CreatedAt,
  updatedAt: raw.updatedAt ?? raw.UpdatedAt,
});

const buildOrderValue = (ids: string[]) => ids.join(", ");

const parseOrderIds = (value: string) =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

type CourseWorkspaceProps = {
  initialCourseId?: string;
  hideCreateCourse?: boolean;
};

export default function CourseWorkspace({ initialCourseId, hideCreateCourse }: CourseWorkspaceProps = {}) {
  const [courseIdInput, setCourseIdInput] = useState(initialCourseId ?? "");
  const [course, setCourse] = useState<CourseRecord | null>(null);
  const [courseDraft, setCourseDraft] = useState<CreateCourseRequest>({
    title: "",
    description: "",
    category: "",
    mode: 0,
    price: 0,
    courseStatus: 0,
  });
  const [courseEdit, setCourseEdit] = useState<UpdateCourseRequest>({});

  const [modules, setModules] = useState<ModuleRecord[]>([]);
  const [activeModuleId, setActiveModuleId] = useState("");
  const [moduleDraft, setModuleDraft] = useState<CreateModuleRequest>({
    courseId: "",
    title: "",
    description: "",
    orderIndex: 0,
    moduleStatus: 0,
  });
  const [moduleEdit, setModuleEdit] = useState<UpdateModuleRequest>({});
  const [moduleOrder, setModuleOrder] = useState("");

  const [lessons, setLessons] = useState<LessonRecord[]>([]);
  const [activeLessonId, setActiveLessonId] = useState("");
  const [lessonDraft, setLessonDraft] = useState<CreateLessonRequest>({
    moduleId: "",
    title: "",
    orderIndex: 0,
    summary: "",
    lessonStatus: 0,
  });
  const [lessonEdit, setLessonEdit] = useState<UpdateLessonRequest>({});
  const [lessonOrder, setLessonOrder] = useState("");

  const [materials, setMaterials] = useState<MaterialRecord[]>([]);
  const [activeMaterialId, setActiveMaterialId] = useState("");
  const [materialDraft, setMaterialDraft] = useState<CreateMaterialRequest>({
    lessonId: "",
    materialType: 0,
    description: "",
    textContent: "",
    file: null,
    orderIndex: 0,
  });
  const [materialEdit, setMaterialEdit] = useState<UpdateMaterialRequest>({});
  const [materialOrder, setMaterialOrder] = useState("");

  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const clearNotice = () => {
    setError(null);
    setSuccess(null);
  };

  const getToken = () => {
    const token = getAuthToken();
    if (!token) {
      throw new Error("Missing session token.");
    }
    return token;
  };

  const loadCourse = async (courseId: string) => {
    setIsBusy(true);
    clearNotice();

    try {
      getToken();
      const response = await getCourseById(courseId);
      const normalized = normalizeCourse(response);
      setCourse(normalized);
      setCourseEdit({
        title: normalized.title,
        description: normalized.description,
        category: normalized.category,
        mode: normalized.mode,
        price: normalized.price,
        courseStatus: normalized.courseStatus,
      });
      setCourseIdInput(normalized.courseId);
      setSuccess("Course loaded.");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to load course.";
      setError(message);
    } finally {
      setIsBusy(false);
    }
  };

  const loadModules = async (courseId: string) => {
    try {
      getToken();
      const response = await getCourseModules(courseId);
      const normalized = response.map((item) => normalizeModule(item));
      setModules(normalized);
      setModuleOrder(buildOrderValue(normalized.map((item) => item.moduleId)));

      if (!normalized.find((item) => item.moduleId === activeModuleId)) {
        setActiveModuleId(normalized[0]?.moduleId ?? "");
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to load modules.";
      setError(message);
    }
  };

  const loadLessons = async (moduleId: string) => {
    try {
      getToken();
      const response = await getModuleLessons(moduleId);
      const normalized = response.map((item) => normalizeLesson(item));
      setLessons(normalized);
      setLessonOrder(buildOrderValue(normalized.map((item) => item.lessonId)));

      if (!normalized.find((item) => item.lessonId === activeLessonId)) {
        setActiveLessonId(normalized[0]?.lessonId ?? "");
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to load lessons.";
      setError(message);
    }
  };

  const loadMaterials = async (lessonId: string) => {
    try {
      getToken();
      const response = await getLessonMaterials(lessonId);
      const normalized = response.map((item) => normalizeMaterial(item));
      setMaterials(normalized);
      setMaterialOrder(buildOrderValue(normalized.map((item) => item.materialId)));

      if (!normalized.find((item) => item.materialId === activeMaterialId)) {
        setActiveMaterialId(normalized[0]?.materialId ?? "");
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to load materials.";
      setError(message);
    }
  };

  useEffect(() => {
    if (course?.courseId) {
      loadModules(course.courseId);
    } else {
      setModules([]);
      setLessons([]);
      setMaterials([]);
      setActiveModuleId("");
      setActiveLessonId("");
      setActiveMaterialId("");
    }
  }, [course?.courseId]);

  useEffect(() => {
    if (!activeModuleId) {
      setLessons([]);
      setActiveLessonId("");
      return;
    }

    loadLessons(activeModuleId);
  }, [activeModuleId]);

  useEffect(() => {
    if (!activeLessonId) {
      setMaterials([]);
      setActiveMaterialId("");
      return;
    }

    loadMaterials(activeLessonId);
  }, [activeLessonId]);

  useEffect(() => {
    const selected = modules.find((item) => item.moduleId === activeModuleId);
    if (!selected) {
      setModuleEdit({});
      return;
    }

    setModuleEdit({
      title: selected.title,
      description: selected.description,
      orderIndex: selected.orderIndex,
      moduleStatus: selected.moduleStatus,
    });
  }, [modules, activeModuleId]);

  useEffect(() => {
    const selected = lessons.find((item) => item.lessonId === activeLessonId);
    if (!selected) {
      setLessonEdit({});
      return;
    }

    setLessonEdit({
      title: selected.title,
      summary: selected.summary,
      orderIndex: selected.orderIndex,
      lessonStatus: selected.lessonStatus,
    });
  }, [lessons, activeLessonId]);

  useEffect(() => {
    const selected = materials.find((item) => item.materialId === activeMaterialId);
    if (!selected) {
      setMaterialEdit({});
      return;
    }

    setMaterialEdit({
      description: selected.description,
      orderIndex: selected.orderIndex,
      materialStatus: selected.materialStatus,
      textContent: selected.textContent,
    });
  }, [materials, activeMaterialId]);

  useEffect(() => {
    if (initialCourseId) {
      loadCourse(initialCourseId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialCourseId]);

  const handleCreateCourse = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsBusy(true);
    clearNotice();

    try {
      const created = await createCourse(courseDraft);
      const normalized = normalizeCourse(created);
      setCourse(normalized);
      setCourseEdit({
        title: normalized.title,
        description: normalized.description,
        category: normalized.category,
        mode: normalized.mode,
        price: normalized.price,
        courseStatus: normalized.courseStatus,
      });
      setCourseDraft({
        title: "",
        description: "",
        category: "",
        mode: 0,
        price: 0,
        courseStatus: 0,
      });
      setCourseIdInput(normalized.courseId);
      setSuccess("Course created.");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to create course.";
      setError(message);
    } finally {
      setIsBusy(false);
    }
  };

  const handleUpdateCourse = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!course?.courseId) {
      setError("Load a course first.");
      return;
    }

    setIsBusy(true);
    clearNotice();

    try {
      getToken();
      const updated = await updateCourse(course.courseId, courseEdit);
      const normalized = normalizeCourse(updated);
      setCourse(normalized);
      setSuccess("Course updated.");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to update course.";
      setError(message);
    } finally {
      setIsBusy(false);
    }
  };

  const handleCreateModule = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!course?.courseId) {
      setError("Load a course first.");
      return;
    }

    setIsBusy(true);
    clearNotice();

    try {
      getToken();
      await createModule({
        ...moduleDraft,
        courseId: course.courseId,
      });
      setModuleDraft({
        courseId: course.courseId,
        title: "",
        description: "",
        orderIndex: modules.length,
        moduleStatus: 0,
      });
      await loadModules(course.courseId);
      setSuccess("Module created.");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to create module.";
      setError(message);
    } finally {
      setIsBusy(false);
    }
  };

  const handleUpdateModule = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activeModuleId) {
      setError("Select a module first.");
      return;
    }

    setIsBusy(true);
    clearNotice();

    try {
      getToken();
      await updateModule(activeModuleId, moduleEdit);
      if (course?.courseId) {
        await loadModules(course.courseId);
      }
      setSuccess("Module updated.");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to update module.";
      setError(message);
    } finally {
      setIsBusy(false);
    }
  };

  const handleReorderModules = async () => {
    if (!course?.courseId) {
      setError("Load a course first.");
      return;
    }

    const orderedIds = parseOrderIds(moduleOrder);
    if (!orderedIds.length) {
      setError("Provide module IDs in order.");
      return;
    }

    setIsBusy(true);
    clearNotice();

    try {
      getToken();
      await reorderModules(course.courseId, { orderedIds });
      await loadModules(course.courseId);
      setSuccess("Modules reordered.");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to reorder modules.";
      setError(message);
    } finally {
      setIsBusy(false);
    }
  };

  const handleCreateLesson = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activeModuleId) {
      setError("Select a module first.");
      return;
    }

    setIsBusy(true);
    clearNotice();

    try {
      getToken();
      await createLesson({
        ...lessonDraft,
        moduleId: activeModuleId,
      });
      setLessonDraft({
        moduleId: activeModuleId,
        title: "",
        orderIndex: lessons.length,
        summary: "",
        lessonStatus: 0,
      });
      await loadLessons(activeModuleId);
      setSuccess("Lesson created.");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to create lesson.";
      setError(message);
    } finally {
      setIsBusy(false);
    }
  };

  const handleUpdateLesson = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activeLessonId) {
      setError("Select a lesson first.");
      return;
    }

    setIsBusy(true);
    clearNotice();

    try {
      getToken();
      await updateLesson(activeLessonId, lessonEdit);
      await loadLessons(activeModuleId);
      setSuccess("Lesson updated.");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to update lesson.";
      setError(message);
    } finally {
      setIsBusy(false);
    }
  };

  const handleReorderLessons = async () => {
    if (!activeModuleId) {
      setError("Select a module first.");
      return;
    }

    const orderedIds = parseOrderIds(lessonOrder);
    if (!orderedIds.length) {
      setError("Provide lesson IDs in order.");
      return;
    }

    setIsBusy(true);
    clearNotice();

    try {
      getToken();
      await reorderLessons(activeModuleId, { orderedIds });
      await loadLessons(activeModuleId);
      setSuccess("Lessons reordered.");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to reorder lessons.";
      setError(message);
    } finally {
      setIsBusy(false);
    }
  };

  const handleCreateMaterial = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activeLessonId) {
      setError("Select a lesson first.");
      return;
    }

    if (materialDraft.materialType !== 0 && !materialDraft.file) {
      setError("Upload a file for non-article materials.");
      return;
    }

    setIsBusy(true);
    clearNotice();

    try {
      getToken();
      const formData = buildMaterialFormData({
        ...materialDraft,
        lessonId: activeLessonId,
      });
      await createMaterial(formData);
      setMaterialDraft({
        lessonId: activeLessonId,
        materialType: 0,
        description: "",
        textContent: "",
        file: null,
        orderIndex: materials.length,
      });
      await loadMaterials(activeLessonId);
      setSuccess("Material created.");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to create material.";
      setError(message);
    } finally {
      setIsBusy(false);
    }
  };

  const handleUpdateMaterial = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activeMaterialId) {
      setError("Select a material first.");
      return;
    }

    setIsBusy(true);
    clearNotice();

    try {
      getToken();
      await updateMaterial(activeMaterialId, materialEdit);
      await loadMaterials(activeLessonId);
      setSuccess("Material updated.");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to update material.";
      setError(message);
    } finally {
      setIsBusy(false);
    }
  };

  const handleReorderMaterials = async () => {
    if (!activeLessonId) {
      setError("Select a lesson first.");
      return;
    }

    const orderedIds = parseOrderIds(materialOrder);
    if (!orderedIds.length) {
      setError("Provide material IDs in order.");
      return;
    }

    setIsBusy(true);
    clearNotice();

    try {
      getToken();
      await reorderMaterials(activeLessonId, { orderedIds });
      await loadMaterials(activeLessonId);
      setSuccess("Materials reordered.");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to reorder materials.";
      setError(message);
    } finally {
      setIsBusy(false);
    }
  };

  const selectedModule = useMemo(
    () => modules.find((item) => item.moduleId === activeModuleId) ?? null,
    [modules, activeModuleId]
  );

  const selectedLesson = useMemo(
    () => lessons.find((item) => item.lessonId === activeLessonId) ?? null,
    [lessons, activeLessonId]
  );

  const selectedMaterial = useMemo(
    () => materials.find((item) => item.materialId === activeMaterialId) ?? null,
    [materials, activeMaterialId]
  );

  return (
    <div className="space-y-6">
      <div className="soft-panel p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
          Course operations
        </p>
        <h2 className="mt-2 text-2xl font-semibold text-slate-950">Course builder</h2>
        <p className="mt-2 text-sm text-slate-600">
          Create, update, and organize courses with modules, lessons, and materials.
        </p>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.1fr,0.9fr]">
          {!hideCreateCourse ? (
          <div className="space-y-4 rounded-lg border border-slate-200 bg-white p-4">
            <h3 className="text-base font-semibold text-slate-900">Create a new course</h3>
            <form onSubmit={handleCreateCourse} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-900">Title</label>
                  <input
                    value={courseDraft.title}
                    onChange={(event) =>
                      setCourseDraft((prev) => ({ ...prev, title: event.target.value }))
                    }
                    className={inputClassName}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-900">Category</label>
                  <input
                    value={courseDraft.category}
                    onChange={(event) =>
                      setCourseDraft((prev) => ({ ...prev, category: event.target.value }))
                    }
                    className={inputClassName}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-900">Description</label>
                <textarea
                  value={courseDraft.description}
                  onChange={(event) =>
                    setCourseDraft((prev) => ({ ...prev, description: event.target.value }))
                  }
                  className={`${inputClassName} min-h-[96px]`}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-900">Mode</label>
                  <select
                    value={courseDraft.mode}
                    onChange={(event) =>
                      setCourseDraft((prev) => ({
                        ...prev,
                        mode: Number(event.target.value) as Mode,
                      }))
                    }
                    className={inputClassName}
                  >
                    {MODE_LABELS.map((label, index) => (
                      <option key={label} value={index}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-900">Price</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={courseDraft.price}
                    onChange={(event) =>
                      setCourseDraft((prev) => ({
                        ...prev,
                        price: toNumber(event.target.value, 0),
                      }))
                    }
                    className={inputClassName}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-900">Status</label>
                  <select
                    value={courseDraft.courseStatus}
                    onChange={(event) =>
                      setCourseDraft((prev) => ({
                        ...prev,
                        courseStatus: Number(event.target.value) as CourseStatus,
                      }))
                    }
                    className={inputClassName}
                  >
                    {COURSE_STATUS_LABELS.map((label, index) => (
                      <option key={label} value={index}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <button
                type="submit"
                className="cta-primary"
                disabled={isBusy}
              >
                Create course
              </button>
            </form>
          </div>
          ) : null}

          {!initialCourseId ? (
          <div className="space-y-4 rounded-lg border border-slate-200 bg-white p-4">
            <h3 className="text-base font-semibold text-slate-900">Load existing course</h3>
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-900">Course ID</label>
              <input
                value={courseIdInput}
                onChange={(event) => setCourseIdInput(event.target.value)}
                className={inputClassName}
                placeholder="UUID"
              />
            </div>
            <button
              type="button"
              onClick={() => loadCourse(courseIdInput)}
              className="rounded-md border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:text-brand-blue"
              disabled={isBusy || !courseIdInput}
            >
              Load course
            </button>

            {course ? (
              <div className="rounded-md border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
                <div className="font-semibold text-slate-900">{course.title}</div>
                <div className="text-xs text-slate-500">{course.courseId}</div>
                <div className="mt-2">{course.description || "No description"}</div>
              </div>
            ) : null}

            {course ? (
              <form onSubmit={handleUpdateCourse} className="space-y-4">
                <h4 className="text-sm font-semibold text-slate-900">Update course</h4>
                <div className="grid gap-4 sm:grid-cols-2">
                  <input
                    value={courseEdit.title ?? ""}
                    onChange={(event) =>
                      setCourseEdit((prev) => ({ ...prev, title: event.target.value }))
                    }
                    className={inputClassName}
                    placeholder="Title"
                  />
                  <input
                    value={courseEdit.category ?? ""}
                    onChange={(event) =>
                      setCourseEdit((prev) => ({ ...prev, category: event.target.value }))
                    }
                    className={inputClassName}
                    placeholder="Category"
                  />
                </div>
                <textarea
                  value={courseEdit.description ?? ""}
                  onChange={(event) =>
                    setCourseEdit((prev) => ({ ...prev, description: event.target.value }))
                  }
                  className={`${inputClassName} min-h-[80px]`}
                  placeholder="Description"
                />
                <div className="grid gap-4 sm:grid-cols-3">
                  <select
                    value={courseEdit.mode ?? 0}
                    onChange={(event) =>
                      setCourseEdit((prev) => ({
                        ...prev,
                        mode: Number(event.target.value) as Mode,
                      }))
                    }
                    className={inputClassName}
                  >
                    {MODE_LABELS.map((label, index) => (
                      <option key={label} value={index}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={courseEdit.price ?? 0}
                    onChange={(event) =>
                      setCourseEdit((prev) => ({
                        ...prev,
                        price: toNumber(event.target.value, 0),
                      }))
                    }
                    className={inputClassName}
                  />
                  <select
                    value={courseEdit.courseStatus ?? 0}
                    onChange={(event) =>
                      setCourseEdit((prev) => ({
                        ...prev,
                        courseStatus: Number(event.target.value) as CourseStatus,
                      }))
                    }
                    className={inputClassName}
                  >
                    {COURSE_STATUS_LABELS.map((label, index) => (
                      <option key={label} value={index}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  className="rounded-md border border-brand-blue px-4 py-2 text-sm font-semibold text-brand-blue transition hover:bg-blue-50"
                  disabled={isBusy}
                >
                  Save updates
                </button>
              </form>
            ) : null}
          </div>
          ) : null}
        </div>
      </div>

      {error ? (
        <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      ) : null}

      {success ? (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {success}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="soft-panel p-6">
          <h3 className="text-lg font-semibold text-slate-950">Modules</h3>
          <p className="mt-2 text-sm text-slate-600">Attach structured sections to your course.</p>

          <div className="mt-4 space-y-2">
            {modules.length === 0 ? (
              <p className="text-sm text-slate-500">No modules yet.</p>
            ) : (
              modules.map((item) => (
                <button
                  key={item.moduleId}
                  type="button"
                  onClick={() => setActiveModuleId(item.moduleId)}
                  className={`flex w-full items-start justify-between rounded-md border px-3 py-2 text-left text-sm transition ${
                    activeModuleId === item.moduleId
                      ? "border-brand-blue bg-blue-50 text-brand-blue"
                      : "border-slate-200 bg-white text-slate-700 hover:border-blue-200"
                  }`}
                >
                  <span>
                    <span className="block font-semibold text-slate-900">{item.title}</span>
                    <span className="text-xs text-slate-500">Order {item.orderIndex}</span>
                  </span>
                  <span className="text-xs text-slate-400">
                    {MODULE_STATUS_LABELS[item.moduleStatus]}
                  </span>
                </button>
              ))
            )}
          </div>

          <form onSubmit={handleCreateModule} className="mt-6 space-y-3">
            <h4 className="text-sm font-semibold text-slate-900">Create module</h4>
            <input
              value={moduleDraft.title}
              onChange={(event) =>
                setModuleDraft((prev) => ({ ...prev, title: event.target.value }))
              }
              className={inputClassName}
              placeholder="Module title"
            />
            <textarea
              value={moduleDraft.description}
              onChange={(event) =>
                setModuleDraft((prev) => ({ ...prev, description: event.target.value }))
              }
              className={`${inputClassName} min-h-[72px]`}
              placeholder="Module description"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                min="0"
                value={moduleDraft.orderIndex}
                onChange={(event) =>
                  setModuleDraft((prev) => ({
                    ...prev,
                    orderIndex: toNumber(event.target.value, 0),
                  }))
                }
                className={inputClassName}
                placeholder="Order"
              />
              <select
                value={moduleDraft.moduleStatus}
                onChange={(event) =>
                  setModuleDraft((prev) => ({
                    ...prev,
                    moduleStatus: Number(event.target.value) as ModuleStatus,
                  }))
                }
                className={inputClassName}
              >
                {MODULE_STATUS_LABELS.map((label, index) => (
                  <option key={label} value={index}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="rounded-md border border-brand-blue px-3 py-2 text-sm font-semibold text-brand-blue transition hover:bg-blue-50"
              disabled={isBusy || !course?.courseId}
            >
              Add module
            </button>
          </form>

          <form onSubmit={handleUpdateModule} className="mt-6 space-y-3">
            <h4 className="text-sm font-semibold text-slate-900">Update module</h4>
            <input
              value={moduleEdit.title ?? ""}
              onChange={(event) =>
                setModuleEdit((prev) => ({ ...prev, title: event.target.value }))
              }
              className={inputClassName}
              placeholder="Module title"
            />
            <textarea
              value={moduleEdit.description ?? ""}
              onChange={(event) =>
                setModuleEdit((prev) => ({ ...prev, description: event.target.value }))
              }
              className={`${inputClassName} min-h-[72px]`}
              placeholder="Module description"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                min="0"
                value={moduleEdit.orderIndex ?? 0}
                onChange={(event) =>
                  setModuleEdit((prev) => ({
                    ...prev,
                    orderIndex: toNumber(event.target.value, 0),
                  }))
                }
                className={inputClassName}
              />
              <select
                value={moduleEdit.moduleStatus ?? 0}
                onChange={(event) =>
                  setModuleEdit((prev) => ({
                    ...prev,
                    moduleStatus: Number(event.target.value) as ModuleStatus,
                  }))
                }
                className={inputClassName}
              >
                {MODULE_STATUS_LABELS.map((label, index) => (
                  <option key={label} value={index}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="rounded-md border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:text-brand-blue"
              disabled={isBusy || !selectedModule}
            >
              Save module
            </button>
          </form>

          <div className="mt-6 space-y-2">
            <h4 className="text-sm font-semibold text-slate-900">Reorder modules</h4>
            <textarea
              value={moduleOrder}
              onChange={(event) => setModuleOrder(event.target.value)}
              className={`${inputClassName} min-h-[72px]`}
              placeholder="Comma-separated module IDs"
            />
            <button
              type="button"
              onClick={handleReorderModules}
              className="rounded-md border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:text-brand-blue"
              disabled={isBusy || !modules.length}
            >
              Update order
            </button>
          </div>
        </div>

        <div className="soft-panel p-6">
          <h3 className="text-lg font-semibold text-slate-950">Lessons</h3>
          <p className="mt-2 text-sm text-slate-600">
            Build lessons inside the selected module.
          </p>

          {selectedModule ? (
            <div className="mt-3 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">
              Module: <span className="font-semibold text-slate-900">{selectedModule.title}</span>
            </div>
          ) : null}

          <div className="mt-4 space-y-2">
            {lessons.length === 0 ? (
              <p className="text-sm text-slate-500">No lessons yet.</p>
            ) : (
              lessons.map((item) => (
                <button
                  key={item.lessonId}
                  type="button"
                  onClick={() => setActiveLessonId(item.lessonId)}
                  className={`flex w-full items-start justify-between rounded-md border px-3 py-2 text-left text-sm transition ${
                    activeLessonId === item.lessonId
                      ? "border-brand-blue bg-blue-50 text-brand-blue"
                      : "border-slate-200 bg-white text-slate-700 hover:border-blue-200"
                  }`}
                >
                  <span>
                    <span className="block font-semibold text-slate-900">{item.title}</span>
                    <span className="text-xs text-slate-500">Order {item.orderIndex}</span>
                  </span>
                  <span className="text-xs text-slate-400">
                    {LESSON_STATUS_LABELS[item.lessonStatus]}
                  </span>
                </button>
              ))
            )}
          </div>

          <form onSubmit={handleCreateLesson} className="mt-6 space-y-3">
            <h4 className="text-sm font-semibold text-slate-900">Create lesson</h4>
            <input
              value={lessonDraft.title}
              onChange={(event) =>
                setLessonDraft((prev) => ({ ...prev, title: event.target.value }))
              }
              className={inputClassName}
              placeholder="Lesson title"
            />
            <textarea
              value={lessonDraft.summary}
              onChange={(event) =>
                setLessonDraft((prev) => ({ ...prev, summary: event.target.value }))
              }
              className={`${inputClassName} min-h-[72px]`}
              placeholder="Lesson summary"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                min="0"
                value={lessonDraft.orderIndex}
                onChange={(event) =>
                  setLessonDraft((prev) => ({
                    ...prev,
                    orderIndex: toNumber(event.target.value, 0),
                  }))
                }
                className={inputClassName}
                placeholder="Order"
              />
              <select
                value={lessonDraft.lessonStatus}
                onChange={(event) =>
                  setLessonDraft((prev) => ({
                    ...prev,
                    lessonStatus: Number(event.target.value) as LessonStatus,
                  }))
                }
                className={inputClassName}
              >
                {LESSON_STATUS_LABELS.map((label, index) => (
                  <option key={label} value={index}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="rounded-md border border-brand-blue px-3 py-2 text-sm font-semibold text-brand-blue transition hover:bg-blue-50"
              disabled={isBusy || !activeModuleId}
            >
              Add lesson
            </button>
          </form>

          <form onSubmit={handleUpdateLesson} className="mt-6 space-y-3">
            <h4 className="text-sm font-semibold text-slate-900">Update lesson</h4>
            <input
              value={lessonEdit.title ?? ""}
              onChange={(event) =>
                setLessonEdit((prev) => ({ ...prev, title: event.target.value }))
              }
              className={inputClassName}
              placeholder="Lesson title"
            />
            <textarea
              value={lessonEdit.summary ?? ""}
              onChange={(event) =>
                setLessonEdit((prev) => ({ ...prev, summary: event.target.value }))
              }
              className={`${inputClassName} min-h-[72px]`}
              placeholder="Lesson summary"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                min="0"
                value={lessonEdit.orderIndex ?? 0}
                onChange={(event) =>
                  setLessonEdit((prev) => ({
                    ...prev,
                    orderIndex: toNumber(event.target.value, 0),
                  }))
                }
                className={inputClassName}
              />
              <select
                value={lessonEdit.lessonStatus ?? 0}
                onChange={(event) =>
                  setLessonEdit((prev) => ({
                    ...prev,
                    lessonStatus: Number(event.target.value) as LessonStatus,
                  }))
                }
                className={inputClassName}
              >
                {LESSON_STATUS_LABELS.map((label, index) => (
                  <option key={label} value={index}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="rounded-md border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:text-brand-blue"
              disabled={isBusy || !selectedLesson}
            >
              Save lesson
            </button>
          </form>

          <div className="mt-6 space-y-2">
            <h4 className="text-sm font-semibold text-slate-900">Reorder lessons</h4>
            <textarea
              value={lessonOrder}
              onChange={(event) => setLessonOrder(event.target.value)}
              className={`${inputClassName} min-h-[72px]`}
              placeholder="Comma-separated lesson IDs"
            />
            <button
              type="button"
              onClick={handleReorderLessons}
              className="rounded-md border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:text-brand-blue"
              disabled={isBusy || !lessons.length}
            >
              Update order
            </button>
          </div>
        </div>

        <div className="soft-panel p-6">
          <h3 className="text-lg font-semibold text-slate-950">Materials</h3>
          <p className="mt-2 text-sm text-slate-600">
            Upload or write lesson materials for the selected lesson.
          </p>

          {selectedLesson ? (
            <div className="mt-3 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">
              Lesson: <span className="font-semibold text-slate-900">{selectedLesson.title}</span>
            </div>
          ) : null}

          <div className="mt-4 space-y-2">
            {materials.length === 0 ? (
              <p className="text-sm text-slate-500">No materials yet.</p>
            ) : (
              materials.map((item) => (
                <button
                  key={item.materialId}
                  type="button"
                  onClick={() => setActiveMaterialId(item.materialId)}
                  className={`flex w-full items-start justify-between rounded-md border px-3 py-2 text-left text-sm transition ${
                    activeMaterialId === item.materialId
                      ? "border-brand-blue bg-blue-50 text-brand-blue"
                      : "border-slate-200 bg-white text-slate-700 hover:border-blue-200"
                  }`}
                >
                  <span>
                    <span className="block font-semibold text-slate-900">{item.description}</span>
                    <span className="text-xs text-slate-500">
                      {MATERIAL_TYPE_LABELS[item.materialType]} • Order {item.orderIndex}
                    </span>
                  </span>
                  <span className="text-xs text-slate-400">
                    {MATERIAL_STATUS_LABELS[item.materialStatus]}
                  </span>
                </button>
              ))
            )}
          </div>

          <form onSubmit={handleCreateMaterial} className="mt-6 space-y-3">
            <h4 className="text-sm font-semibold text-slate-900">Create material</h4>
            <input
              value={materialDraft.description}
              onChange={(event) =>
                setMaterialDraft((prev) => ({ ...prev, description: event.target.value }))
              }
              className={inputClassName}
              placeholder="Description"
            />
            <select
              value={materialDraft.materialType}
              onChange={(event) =>
                setMaterialDraft((prev) => ({
                  ...prev,
                  materialType: Number(event.target.value) as MaterialType,
                }))
              }
              className={inputClassName}
            >
              {MATERIAL_TYPE_LABELS.map((label, index) => (
                <option key={label} value={index}>
                  {label}
                </option>
              ))}
            </select>
            {materialDraft.materialType === 0 ? (
              <textarea
                value={materialDraft.textContent ?? ""}
                onChange={(event) =>
                  setMaterialDraft((prev) => ({ ...prev, textContent: event.target.value }))
                }
                className={`${inputClassName} min-h-[72px]`}
                placeholder="Article content"
              />
            ) : (
              <input
                type="file"
                onChange={(event) =>
                  setMaterialDraft((prev) => ({
                    ...prev,
                    file: event.target.files?.[0] ?? null,
                  }))
                }
                className={inputClassName}
              />
            )}
            <input
              type="number"
              min="0"
              value={materialDraft.orderIndex}
              onChange={(event) =>
                setMaterialDraft((prev) => ({
                  ...prev,
                  orderIndex: toNumber(event.target.value, 0),
                }))
              }
              className={inputClassName}
              placeholder="Order"
            />
            <button
              type="submit"
              className="rounded-md border border-brand-blue px-3 py-2 text-sm font-semibold text-brand-blue transition hover:bg-blue-50"
              disabled={isBusy || !activeLessonId}
            >
              Add material
            </button>
          </form>

          <form onSubmit={handleUpdateMaterial} className="mt-6 space-y-3">
            <h4 className="text-sm font-semibold text-slate-900">Update material</h4>
            <input
              value={materialEdit.description ?? ""}
              onChange={(event) =>
                setMaterialEdit((prev) => ({ ...prev, description: event.target.value }))
              }
              className={inputClassName}
              placeholder="Description"
            />
            {selectedMaterial?.materialType === 0 ? (
              <textarea
                value={materialEdit.textContent ?? ""}
                onChange={(event) =>
                  setMaterialEdit((prev) => ({ ...prev, textContent: event.target.value }))
                }
                className={`${inputClassName} min-h-[72px]`}
                placeholder="Article content"
              />
            ) : null}
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                min="0"
                value={materialEdit.orderIndex ?? 0}
                onChange={(event) =>
                  setMaterialEdit((prev) => ({
                    ...prev,
                    orderIndex: toNumber(event.target.value, 0),
                  }))
                }
                className={inputClassName}
              />
              <select
                value={materialEdit.materialStatus ?? 0}
                onChange={(event) =>
                  setMaterialEdit((prev) => ({
                    ...prev,
                    materialStatus: Number(event.target.value) as MaterialStatus,
                  }))
                }
                className={inputClassName}
              >
                {MATERIAL_STATUS_LABELS.map((label, index) => (
                  <option key={label} value={index}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="rounded-md border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:text-brand-blue"
              disabled={isBusy || !selectedMaterial}
            >
              Save material
            </button>
          </form>

          <div className="mt-6 space-y-2">
            <h4 className="text-sm font-semibold text-slate-900">Reorder materials</h4>
            <textarea
              value={materialOrder}
              onChange={(event) => setMaterialOrder(event.target.value)}
              className={`${inputClassName} min-h-[72px]`}
              placeholder="Comma-separated material IDs"
            />
            <button
              type="button"
              onClick={handleReorderMaterials}
              className="rounded-md border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:text-brand-blue"
              disabled={isBusy || !materials.length}
            >
              Update order
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
