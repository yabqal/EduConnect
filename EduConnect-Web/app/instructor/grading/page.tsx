"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import PageHeader from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { fetchAssessmentsByCourse } from "@/lib/api/assessment";
import { fetchSubmissionsByAssessment, gradeSubmission, type SubmissionRecord } from "@/lib/api/submission";
import { searchCourses } from "@/lib/api/courses";
import { SubmissionStatus } from "@/lib/api/enums";

export default function InstructorGradingPage() {
  const [assessmentId, setAssessmentId] = useState("");
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);
  const [selected, setSelected] = useState<SubmissionRecord | null>(null);
  const [score, setScore] = useState("");
  const [feedback, setFeedback] = useState("");

  const loadSubmissions = async () => {
    if (!assessmentId) return;
    try {
      const rows = await fetchSubmissionsByAssessment(assessmentId);
      setSubmissions(rows);
      setSelected(rows.find((s) => s.status === SubmissionStatus.Submitted) ?? rows[0] ?? null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load");
    }
  };

  useEffect(() => {
    searchCourses({ pageSize: 5 }).then(async (r) => {
      const courseId = r.items[0]?.courseId;
      if (!courseId) return;
      const assessments = await fetchAssessmentsByCourse(courseId);
      if (assessments[0]) setAssessmentId(assessments[0].assessmentId);
    });
  }, []);

  useEffect(() => {
    if (assessmentId) loadSubmissions();
  }, [assessmentId]);

  let answersPreview = "";
  if (selected?.answersJson) {
    try {
      answersPreview = JSON.stringify(JSON.parse(selected.answersJson), null, 2);
    } catch {
      answersPreview = selected.answersJson;
    }
  }

  return (
    <div>
      <PageHeader title="Grade submissions" description="Review learner answers and assign scores." />
      <div className="mb-4 flex gap-2">
        <Input
          placeholder="Assessment ID"
          value={assessmentId}
          onChange={(e) => setAssessmentId(e.target.value)}
          className="max-w-md"
        />
        <Button onClick={loadSubmissions}>Load</Button>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="soft-panel max-h-[480px] overflow-y-auto divide-y divide-border">
          {submissions.map((s) => (
            <button
              key={s.submissionId}
              type="button"
              className={`w-full px-4 py-3 text-left text-sm hover:bg-muted/50 ${
                selected?.submissionId === s.submissionId ? "bg-muted" : ""
              }`}
              onClick={() => setSelected(s)}
            >
              <span className="font-medium">{s.learnerId.slice(0, 8)}…</span>
              <span className="ml-2 text-muted-foreground">Score: {s.score ?? "—"}</span>
            </button>
          ))}
          {submissions.length === 0 ? (
            <p className="p-6 text-center text-muted-foreground">No submissions</p>
          ) : null}
        </div>
        <div className="soft-panel p-6">
          {selected ? (
            <>
              <h3 className="font-semibold">Submission {selected.submissionId.slice(0, 8)}…</h3>
              <pre className="mt-4 max-h-48 overflow-auto rounded bg-muted p-3 text-xs">
                {answersPreview || selected.content || "No answers"}
              </pre>
              <form
                className="mt-4 space-y-4"
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await gradeSubmission(selected.submissionId, Number(score), feedback);
                    toast.success("Graded");
                    loadSubmissions();
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : "Failed");
                  }
                }}
              >
                <div className="space-y-2">
                  <Label>Score</Label>
                  <Input type="number" value={score} onChange={(e) => setScore(e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label>Feedback</Label>
                  <Input value={feedback} onChange={(e) => setFeedback(e.target.value)} />
                </div>
                <Button type="submit">Submit grade</Button>
              </form>
            </>
          ) : (
            <p className="text-muted-foreground">Select a submission</p>
          )}
        </div>
      </div>
    </div>
  );
}
