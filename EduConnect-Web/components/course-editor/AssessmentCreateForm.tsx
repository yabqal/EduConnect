"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ASSESSMENT_STATUS_LABELS,
  ASSESSMENT_TYPE_LABELS,
  AssessmentStatus,
  AssessmentType,
  QuestionType,
  type AssessmentStatusValue,
  type AssessmentTypeValue,
  type QuestionTypeValue,
} from "@/lib/api/enums";
import {
  createAssessment,
  normalizeQuestionsForPayload,
  type QuestionRecord,
} from "@/lib/api/assessment";
import QuestionBuilder from "./QuestionBuilder";

export type LessonOption = {
  lessonId: string;
  title: string;
  moduleTitle?: string;
};

type AssessmentCreateFormProps = {
  courseId: string;
  lessons?: LessonOption[];
  defaultAssessmentType?: AssessmentTypeValue;
  onCreated?: () => void;
  onCancel?: () => void;
};

const emptyQuestion = (): QuestionRecord => ({
  text: "",
  questionType: QuestionType.MultipleChoice as QuestionTypeValue,
  options: ["", ""],
  correctAnswer: "",
  points: 10,
  orderIndex: 0,
});

export default function AssessmentCreateForm({
  courseId,
  lessons = [],
  defaultAssessmentType = AssessmentType.Quiz,
  onCreated,
  onCancel,
}: AssessmentCreateFormProps) {
  const [form, setForm] = useState({
    title: "",
    description: "",
    assessmentType: defaultAssessmentType as AssessmentTypeValue,
    assessmentStatus: AssessmentStatus.Draft as AssessmentStatusValue,
    lessonId: "",
    autoGrade: true,
    maxScore: 100,
    passingScore: 50,
    dueDate: "",
    timeLimitMinutes: "",
    maxAttempts: 3,
    isScheduled: false,
    hasDeadline: false,
  });
  const [questions, setQuestions] = useState<QuestionRecord[]>([emptyQuestion()]);
  const [saving, setSaving] = useState(false);

  const isAssignment = form.assessmentType === AssessmentType.Assignment;
  const isExam = form.assessmentType === AssessmentType.Exam;
  const requiresQuestions = !isAssignment;

  const lessonOptions = useMemo(
    () =>
      lessons.map((lesson) => ({
        value: lesson.lessonId,
        label: lesson.moduleTitle ? `${lesson.moduleTitle} · ${lesson.title}` : lesson.title,
      })),
    [lessons]
  );

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    const cleanedQuestions = normalizeQuestionsForPayload(questions);
    if (requiresQuestions && cleanedQuestions.length === 0) {
      toast.error("Add at least one question for quizzes and exams");
      return;
    }

    if (isExam && form.isScheduled && !form.dueDate) {
      toast.error("Scheduled exams require a date and time");
      return;
    }

    if (form.hasDeadline && !form.dueDate) {
      toast.error("Set a due date when using a submission deadline");
      return;
    }

    setSaving(true);
    try {
      await createAssessment({
        courseId,
        lessonId: form.lessonId || undefined,
        title: form.title.trim(),
        description: form.description,
        assessmentType: form.assessmentType,
        assessmentStatus: form.assessmentStatus,
        autoGrade: form.autoGrade,
        maxScore: form.maxScore,
        passingScore: form.passingScore,
        isScheduled: isExam ? form.isScheduled : false,
        hasDeadline: form.hasDeadline || (isExam && form.isScheduled),
        dueDate: form.dueDate ? new Date(form.dueDate).toISOString() : null,
        timeLimitMinutes: form.timeLimitMinutes ? Number(form.timeLimitMinutes) : null,
        maxAttempts: form.maxAttempts,
        questions: cleanedQuestions,
      });
      toast.success(`${ASSESSMENT_TYPE_LABELS[form.assessmentType]} created`);
      onCreated?.();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to create assessment");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="soft-panel space-y-4 p-6">
      <div className="space-y-2">
        <Label>Title</Label>
        <Input
          value={form.title}
          onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
          required
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Type</Label>
          <Select
            value={String(form.assessmentType)}
            onValueChange={(value) => {
              const assessmentType = Number(value) as AssessmentTypeValue;
              setForm((prev) => ({
                ...prev,
                assessmentType,
                isScheduled: assessmentType === AssessmentType.Exam ? prev.isScheduled : false,
                hasDeadline:
                  assessmentType === AssessmentType.Assignment ? true : prev.hasDeadline,
              }));
            }}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ASSESSMENT_TYPE_LABELS.map((label, index) => (
                <SelectItem key={label} value={String(index)}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Status</Label>
          <Select
            value={String(form.assessmentStatus)}
            onValueChange={(value) =>
              setForm((prev) => ({
                ...prev,
                assessmentStatus: Number(value) as AssessmentStatusValue,
              }))
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ASSESSMENT_STATUS_LABELS.map((label, index) => (
                <SelectItem key={label} value={String(index)}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {lessonOptions.length > 0 ? (
        <div className="space-y-2">
          <Label>Link to lesson (optional)</Label>
          <Select
            value={form.lessonId || "__none__"}
            onValueChange={(value) =>
              setForm((prev) => ({ ...prev, lessonId: value === "__none__" ? "" : value }))
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="Course-wide" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__none__">Course-wide (no lesson)</SelectItem>
              {lessonOptions.map((lesson) => (
                <SelectItem key={lesson.value} value={lesson.value}>
                  {lesson.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}

      <div className="space-y-2">
        <Label>Description</Label>
        <Textarea
          value={form.description}
          onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
          rows={3}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label>Max score</Label>
          <Input
            type="number"
            min={0}
            value={form.maxScore}
            onChange={(event) => setForm((prev) => ({ ...prev, maxScore: Number(event.target.value) }))}
            required
          />
        </div>
        <div className="space-y-2">
          <Label>Passing score</Label>
          <Input
            type="number"
            min={0}
            value={form.passingScore}
            onChange={(event) => setForm((prev) => ({ ...prev, passingScore: Number(event.target.value) }))}
            required
          />
        </div>
        <div className="space-y-2">
          <Label>Max attempts</Label>
          <Input
            type="number"
            min={1}
            value={form.maxAttempts}
            onChange={(event) => setForm((prev) => ({ ...prev, maxAttempts: Number(event.target.value) }))}
            required
          />
        </div>
      </div>

      {isExam ? (
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.isScheduled}
            onChange={(event) =>
              setForm((prev) => ({
                ...prev,
                isScheduled: event.target.checked,
                hasDeadline: event.target.checked ? true : prev.hasDeadline,
              }))
            }
          />
          Scheduled exam (notifies enrolled learners)
        </label>
      ) : null}

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={form.hasDeadline}
          onChange={(event) => setForm((prev) => ({ ...prev, hasDeadline: event.target.checked }))}
        />
        Enforce submission deadline
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>{isExam && form.isScheduled ? "Exam date & time" : "Due date"}</Label>
          <Input
            type="datetime-local"
            value={form.dueDate}
            onChange={(event) => setForm((prev) => ({ ...prev, dueDate: event.target.value }))}
          />
        </div>
        {!isAssignment ? (
          <div className="space-y-2">
            <Label>Time limit (minutes)</Label>
            <Input
              type="number"
              min={0}
              value={form.timeLimitMinutes}
              onChange={(event) => setForm((prev) => ({ ...prev, timeLimitMinutes: event.target.value }))}
              placeholder="Leave empty for no limit"
            />
          </div>
        ) : null}
      </div>

      {requiresQuestions ? (
        <div className="space-y-3">
          <h3 className="text-lg font-semibold">Questions</h3>
          <p className="text-sm text-muted-foreground">
            Multiple-choice questions support several options; learners select one correct answer.
          </p>
          <QuestionBuilder questions={questions} onChange={setQuestions} />
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-border bg-muted/20 p-4 text-sm text-muted-foreground">
          Assignments accept PDF submissions from learners. You can add rubric notes in the description.
        </p>
      )}

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={form.autoGrade}
          onChange={(event) => setForm((prev) => ({ ...prev, autoGrade: event.target.checked }))}
        />
        Auto-grade when questions are present
      </label>

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={saving}>
          {saving ? "Creating…" : "Create assessment"}
        </Button>
        {onCancel ? (
          <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>
            Cancel
          </Button>
        ) : null}
      </div>
    </form>
  );
}
