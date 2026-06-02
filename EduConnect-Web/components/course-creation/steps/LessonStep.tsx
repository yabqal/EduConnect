"use client";

import { useState } from "react";
import { Plus, GripVertical, CheckCircle2, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createLesson } from "@/lib/api/courses";
import type { CourseRecord, ModuleRecord, LessonRecord } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type LessonStepProps = {
  course: CourseRecord;
  modules: ModuleRecord[];
  initialLessons: LessonRecord[];
  onModulesChange: (modules: ModuleRecord[]) => void;
  onLessonsChange: (lessons: LessonRecord[], selectedModuleId: string | null) => void;
  onLessonsAdd: (lessons: LessonRecord[], selectedModuleId: string | null) => void;
};

export default function LessonStep({
  course,
  modules,
  initialLessons,
  onModulesChange,
  onLessonsChange,
  onLessonsAdd,
}: LessonStepProps) {
  const [lessons, setLessons] = useState<LessonRecord[]>(initialLessons);
  const [selectedModuleId, setSelectedModuleId] = useState<string | null>(
    modules[0]?.moduleId ?? null
  );
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [loading, setLoading] = useState(false);

  const lessonsForModule = (moduleId: string) =>
    lessons.filter((l) => l.moduleId === moduleId);

  const handleAddLesson = async () => {
    if (!selectedModuleId) {
      toast.error("Select a module first");
      return;
    }
    if (!title.trim()) {
      toast.error("Lesson title is required");
      return;
    }

    setLoading(true);
    try {
      const moduleLessons = lessonsForModule(selectedModuleId);
      const newLesson = await createLesson({
        moduleId: selectedModuleId,
        title: title.trim(),
        summary: summary.trim(),
        orderIndex: moduleLessons.length,
        lessonStatus: 0,
      });

      const created: LessonRecord = {
        ...newLesson,
        moduleId: selectedModuleId,
      };
      const updatedLessons = [...lessons, created];
      setLessons(updatedLessons);
      onLessonsChange(updatedLessons, selectedModuleId);
      setTitle("");
      setSummary("");
      toast.success("Lesson added successfully");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to add lesson");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="mb-6">
        <h2 className="text-xl font-semibold">Add Lessons</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Add lessons to each module. Select a module first, then create lessons for it.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        {/* Module Selector */}
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
            Modules
          </h3>
          <div className="space-y-2">
            {modules.map((mod) => {
              const count = lessonsForModule(mod.moduleId).length;
              return (
                <button
                  key={mod.moduleId}
                  type="button"
                  onClick={() => setSelectedModuleId(mod.moduleId)}
                  className={cn(
                    "w-full flex items-center gap-3 rounded-lg border px-3 py-3 text-left text-sm transition",
                    selectedModuleId === mod.moduleId
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border bg-card hover:border-primary/40"
                  )}
                >
                  <BookOpen className="h-4 w-4 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="truncate font-medium">{mod.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {count} lesson{count !== 1 ? "s" : ""}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Lesson Form + List */}
        <div className="space-y-5">
          {/* Add Lesson Form */}
          <div className="rounded-xl border border-border bg-card p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
              Adding to:
              <span className="text-foreground">
                {modules.find((m) => m.moduleId === selectedModuleId)?.title || "—"}
              </span>
            </div>
            <div className="space-y-2">
              <Label htmlFor="lesson-title">Lesson Title *</Label>
              <Input
                id="lesson-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. What is Machine Learning?"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="lesson-summary">Summary (Optional)</Label>
              <Textarea
                id="lesson-summary"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Brief overview of the lesson..."
                rows={3}
              />
            </div>
            <Button
              onClick={handleAddLesson}
              disabled={loading || !title.trim() || !selectedModuleId}
              className="w-full gap-2"
            >
              <Plus className="h-4 w-4" />
              {loading ? "Adding..." : "Add Lesson"}
            </Button>
          </div>

          {/* Lessons created for selected module */}
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
              Lessons in This Module ({lessonsForModule(selectedModuleId || "").length})
            </h3>
            {lessonsForModule(selectedModuleId || "").length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-10 text-center text-muted-foreground">
                <p className="text-sm">No lessons yet. Add one above.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {lessonsForModule(selectedModuleId || "").map((lesson, i) => (
                  <div
                    key={lesson.lessonId || i}
                    className="flex items-center gap-3 rounded-lg border border-border bg-background p-3 shadow-sm transition hover:border-primary/50"
                  >
                    <GripVertical className="h-4 w-4 text-muted-foreground" />
                    <div className="flex-1 min-w-0">
                      <p className="truncate text-sm font-semibold">{lesson.title}</p>
                      {lesson.summary && (
                        <p className="truncate text-xs text-muted-foreground">{lesson.summary}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex justify-end pt-4">
        <Button
          onClick={() => onLessonsAdd(lessons, selectedModuleId)}
          disabled={lessons.length === 0}
          className="gap-2"
        >
          <CheckCircle2 className="h-4 w-4" />
          Confirm Lessons
        </Button>
      </div>
    </div>
  );
}
