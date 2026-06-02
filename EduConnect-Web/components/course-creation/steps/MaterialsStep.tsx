"use client";

import { useEffect, useState } from "react";
import {
  Plus,
  FileText,
  Video,
  File,
  X,
  Loader,
  BookOpen,
  CheckCircle2,
  GripVertical,
} from "lucide-react";
import { toast } from "sonner";

import TiptapEditor from "@/components/editor/TiptapEditor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  createMaterial,
  getLessonMaterials,
  deleteMaterial,
  buildMaterialFormData,
  reorderMaterials,
} from "@/lib/api/courses";
import { MaterialType, MATERIAL_TYPE_LABELS } from "@/lib/api/enums";
import type {
  CourseRecord,
  ModuleRecord,
  LessonRecord,
  MaterialRecord,
  MaterialType as MaterialTypeT,
} from "@/lib/api/types";
import { cn } from "@/lib/utils";

type MaterialsStepProps = {
  course: CourseRecord;
  modules: ModuleRecord[];
  lessons: LessonRecord[];
  onModulesChange: (modules: ModuleRecord[]) => void;
  onLessonsChange: (lessons: LessonRecord[], selectedModuleId: string | null) => void;
  onComplete: () => void;
};

export default function MaterialsStep({
  course,
  modules,
  lessons,
  onModulesChange,
  onLessonsChange,
  onComplete,
}: MaterialsStepProps) {
  const [selectedModuleId, setSelectedModuleId] = useState<string | null>(
    modules[0]?.moduleId ?? null
  );
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [materials, setMaterials] = useState<MaterialRecord[]>([]);
  const [isLoadingMaterials, setIsLoadingMaterials] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [showMaterialForm, setShowMaterialForm] = useState(false);
  const [draggedMaterialId, setDraggedMaterialId] = useState<string | null>(null);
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
    file: null,
  });

  const lessonsForModule = (moduleId: string) =>
    lessons.filter((l) => l.moduleId === moduleId);

  // Auto-select first lesson when module changes
  useEffect(() => {
    if (!selectedModuleId) return;
    const moduleLessons = lessonsForModule(selectedModuleId);
    if (moduleLessons.length > 0) {
      setSelectedLessonId(moduleLessons[0].lessonId);
    } else {
      setSelectedLessonId(null);
    }
  }, [selectedModuleId]);

  // Load materials when lesson changes
  useEffect(() => {
    if (!selectedLessonId) {
      setMaterials([]);
      return;
    }
    const load = async () => {
      setIsLoadingMaterials(true);
      try {
        const data = await getLessonMaterials(selectedLessonId);
        setMaterials(data);
      } catch {
        setMaterials([]);
      } finally {
        setIsLoadingMaterials(false);
      }
    };
    load();
  }, [selectedLessonId]);

  const handleCreateMaterial = async () => {
    if (!selectedLessonId) {
      toast.error("Select a lesson first");
      return;
    }
    if (!materialForm.description.trim()) {
      toast.error("Description is required");
      return;
    }
    if (materialForm.materialType === MaterialType.Article) {
      if (!materialForm.textContent.trim()) {
        toast.error("Article content is required");
        return;
      }
    } else {
      if (!materialForm.contentUrl.trim() && !materialForm.file) {
        toast.error("Provide a URL or upload a file");
        return;
      }
    }

    setIsCreating(true);
    try {
      const formData = buildMaterialFormData({
        lessonId: selectedLessonId,
        materialType: materialForm.materialType,
        description: materialForm.description.trim(),
        textContent:
          materialForm.materialType === MaterialType.Article
            ? materialForm.textContent
            : undefined,
        orderIndex: materials.length,
        file: materialForm.file ?? undefined,
      });

      if (
        materialForm.materialType !== MaterialType.Article &&
        materialForm.contentUrl
      ) {
        formData.append("contentUrl", materialForm.contentUrl);
      }

      const created = await createMaterial(formData);
      setMaterials((prev) => [...prev, created]);
      setMaterialForm({
        materialType: MaterialType.Article,
        description: "",
        textContent: "",
        contentUrl: "",
        file: null,
      });
      toast.success("Material added");
      setShowMaterialForm(false);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to add material"
      );
    } finally {
      setIsCreating(false);
    }
  };

  const handleMaterialDragStart = (materialId: string) => {
    setDraggedMaterialId(materialId);
  };

  const handleDragOver = (event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  };

  const handleMaterialDrop = async (targetMaterialId: string) => {
    if (!draggedMaterialId || draggedMaterialId === targetMaterialId || !selectedLessonId) return;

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
      await reorderMaterials(selectedLessonId, {
        orderedIds: normalizedMaterials.map((m) => m.materialId),
      });
      toast.success("Materials reordered");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to reorder materials");
    }
  };

  const handleDeleteMaterial = async (materialId: string) => {
    try {
      await deleteMaterial(materialId);
      setMaterials((prev) => prev.filter((m) => m.materialId !== materialId));
      toast.success("Material deleted");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to delete material"
      );
    }
  };

  const selectedLesson = lessons.find((l) => l.lessonId === selectedLessonId);

  return (
    <div className="space-y-6">
      <div className="mb-6">
        <h2 className="text-xl font-semibold">Add Materials</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Add articles, videos, and documents to each lesson. Select a module,
          then a lesson, and add materials below.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        {/* Sidebar: Module & Lesson Navigation */}
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
            Navigate
          </h3>
          {modules.map((mod) => {
            const modLessons = lessonsForModule(mod.moduleId);
            const isActive = selectedModuleId === mod.moduleId;
            return (
              <div key={mod.moduleId} className="space-y-1">
                <button
                  type="button"
                  onClick={() => setSelectedModuleId(mod.moduleId)}
                  className={cn(
                    "w-full flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm font-semibold transition",
                    isActive
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border bg-card hover:border-primary/40"
                  )}
                >
                  <BookOpen className="h-4 w-4 shrink-0" />
                  <span className="truncate">{mod.title}</span>
                </button>

                {isActive && (
                  <div className="ml-4 space-y-1 border-l-2 border-border pl-3">
                    {modLessons.length === 0 ? (
                      <p className="text-xs text-muted-foreground py-2">
                        No lessons
                      </p>
                    ) : (
                      modLessons.map((lesson) => (
                        <button
                          key={lesson.lessonId}
                          type="button"
                          onClick={() =>
                            setSelectedLessonId(lesson.lessonId)
                          }
                          className={cn(
                            "w-full truncate rounded-md px-3 py-1.5 text-left text-xs transition",
                            selectedLessonId === lesson.lessonId
                              ? "bg-primary/10 font-semibold text-primary"
                              : "text-muted-foreground hover:bg-muted hover:text-foreground"
                          )}
                        >
                          {lesson.title}
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Main Content: Material Form */}
        <div className="space-y-5">
          {selectedLesson ? (
            <>
              {/* Selected Lesson Badge */}
              <div className="rounded-lg border border-dashed border-border bg-muted/20 px-4 py-3 text-sm text-muted-foreground">
                Adding materials to:{" "}
                <span className="font-semibold text-foreground">
                  {selectedLesson.title}
                </span>
              </div>

              {/* Current Materials */}
              {isLoadingMaterials ? (
                <div className="rounded-lg border border-border bg-muted/20 p-4 text-sm text-muted-foreground">
                  Loading materials...
                </div>
              ) : materials.length > 0 ? (
                <div className="space-y-2">
                  <div className="space-y-2">
                    {materials.map((mat) => (
                      <div
                        key={mat.materialId}
                        draggable={true}
                        onDragStart={() => handleMaterialDragStart(mat.materialId)}
                        onDragOver={handleDragOver}
                        onDrop={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleMaterialDrop(mat.materialId);
                        }}
                        className={cn(
                          "flex items-start gap-3 rounded-lg border bg-background p-3 shadow-sm",
                          draggedMaterialId === mat.materialId
                            ? "border-primary border-dashed opacity-50"
                            : "border-border"
                        )}
                      >
                        <div className="mt-0.5 flex shrink-0 items-center gap-2">
                          <GripVertical className="h-4 w-4 cursor-grab text-muted-foreground hover:text-foreground active:cursor-grabbing" />
                          {mat.materialType === MaterialType.Article ? (
                            <FileText className="h-4 w-4 text-blue-500" />
                          ) : mat.materialType === MaterialType.Video ? (
                            <Video className="h-4 w-4 text-red-500" />
                          ) : (
                            <File className="h-4 w-4 text-amber-500" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium">
                            {mat.description}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {MATERIAL_TYPE_LABELS[mat.materialType]}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            handleDeleteMaterial(mat.materialId)
                          }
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

              {/* Material Form */}
              {showMaterialForm ? (
                <div className="rounded-xl border border-border bg-card p-5 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-semibold text-foreground">Add new material</h4>
                    <Button variant="ghost" size="sm" onClick={() => setShowMaterialForm(false)}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="space-y-2">
                    <Label>Material Type</Label>
                    <select
                      className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                      value={materialForm.materialType}
                      onChange={(e) =>
                        setMaterialForm((prev) => ({
                          ...prev,
                          materialType: Number(e.target.value) as MaterialTypeT,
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
                    <Label>Description *</Label>
                    <Input
                      value={materialForm.description}
                      onChange={(e) =>
                        setMaterialForm((prev) => ({
                          ...prev,
                          description: e.target.value,
                        }))
                      }
                      placeholder="What is this material about?"
                    />
                  </div>

                  {materialForm.materialType === MaterialType.Article ? (
                    <div className="space-y-2">
                      <Label>Article Content *</Label>
                      <TiptapEditor
                        content={materialForm.textContent}
                        onChange={(html) =>
                          setMaterialForm((prev) => ({
                            ...prev,
                            textContent: html,
                          }))
                        }
                      />
                    </div>
                  ) : (
                    <>
                      <div className="space-y-2">
                        <Label>URL</Label>
                        <Input
                          type="url"
                          value={materialForm.contentUrl}
                          onChange={(e) =>
                            setMaterialForm((prev) => ({
                              ...prev,
                              contentUrl: e.target.value,
                            }))
                          }
                          placeholder={
                            materialForm.materialType === MaterialType.Video
                              ? "https://youtube.com/watch?v=..."
                              : "https://example.com/document.pdf"
                          }
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Or Upload a File</Label>
                        <Input
                          type="file"
                          onChange={(e) =>
                            setMaterialForm((prev) => ({
                              ...prev,
                              file: e.target.files?.[0] ?? null,
                            }))
                          }
                          accept={
                            materialForm.materialType === MaterialType.File
                              ? ".pdf,.doc,.docx"
                              : undefined
                          }
                        />
                        {materialForm.file && (
                          <p className="text-xs text-muted-foreground">
                            {materialForm.file.name}
                          </p>
                        )}
                      </div>
                    </>
                  )}

                  <div className="flex justify-end gap-2">
                    <Button variant="outline" type="button" onClick={() => setShowMaterialForm(false)}>
                      Cancel
                    </Button>
                    <Button
                      onClick={handleCreateMaterial}
                      disabled={isCreating}
                      className="gap-2"
                    >
                      {isCreating ? (
                        <>
                          <Loader className="h-4 w-4 animate-spin" />
                          Adding...
                        </>
                      ) : (
                        <>
                          <Plus className="h-4 w-4" />
                          Add Material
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
            </>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-16 text-center text-muted-foreground">
              <BookOpen className="h-8 w-8 mb-3 opacity-40" />
              <p className="text-sm">Select a lesson from the sidebar to add materials.</p>
            </div>
          )}
        </div>
      </div>

      <div className="flex justify-end pt-4 border-t border-border">
        <Button onClick={onComplete} className="gap-2">
          <CheckCircle2 className="h-4 w-4" />
          Finish Course Creation
        </Button>
      </div>
    </div>
  );
}
