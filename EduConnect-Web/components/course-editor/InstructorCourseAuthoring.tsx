"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { GripVertical, Plus, FileText, Video, File, Link as LinkIcon, X, Loader } from "lucide-react";

import TiptapEditor from "@/components/editor/TiptapEditor";
import AssessmentsTab from "@/components/course-editor/AssessmentsTab";
import CourseThumbnailField from "@/components/course-editor/CourseThumbnailField";
import LiveSessionsTab from "@/components/course-editor/LiveSessionsTab";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import type { LessonOption } from "@/components/course-editor/AssessmentCreateForm";
import {
  createLesson,
  createModule,
  createMaterial,
  deleteMaterial,
  getCourseById,
  getCourseModules,
  getModuleLessons,
  getLessonMaterials,
  reorderLessons,
  reorderModules,
  reorderMaterials,
  updateCourse,
  updateLesson,
  updateMaterial,
  buildMaterialFormData,
} from "@/lib/api/courses";
import { MaterialType, MATERIAL_TYPE_LABELS, Mode } from "@/lib/api/enums";
import { LESSON_STATUS_LABELS, type CourseRecord, type LessonRecord, type LessonStatus, type ModuleRecord, type MaterialRecord, type MaterialType as MaterialTypeT } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import {
  publishCourse,
  unpublishCourse,
} from "@/lib/api/courses";

type InstructorCourseAuthoringProps = {
  courseId: string;
};

type ModuleDraft = {
  title: string;
  description: string;
};

type LessonDraft = {
  title: string;
  summary: string;
};

type LessonForm = {
  title: string;
  summary: string;
  lessonStatus: LessonStatus;
};

const sortByOrderIndex = <T extends { orderIndex: number }>(items: T[]) =>
  [...items].sort((left, right) => left.orderIndex - right.orderIndex);

export default function InstructorCourseAuthoring({ courseId }: InstructorCourseAuthoringProps) {
  const [course, setCourse] = useState<CourseRecord | null>(null);
  const [modules, setModules] = useState<ModuleRecord[]>([]);
  const [lessons, setLessons] = useState<LessonRecord[]>([]);
  const [materials, setMaterials] = useState<MaterialRecord[]>([]);
  const [selectedModuleId, setSelectedModuleId] = useState<string | null>(null);
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [moduleDraft, setModuleDraft] = useState<ModuleDraft>({ title: "", description: "" });
  const [lessonDraft, setLessonDraft] = useState<LessonDraft>({ title: "", summary: "" });
  const [lessonForm, setLessonForm] = useState<LessonForm>({
    title: "",
    summary: "",
    lessonStatus: 0,
  });
  const [courseDraft, setCourseDraft] = useState({
    title: "",
    description: "",
    category: "",
    price: 0,
  });
  const [materialForm, setMaterialForm] = useState<{
    materialType: MaterialTypeT;
    description: string;
    textContent: string;
    contentUrl: string;
    file: File | null;
  }>({
    materialType: MaterialType.Article,
    description: "",
    textContent: "",
    contentUrl: "",
    file: null as File | null,
  });
  const [draggedModuleId, setDraggedModuleId] = useState<string | null>(null);
  const [draggedLessonId, setDraggedLessonId] = useState<string | null>(null);
  const [draggedMaterialId, setDraggedMaterialId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoadingMaterials, setIsLoadingMaterials] = useState(false);
  const [isCreatingMaterial, setIsCreatingMaterial] = useState(false);
  const [showMaterialForm, setShowMaterialForm] = useState(false);

  const orderedModules = useMemo(() => sortByOrderIndex(modules), [modules]);

  const selectedModule = useMemo(
    () => orderedModules.find((module) => module.moduleId === selectedModuleId) ?? null,
    [orderedModules, selectedModuleId]
  );

  const selectedModuleLessons = useMemo(
    () =>
      sortByOrderIndex(
        lessons.filter((lesson) => lesson.moduleId === selectedModuleId)
      ),
    [lessons, selectedModuleId]
  );

  const selectedLesson = useMemo(
    () => lessons.find((lesson) => lesson.lessonId === selectedLessonId) ?? null,
    [lessons, selectedLessonId]
  );

  const lessonOptions = useMemo<LessonOption[]>(() => {
    const moduleById = new Map(orderedModules.map((module) => [module.moduleId, module.title]));
    return sortByOrderIndex(lessons).map((lesson) => ({
      lessonId: lesson.lessonId,
      title: lesson.title,
      moduleTitle: moduleById.get(lesson.moduleId),
    }));
  }, [lessons, orderedModules]);

  useEffect(() => {
    let ignore = false;

    const load = async () => {
      setIsLoading(true);

      try {
        const loadedCourse = await getCourseById(courseId);
        const loadedModules = sortByOrderIndex(await getCourseModules(courseId));
        const loadedLessons = (
          await Promise.all(
            loadedModules.map(async (module) => getModuleLessons(module.moduleId))
          )
        ).flat();

        if (ignore) return;

        setCourse(loadedCourse);
        setModules(loadedModules);
        setLessons(sortByOrderIndex(loadedLessons));
        setCourseDraft({
          title: loadedCourse.title,
          description: loadedCourse.description,
          category: loadedCourse.category,
          price: loadedCourse.price,
        });

        const nextModuleId = loadedModules[0]?.moduleId ?? null;
        setSelectedModuleId((current) =>
          current && loadedModules.some((module) => module.moduleId === current)
            ? current
            : nextModuleId
        );

        const firstLessonId =
          loadedLessons.find((lesson) => lesson.moduleId === nextModuleId)?.lessonId ??
          loadedLessons[0]?.lessonId ??
          null;
        setSelectedLessonId((current) =>
          current && loadedLessons.some((lesson) => lesson.lessonId === current)
            ? current
            : firstLessonId
        );
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Failed to load course editor");
      } finally {
        if (!ignore) setIsLoading(false);
      }
    };

    load();

    return () => {
      ignore = true;
    };
  }, [courseId]);

  useEffect(() => {
    if (!selectedModuleId) {
      setSelectedLessonId(null);
      return;
    }

    const moduleLessons = lessons
      .filter((lesson) => lesson.moduleId === selectedModuleId)
      .sort((left, right) => left.orderIndex - right.orderIndex);

    if (moduleLessons.length === 0) {
      setSelectedLessonId(null);
      return;
    }

    if (!selectedLessonId || !moduleLessons.some((lesson) => lesson.lessonId === selectedLessonId)) {
      setSelectedLessonId(moduleLessons[0].lessonId);
    }
  }, [lessons, selectedLessonId, selectedModuleId]);

  useEffect(() => {
    if (!selectedLesson) return;

    setLessonForm({
      title: selectedLesson.title,
      summary: selectedLesson.summary,
      lessonStatus: selectedLesson.lessonStatus,
    });

    // Load materials for the selected lesson
    const loadMaterials = async () => {
      setIsLoadingMaterials(true);
      try {
        const loadedMaterials = await getLessonMaterials(selectedLesson.lessonId);
        setMaterials(loadedMaterials);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Failed to load materials");
      } finally {
        setIsLoadingMaterials(false);
      }
    };

    loadMaterials();
  }, [selectedLesson?.lessonId]);

  const persistCourse = async () => {
    if (!course) return;

    const trimmedTitle = courseDraft.title.trim();
    if (!trimmedTitle) {
      toast.error("Course title is required");
      return;
    }

    setIsSaving(true);

    try {
      const updatedCourse = await updateCourse(course.courseId, {
        title: trimmedTitle,
        description: courseDraft.description,
        category: courseDraft.category,
        price: courseDraft.price,
      });
      setCourse(updatedCourse);
      toast.success("Course saved");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save course");
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreateModule = async () => {
    if (!course) return;

    if (!moduleDraft.title.trim()) {
      toast.error("Module title is required");
      return;
    }

    setIsSaving(true);

    try {
      const createdModule = await createModule({
        courseId: course.courseId,
        title: moduleDraft.title.trim(),
        description: moduleDraft.description,
        orderIndex: orderedModules.length,
        moduleStatus: 0,
      });

      const nextModule = {
        ...createdModule,
        courseId: course.courseId,
      };

      setModules((prev) => sortByOrderIndex([...prev, nextModule]));
      setSelectedModuleId(nextModule.moduleId);
      setModuleDraft({ title: "", description: "" });
      toast.success("Module added");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to add module");
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreateLesson = async () => {
    if (!selectedModuleId) {
      toast.error("Select a module first");
      return;
    }

    if (!lessonDraft.title.trim()) {
      toast.error("Lesson title is required");
      return;
    }

    setIsSaving(true);

    try {
      const createdLesson = await createLesson({
        moduleId: selectedModuleId,
        title: lessonDraft.title.trim(),
        summary: lessonDraft.summary,
        orderIndex: selectedModuleLessons.length,
        lessonStatus: 0,
      });

      const nextLesson = {
        ...createdLesson,
        moduleId: selectedModuleId,
      };

      setLessons((prev) => sortByOrderIndex([...prev, nextLesson]));
      setSelectedLessonId(nextLesson.lessonId);
      setLessonDraft({ title: "", summary: "" });
      toast.success("Lesson added");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to add lesson");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveLesson = async () => {
    if (!selectedLesson) {
      toast.error("Select a lesson first");
      return;
    }

    if (!lessonForm.title.trim()) {
      toast.error("Lesson title is required");
      return;
    }

    setIsSaving(true);

    try {
      await updateLesson(selectedLesson.lessonId, {
        title: lessonForm.title.trim(),
        summary: lessonForm.summary,
        lessonStatus: lessonForm.lessonStatus,
      });

      setLessons((prev) =>
        prev.map((lesson) =>
          lesson.lessonId === selectedLesson.lessonId
            ? {
                ...lesson,
                title: lessonForm.title.trim(),
                summary: lessonForm.summary,
                lessonStatus: lessonForm.lessonStatus,
              }
            : lesson
        )
      );

      toast.success("Lesson saved");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save lesson");
    } finally {
      setIsSaving(false);
    }
  };

  const handleModuleDragStart = (moduleId: string) => {
    setDraggedModuleId(moduleId);
  };

  const handleLessonDragStart = (lessonId: string) => {
    setDraggedLessonId(lessonId);
  };

  const handleMaterialDragStart = (materialId: string) => {
    setDraggedMaterialId(materialId);
  };

  const handleDragOver = (event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  };

  const handleModuleDrop = async (targetModuleId: string) => {
    if (!draggedModuleId || draggedModuleId === targetModuleId || !course) return;

    const sourceIndex = orderedModules.findIndex((module) => module.moduleId === draggedModuleId);
    const targetIndex = orderedModules.findIndex((module) => module.moduleId === targetModuleId);

    if (sourceIndex < 0 || targetIndex < 0) return;

    const nextModules = [...orderedModules];
    const [movedModule] = nextModules.splice(sourceIndex, 1);
    nextModules.splice(targetIndex, 0, movedModule);

    const normalizedModules = nextModules.map((module, index) => ({
      ...module,
      orderIndex: index,
    }));

    setModules(normalizedModules);
    setSelectedModuleId(targetModuleId);
    setDraggedModuleId(null);

    try {
      await reorderModules(course.courseId, {
        orderedIds: normalizedModules.map((module) => module.moduleId),
      });
      toast.success("Module reordered");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to reorder modules");
    }
  };

  const handleLessonDrop = async (targetLessonId: string) => {
    if (!draggedLessonId) return;

    const draggedLesson = lessons.find((lesson) => lesson.lessonId === draggedLessonId) ?? null;
    const targetLesson = lessons.find((lesson) => lesson.lessonId === targetLessonId) ?? null;

    if (!draggedLesson || !targetLesson) return;

    if (draggedLesson.moduleId !== targetLesson.moduleId) {
      toast.error("Moving lessons across modules is not supported yet");
      setDraggedLessonId(null);
      return;
    }

    const moduleLessons = sortByOrderIndex(
      lessons.filter((lesson) => lesson.moduleId === draggedLesson.moduleId)
    );
    const sourceIndex = moduleLessons.findIndex((lesson) => lesson.lessonId === draggedLessonId);
    const targetIndex = moduleLessons.findIndex((lesson) => lesson.lessonId === targetLessonId);

    if (sourceIndex < 0 || targetIndex < 0) {
      setDraggedLessonId(null);
      return;
    }

    const nextModuleLessons = [...moduleLessons];
    const [movedLesson] = nextModuleLessons.splice(sourceIndex, 1);
    nextModuleLessons.splice(targetIndex, 0, movedLesson);

    const normalizedLessons = nextModuleLessons.map((lesson, index) => ({
      ...lesson,
      orderIndex: index,
    }));

    setLessons((prev) =>
      prev.map((lesson) =>
        lesson.moduleId === draggedLesson.moduleId
          ? normalizedLessons.find((item) => item.lessonId === lesson.lessonId) ?? lesson
          : lesson
      )
    );
    setDraggedLessonId(null);

    try {
      await reorderLessons(draggedLesson.moduleId, {
        orderedIds: normalizedLessons.map((lesson) => lesson.lessonId),
      });
      toast.success("Lesson reordered");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to reorder lessons");
    }
  };

  const handleMaterialDrop = async (targetMaterialId: string) => {
    if (!draggedMaterialId || draggedMaterialId === targetMaterialId || !selectedLesson) return;

    const sourceIndex = materials.findIndex((m) => m.materialId === draggedMaterialId);
    const targetIndex = materials.findIndex((m) => m.materialId === targetMaterialId);

    if (sourceIndex < 0 || targetIndex < 0) return;

    const nextMaterials = [...materials];
    const [movedMaterial] = nextMaterials.splice(sourceIndex, 1);
    nextMaterials.splice(targetIndex, 0, movedMaterial);

    const normalizedMaterials = nextMaterials.map((m, index) => ({
      ...m,
      orderIndex: index,
    }));

    setMaterials(normalizedMaterials);
    setDraggedMaterialId(null);

    try {
      await reorderMaterials(selectedLesson.lessonId, {
        orderedIds: normalizedMaterials.map((m) => m.materialId),
      });
      toast.success("Materials reordered");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to reorder materials");
    }
  };

  const activeModuleLessonCount = selectedModuleLessons.length;

  const handleCreateMaterial = async () => {
    if (!selectedLesson) {
      toast.error("Select a lesson first");
      return;
    }

    if (!materialForm.description.trim()) {
      toast.error("Material description is required");
      return;
    }

    if (materialForm.materialType === MaterialType.Article) {
      if (!materialForm.textContent.trim()) {
        toast.error("Article content is required");
        return;
      }
    } else {
      if (!materialForm.contentUrl.trim() && !materialForm.file) {
        toast.error("Either a URL or file is required");
        return;
      }
    }

    setIsCreatingMaterial(true);

    try {
      const formData = buildMaterialFormData({
        lessonId: selectedLesson.lessonId,
        materialType: materialForm.materialType,
        description: materialForm.description.trim(),
        textContent: materialForm.materialType === MaterialType.Article ? materialForm.textContent : undefined,
        orderIndex: materials.length,
        file: materialForm.file ?? undefined,
      });

      // Add contentUrl for non-article materials with URL
      if (materialForm.materialType !== MaterialType.Article && materialForm.contentUrl) {
        formData.append("contentUrl", materialForm.contentUrl);
      }

      const createdMaterial = await createMaterial(formData);
      setMaterials((prev) => [...prev, createdMaterial]);
      
      setMaterialForm({
        materialType: MaterialType.Article,
        description: "",
        textContent: "",
        contentUrl: "",
        file: null,
      });

      toast.success("Material added successfully");
      setShowMaterialForm(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to add material");
    } finally {
      setIsCreatingMaterial(false);
    }
  };

  const handleDeleteMaterial = async (materialId: string) => {
    setIsSaving(true);
    try {
      await deleteMaterial(materialId);
      setMaterials((prev) => prev.filter((m) => m.materialId !== materialId));
      toast.success("Material deleted");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to delete material");
    } finally {
      setIsSaving(false);
    }
  };

  const handlePublishCourse = async () => {
    try {
      await publishCourse(courseId);
  
      setCourse((prev) =>
        prev
          ? {
              ...prev,
              courseStatus: 1,
            }
          : prev
      );
  
      toast.success("Course published");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to publish course"
      );
    }
  };
  
  const handleUnpublishCourse = async () => {
    try {
      await unpublishCourse(courseId);
  
      setCourse((prev) =>
        prev
          ? {
              ...prev,
              courseStatus: 0,
            }
          : prev
      );
  
      toast.success("Course unpublished");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to unpublish course"
      );
    }
  };

  const handlePublishToggle = async () => {
    if (!course) return;
  
    try {
      let updatedCourse;
  
      if (course.courseStatus == 1) {
        updatedCourse = await unpublishCourse(course.courseId);
        toast.success("Course moved to draft");
      } else {
        updatedCourse = await publishCourse(course.courseId);
        toast.success("Course published");
      }
  
      setCourse(updatedCourse);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to update course status"
      );
    }
  };

  if (isLoading) {
    return (
      <div className="soft-panel p-8 text-sm text-muted-foreground">
        Loading course editor...
      </div>
    );
  }

  if (!course) {
    return (
      <div className="soft-panel p-8 text-sm text-muted-foreground">
        Unable to load this course.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-border bg-linear-to-br from-slate-950 via-slate-900 to-slate-800 p-6 text-white shadow-xl shadow-slate-950/10">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-300">
              Course editor
            </p>
            <h2 className="text-3xl font-semibold tracking-tight text-white">{course.title}</h2>
            <p className="max-w-2xl text-sm leading-6 text-slate-300">
              Use the sidebar to reorder modules and lessons. Edit lesson details and add materials 
              (articles with rich text, videos, PDFs, and links) below, then save.
            </p>
          </div>
          {/* <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-200">
            <div className="font-medium text-white">{course.title}</div>
            <div className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-400">
              {course.category || "Uncategorized"}
            </div>
          </div> */}
          <div className="flex items-center gap-3">
            <span
              className={cn(
                "rounded-full px-3 py-1 text-xs font-semibold",
                course.courseStatus
                  ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                  : "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
              )}
            >
              {course.courseStatus ? "Published" : "Draft"}
            </span>

            <span className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
              {course.category || "No category"}
            </span>
          </div>
        </div>
      </div>

      <Tabs defaultValue="content" className="space-y-6">
        <TabsList className="flex h-auto flex-wrap gap-1">
          <TabsTrigger value="content">Content</TabsTrigger>
          <TabsTrigger value="assessments">Quizzes & exams</TabsTrigger>
          {course.mode === Mode.InstructorLed && (
            <TabsTrigger value="sessions">Live sessions</TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="content" className="mt-0">
      <div className="grid gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
        <aside className="space-y-4">
          <Card className="border-border bg-card p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-foreground">Course outline</h3>
                <p className="text-sm text-muted-foreground">
                  Drag to reorder modules and lessons.
                </p>
              </div>
              <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                {orderedModules.length} module{orderedModules.length !== 1 ? "s" : ""}
              </span>
            </div>

            <div className="mt-4 space-y-3">
              {orderedModules.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
                  Add the first module to start building the course.
                </div>
              ) : (
                orderedModules.map((module) => {
                  const moduleLessons = sortByOrderIndex(
                    lessons.filter((lesson) => lesson.moduleId === module.moduleId)
                  );

                  return (
                    <div key={module.moduleId} className="rounded-2xl border border-border/80 bg-muted/20 p-2">
                      <button
                        type="button"
                        draggable
                        onClick={() => setSelectedModuleId(module.moduleId)}
                        onDragStart={() => handleModuleDragStart(module.moduleId)}
                        onDragOver={handleDragOver}
                        onDrop={() => handleModuleDrop(module.moduleId)}
                        className={cn(
                          "flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left transition",
                          selectedModuleId === module.moduleId
                            ? "border-primary bg-primary/10"
                            : "border-transparent bg-background hover:border-border hover:bg-background"
                        )}
                      >
                        <GripVertical className="h-4 w-4 shrink-0 text-muted-foreground" />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-semibold text-foreground">
                            {module.title}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {moduleLessons.length} lesson{moduleLessons.length !== 1 ? "s" : ""}
                          </div>
                        </div>
                      </button>

                      <div className="space-y-1 pl-4 pt-2">
                        {moduleLessons.length === 0 ? (
                          <div className="px-3 py-2 text-xs text-muted-foreground">
                            No lessons yet.
                          </div>
                        ) : (
                          moduleLessons.map((lesson) => (
                            <button
                              key={lesson.lessonId}
                              type="button"
                              draggable
                              onClick={() => {
                                setSelectedModuleId(module.moduleId);
                                setSelectedLessonId(lesson.lessonId);
                              }}
                              onDragStart={() => handleLessonDragStart(lesson.lessonId)}
                              onDragOver={handleDragOver}
                              onDrop={() => handleLessonDrop(lesson.lessonId)}
                              className={cn(
                                "flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm transition",
                                selectedLessonId === lesson.lessonId
                                  ? "border-primary bg-primary/10 text-primary"
                                  : "border-transparent bg-background hover:border-border hover:bg-background"
                              )}
                            >
                              <GripVertical className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                              <span className="min-w-0 flex-1 truncate">{lesson.title}</span>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </Card>

          <Card className="border-border bg-card p-4 shadow-sm">
            <h3 className="text-base font-semibold text-foreground">Add module</h3>
            <div className="mt-4 space-y-3">
              <div className="space-y-2">
                <Label htmlFor="module-title">Title</Label>
                <Input
                  id="module-title"
                  value={moduleDraft.title}
                  onChange={(event) =>
                    setModuleDraft((prev) => ({ ...prev, title: event.target.value }))
                  }
                  placeholder="Module title"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="module-description">Description</Label>
                <Textarea
                  id="module-description"
                  value={moduleDraft.description}
                  onChange={(event) =>
                    setModuleDraft((prev) => ({ ...prev, description: event.target.value }))
                  }
                  rows={3}
                  placeholder="Brief overview"
                />
              </div>
              <Button type="button" onClick={handleCreateModule} disabled={isSaving} className="w-full gap-2">
                <Plus className="h-4 w-4" />
                Add module
              </Button>
            </div>
          </Card>
        </aside>

        <main className="space-y-6">
          <Card className="border-border bg-card p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold text-foreground">Course details</h3>
                <p className="text-sm text-muted-foreground">
                  Update the course title and description before publishing.
                </p>
              </div>
              <span className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
                {course.category || "No category"}
              </span>
            </div>

            <div className="mt-5 space-y-6">
              <CourseThumbnailField course={course} onUpdated={setCourse} />
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="course-title">Title</Label>
                <Input
                  id="course-title"
                  value={courseDraft.title}
                  onChange={(event) =>
                    setCourseDraft((prev) => ({ ...prev, title: event.target.value }))
                  }
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="course-description">Description</Label>
                <Textarea
                  id="course-description"
                  value={courseDraft.description}
                  onChange={(event) =>
                    setCourseDraft((prev) => ({ ...prev, description: event.target.value }))
                  }
                  rows={4}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="course-category">Category</Label>
                <Input
                  id="course-category"
                  value={courseDraft.category}
                  onChange={(event) =>
                    setCourseDraft((prev) => ({ ...prev, category: event.target.value }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="course-price">Price</Label>
                <Input
                  id="course-price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={courseDraft.price}
                  onChange={(event) =>
                    setCourseDraft((prev) => ({ ...prev, price: Number(event.target.value) || 0 }))
                  }
                />
              </div>
            </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <Button
                type="button"
                variant={course.courseStatus ? "destructive" : "default"}
                onClick={handlePublishToggle}
              >
                {course.courseStatus ? "Unpublish Course" : "Publish Course"}
              </Button>

              <Button
                type="button"
                onClick={persistCourse}
                disabled={isSaving}
              >
                Save Course
              </Button>
            </div>
          </Card>

          <Card className="border-border bg-card p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold text-foreground">Add lesson</h3>
                <p className="text-sm text-muted-foreground">
                  Create a lesson in {selectedModule?.title || "the selected module"}.
                </p>
              </div>
              <span className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
                {activeModuleLessonCount} lesson{activeModuleLessonCount !== 1 ? "s" : ""}
              </span>
            </div>

            <div className="mt-5 grid gap-4">
              {selectedModule ? (
                <div className="rounded-2xl border border-dashed border-border bg-muted/20 p-4 text-sm text-muted-foreground">
                  Active module: <span className="font-semibold text-foreground">{selectedModule.title}</span>
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-border bg-muted/20 p-4 text-sm text-muted-foreground">
                  Select a module from the sidebar first.
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="lesson-title">Lesson title</Label>
                <Input
                  id="lesson-title"
                  value={lessonDraft.title}
                  onChange={(event) =>
                    setLessonDraft((prev) => ({ ...prev, title: event.target.value }))
                  }
                  placeholder="Lesson title"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="lesson-summary">Lesson summary</Label>
                <Textarea
                  id="lesson-summary"
                  value={lessonDraft.summary}
                  onChange={(event) =>
                    setLessonDraft((prev) => ({ ...prev, summary: event.target.value }))
                  }
                  rows={4}
                  placeholder="Short lesson overview"
                />
              </div>

              <Button type="button" onClick={handleCreateLesson} disabled={isSaving} className="w-full gap-2">
                <Plus className="h-4 w-4" />
                Add lesson
              </Button>
            </div>
          </Card>

          <Card className="border-border bg-card p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold text-foreground">Lesson editor</h3>
                <p className="text-sm text-muted-foreground">
                  Edit lesson details and add materials below.
                </p>
              </div>
              {selectedLesson ? (
                <div className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                  {LESSON_STATUS_LABELS[selectedLesson.lessonStatus]}
                </div>
              ) : null}
            </div>

            {selectedLesson ? (
              <div className="mt-5 space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="active-lesson-title">Title</Label>
                    <Input
                      id="active-lesson-title"
                      value={lessonForm.title}
                      onChange={(event) =>
                        setLessonForm((prev) => ({ ...prev, title: event.target.value }))
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="active-lesson-status">Status</Label>
                    <select
                      id="active-lesson-status"
                      className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                      value={lessonForm.lessonStatus}
                      onChange={(event) =>
                        setLessonForm((prev) => ({
                          ...prev,
                          lessonStatus: Number(event.target.value) as LessonStatus,
                        }))
                      }
                    >
                      {LESSON_STATUS_LABELS.map((label, index) => (
                        <option key={label} value={index}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label>Lesson ID</Label>
                    <div className="rounded-md border border-border bg-muted/30 px-3 py-2 text-sm text-muted-foreground">
                      {selectedLesson.lessonId}
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="lesson-summary">Lesson summary</Label>
                  <Textarea
                    id="lesson-summary"
                    value={lessonForm.summary}
                    onChange={(event) => setLessonForm((prev) => ({ ...prev, summary: event.target.value }))}
                    rows={4}
                    placeholder="Brief overview of the lesson"
                  />
                </div>

                <div className="flex justify-end">
                  <Button type="button" onClick={handleSaveLesson} disabled={isSaving}>
                    Save lesson
                  </Button>
                </div>
              </div>
            ) : (
              <div className="mt-5 rounded-2xl border border-dashed border-border bg-muted/20 p-8 text-sm text-muted-foreground">
                Select a lesson from the sidebar to edit it here.
              </div>
            )}
          </Card>

          <Card className="border-border bg-card p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold text-foreground">Lesson materials</h3>
                <p className="text-sm text-muted-foreground">
                  Add articles, videos, PDFs, and links to this lesson.
                </p>
              </div>
              {selectedLesson && materials.length > 0 ? (
                <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                  {materials.length} material{materials.length !== 1 ? "s" : ""}
                </span>
              ) : null}
            </div>

            {selectedLesson ? (
              <div className="mt-5 space-y-6">
                {isLoadingMaterials ? (
                  <div className="rounded-lg border border-border bg-muted/20 p-4 text-sm text-muted-foreground">
                    Loading materials...
                  </div>
                ) : materials.length > 0 ? (
                  <div className="space-y-2">
                    <div className="space-y-2">
                      {materials.map((material) => (
                        <div
                          key={material.materialId}
                          draggable={true}
                          onDragStart={() => handleMaterialDragStart(material.materialId)}
                          onDragOver={handleDragOver}
                          onDrop={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleMaterialDrop(material.materialId);
                          }}
                          className={cn(
                            "flex items-start gap-3 rounded-lg border bg-muted/20 p-3",
                            draggedMaterialId === material.materialId
                              ? "border-primary border-dashed opacity-50"
                              : "border-border"
                          )}
                        >
                          <div className="mt-0.5 flex shrink-0 items-center gap-2">
                            <GripVertical className="h-4 w-4 cursor-grab text-muted-foreground hover:text-foreground active:cursor-grabbing" />
                            {material.materialType === MaterialType.Article ? (
                              <FileText className="h-4 w-4 text-blue-500" />
                            ) : material.materialType === MaterialType.Video ? (
                              <Video className="h-4 w-4 text-red-500" />
                            ) : (
                              <File className="h-4 w-4 text-amber-500" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-medium text-foreground">
                              {material.description}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {MATERIAL_TYPE_LABELS[material.materialType]}
                              {material.contentUrl && (
                                <>
                                  {" • "}
                                  <a
                                    href={material.contentUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-primary hover:underline"
                                  >
                                    Open link
                                  </a>
                                </>
                              )}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteMaterial(material.materialId)}
                            disabled={isSaving}
                            className="shrink-0 text-muted-foreground hover:text-destructive"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="rounded-lg border border-dashed border-border bg-muted/20 p-4 text-sm text-muted-foreground">
                    No materials yet. Click below to add one.
                  </div>
                )}

                {showMaterialForm ? (
                  <div className="rounded-xl border border-border bg-card p-5 shadow-sm space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-semibold text-foreground">Add new material</h4>
                      <Button variant="ghost" size="sm" onClick={() => setShowMaterialForm(false)}>
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="material-type">Material type</Label>
                      <select
                        id="material-type"
                        className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                        value={materialForm.materialType}
                        onChange={(event) =>
                          setMaterialForm((prev) => ({
                            ...prev,
                            materialType: Number(event.target.value) as MaterialTypeT,
                            textContent: "",
                            contentUrl: "",
                            file: null,
                          }))
                        }
                      >
                        <option value={MaterialType.Article}>Article</option>
                        <option value={MaterialType.Video}>Video</option>
                        <option value={MaterialType.File}>PDF or Document</option>
                      </select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="material-description">Description</Label>
                      <Input
                        id="material-description"
                        value={materialForm.description}
                        onChange={(event) =>
                          setMaterialForm((prev) => ({ ...prev, description: event.target.value }))
                        }
                        placeholder="What is this material about?"
                      />
                    </div>

                    {materialForm.materialType === MaterialType.Article ? (
                      <div className="space-y-2">
                        <Label htmlFor="article-content">Article content</Label>
                        <TiptapEditor
                          content={materialForm.textContent}
                          onChange={(html) =>
                            setMaterialForm((prev) => ({ ...prev, textContent: html }))
                          }
                        />
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <Label htmlFor="material-url">URL</Label>
                        <Input
                          id="material-url"
                          type="url"
                          value={materialForm.contentUrl}
                          onChange={(event) =>
                            setMaterialForm((prev) => ({ ...prev, contentUrl: event.target.value }))
                          }
                          placeholder={materialForm.materialType === MaterialType.Video ? "https://youtube.com/watch?v=..." : "https://example.com"}
                        />
                        <p className="text-xs text-muted-foreground">
                          {materialForm.materialType === MaterialType.Video
                            ? "Video URL from YouTube, Vimeo, or other hosting"
                            : "URL to the document or file"}
                        </p>
                      </div>
                    )}

                    {materialForm.materialType !== MaterialType.Article ? (
                      <div className="space-y-2">
                        <Label htmlFor="material-file">Or upload a file</Label>
                        <Input
                          id="material-file"
                          type="file"
                          onChange={(event) =>
                            setMaterialForm((prev) => ({
                              ...prev,
                              file: event.target.files?.[0] ?? null,
                            }))
                          }
                          accept={materialForm.materialType === MaterialType.File ? ".pdf,.doc,.docx" : undefined}
                        />
                        {materialForm.file && (
                          <p className="text-xs text-muted-foreground">{materialForm.file.name}</p>
                        )}
                      </div>
                    ) : null}

                    <div className="flex justify-end gap-2">
                      <Button variant="outline" type="button" onClick={() => setShowMaterialForm(false)}>
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        onClick={handleCreateMaterial}
                        disabled={isCreatingMaterial}
                        className="gap-2"
                      >
                        {isCreatingMaterial ? (
                          <>
                            <Loader className="h-4 w-4 animate-spin" />
                            Adding...
                          </>
                        ) : (
                          <>
                            <Plus className="h-4 w-4" />
                            Add material
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowMaterialForm(true)}
                    className="w-full gap-2 border-dashed"
                  >
                    <Plus className="h-4 w-4" />
                    New material
                  </Button>
                )}
              </div>
            ) : (
              <div className="mt-5 rounded-2xl border border-dashed border-border bg-muted/20 p-8 text-sm text-muted-foreground">
                Select a lesson from the sidebar to add materials.
              </div>
            )}
          </Card>
        </main>
      </div>
        </TabsContent>

        <TabsContent value="assessments" className="mt-0">
          <AssessmentsTab courseId={courseId} basePath="/instructor" lessons={lessonOptions} />
        </TabsContent>

        {course.mode === Mode.InstructorLed && (
          <TabsContent value="sessions" className="mt-0">
            <LiveSessionsTab courseId={courseId} />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}