"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  ASSESSMENT_STATUS_LABELS,
  ASSESSMENT_TYPE_LABELS,
  AssessmentStatus,
  AssessmentType,
  QuestionType,
  type AssessmentStatusValue,
  type AssessmentTypeValue,
} from "@/lib/api/enums";
import {
  deleteAssessment,
  fetchAssessment,
  fetchAssessmentQuestions,
  normalizeQuestionsForPayload,
  updateAssessment,
  type AssessmentRecord,
  type QuestionRecord,
  type UpdateAssessmentPayload,
} from "@/lib/api/assessment";
import QuestionBuilder from "./QuestionBuilder";

const toDateTimeLocal = (iso?: string | null) => {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
};

const toIso = (value: string) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
};

type AssessmentEditorProps = {
  assessmentId: string;
  basePath: "/admin" | "/instructor" | "/institution";
};

export default function AssessmentEditor({ assessmentId, basePath }: AssessmentEditorProps) {
  const [assessment, setAssessment] = useState<AssessmentRecord | null>(null);
  const [questions, setQuestions] = useState<QuestionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    assessmentType: AssessmentType.Quiz as AssessmentTypeValue,
    assessmentStatus: AssessmentStatus.Draft as AssessmentStatusValue,
    autoGrade: false,
    maxScore: 100,
    passingScore: 50,
    dueDate: "",
    timeLimitMinutes: "",
    maxAttempts: 3,
    isScheduled: false,
    hasDeadline: false,
  });

  const backHref = useMemo(() => {
    if (!assessment?.courseId) return `${basePath}/courses`;
    return `${basePath}/courses/${assessment.courseId}`;
  }, [assessment?.courseId, basePath]);

  const isExam = form.assessmentType === AssessmentType.Exam;
  const isAssignment = form.assessmentType === AssessmentType.Assignment;

  const load = async () => {
    setLoading(true);
    try {
      const [assessmentData, questionData] = await Promise.all([
        fetchAssessment(assessmentId),
        fetchAssessmentQuestions(assessmentId),
      ]);
      setAssessment(assessmentData);
      setQuestions(questionData);
      setForm({
        title: assessmentData.title ?? "",
        description: assessmentData.description ?? "",
        assessmentType: (assessmentData.assessmentType ?? AssessmentType.Quiz) as AssessmentTypeValue,
        assessmentStatus: (assessmentData.assessmentStatus ?? AssessmentStatus.Draft) as AssessmentStatusValue,
        autoGrade: Boolean(assessmentData.autoGrade),
        maxScore: assessmentData.maxScore ?? 100,
        passingScore: assessmentData.passingScore ?? 50,
        dueDate: toDateTimeLocal(assessmentData.dueDate),
        timeLimitMinutes:
          assessmentData.timeLimitMinutes != null && assessmentData.timeLimitMinutes !== 0
            ? String(assessmentData.timeLimitMinutes)
            : "",
        maxAttempts: assessmentData.maxAttempts ?? 3,
        isScheduled: Boolean(assessmentData.isScheduled),
        hasDeadline: Boolean(assessmentData.hasDeadline),
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Unable to load assessment.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assessmentId]);

  const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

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
      const payload: UpdateAssessmentPayload = {
        title: form.title,
        description: form.description,
        assessmentType: form.assessmentType,
        assessmentStatus: form.assessmentStatus,
        autoGrade: form.autoGrade,
        maxScore: Number(form.maxScore),
        passingScore: Number(form.passingScore),
        isScheduled: isExam ? form.isScheduled : false,
        hasDeadline: form.hasDeadline || (isExam && form.isScheduled),
        dueDate: toIso(form.dueDate),
        timeLimitMinutes: form.timeLimitMinutes ? Number(form.timeLimitMinutes) : null,
        maxAttempts: Number(form.maxAttempts),
        questions: normalizeQuestionsForPayload(questions),
      };
      const updated = await updateAssessment(assessmentId, payload);
      setAssessment(updated);
      toast.success("Assessment updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm("Delete this assessment?")) return;
    setSaving(true);
    try {
      await deleteAssessment(assessmentId);
      toast.success("Assessment deleted");
      window.location.href = backHref;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p className="text-sm text-muted-foreground">Loading assessment...</p>;
  }

  if (!assessment) {
    return <p className="text-sm text-destructive">Assessment not found.</p>;
  }

  return (
    <div className="space-y-6">
      <Link href={backHref} className="text-sm text-primary hover:underline">
        Back to course
      </Link>

      <div className="soft-panel p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold">Assessment settings</h2>
            <p className="text-sm text-muted-foreground">Update metadata, scheduling, and availability.</p>
          </div>
          <Button variant="destructive" onClick={handleDelete} disabled={saving}>
            Delete assessment
          </Button>
        </div>

        <form onSubmit={handleSave} className="mt-6 space-y-4">
          <div className="space-y-2">
            <Label>Title</Label>
            <Input
              value={form.title}
              onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
              required
            />
          </div>
          <div className="space-y-2">
            <Label>Description</Label>
            <Textarea
              value={form.description}
              onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
              rows={4}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Type</Label>
              <select
                className="h-10 w-full rounded-md border border-input px-3 text-sm"
                value={form.assessmentType}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    assessmentType: Number(e.target.value) as AssessmentTypeValue,
                  }))
                }
              >
                {ASSESSMENT_TYPE_LABELS.map((label, index) => (
                  <option key={label} value={index}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <select
                className="h-10 w-full rounded-md border border-input px-3 text-sm"
                value={form.assessmentStatus}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    assessmentStatus: Number(e.target.value) as AssessmentStatusValue,
                  }))
                }
              >
                {ASSESSMENT_STATUS_LABELS.map((label, index) => (
                  <option key={label} value={index}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label>Max score</Label>
              <Input
                type="number"
                min={0}
                value={form.maxScore}
                onChange={(e) => setForm((prev) => ({ ...prev, maxScore: Number(e.target.value) }))}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Passing score</Label>
              <Input
                type="number"
                min={0}
                value={form.passingScore}
                onChange={(e) => setForm((prev) => ({ ...prev, passingScore: Number(e.target.value) }))}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Max attempts</Label>
              <Input
                type="number"
                min={1}
                value={form.maxAttempts}
                onChange={(e) => setForm((prev) => ({ ...prev, maxAttempts: Number(e.target.value) }))}
                required
              />
            </div>
          </div>

          {isExam ? (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.isScheduled}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    isScheduled: e.target.checked,
                    hasDeadline: e.target.checked ? true : prev.hasDeadline,
                  }))
                }
              />
              Scheduled exam
            </label>
          ) : null}

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.hasDeadline}
              onChange={(e) => setForm((prev) => ({ ...prev, hasDeadline: e.target.checked }))}
            />
            Enforce submission deadline
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>{isExam && form.isScheduled ? "Exam date & time" : "Due date"}</Label>
              <Input
                type="datetime-local"
                value={form.dueDate}
                onChange={(e) => setForm((prev) => ({ ...prev, dueDate: e.target.value }))}
              />
            </div>
            {!isAssignment ? (
              <div className="space-y-2">
                <Label>Time limit (minutes)</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.timeLimitMinutes}
                  onChange={(e) => setForm((prev) => ({ ...prev, timeLimitMinutes: e.target.value }))}
                  placeholder="Leave empty for no limit"
                />
              </div>
            ) : null}
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.autoGrade}
              onChange={(e) => setForm((prev) => ({ ...prev, autoGrade: e.target.checked }))}
            />
            Auto-grade
          </label>
          <div className="flex flex-wrap gap-3">
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save changes"}
            </Button>
            <Button type="button" variant="outline" onClick={load} disabled={saving}>
              Refresh
            </Button>
          </div>
        </form>
      </div>

      {!isAssignment ? (
        <div className="soft-panel p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-lg font-semibold">Questions</h3>
            <span className="text-sm text-muted-foreground">{questions.length} total</span>
          </div>
          <QuestionBuilder questions={questions} onChange={setQuestions} />
          <div className="mt-4">
            <Button
              type="button"
              disabled={saving}
              onClick={async () => {
                setSaving(true);
                try {
                  await updateAssessment(assessmentId, {
                    questions: normalizeQuestionsForPayload(questions),
                  });
                  toast.success("Questions saved");
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : "Failed to save questions");
                } finally {
                  setSaving(false);
                }
              }}
            >
              Save questions only
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
