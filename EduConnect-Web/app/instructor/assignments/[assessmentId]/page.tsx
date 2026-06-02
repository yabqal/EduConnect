"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FileText } from "lucide-react";
import { useParams } from "next/navigation";
import { toast } from "sonner";

import PageHeader from "@/components/shared/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { fetchAssessment } from "@/lib/api/assessment";
import { getApiBaseUrl } from "@/lib/api/client";
import { SUBMISSION_STATUS_LABELS } from "@/lib/api/enums";
import {
  fetchSubmissionsByAssessment,
  gradeSubmission,
  type SubmissionRecord,
} from "@/lib/api/submission";

const resolveFileUrl = (fileUrl?: string) => {
  if (!fileUrl) return null;
  if (fileUrl.startsWith("http://") || fileUrl.startsWith("https://")) return fileUrl;
  const base = getApiBaseUrl().replace(/\/$/, "");
  return `${base}${fileUrl.startsWith("/") ? fileUrl : `/${fileUrl}`}`;
};

export default function AssessmentSubmissionsPage() {
  const params = useParams();
  const rawId = params?.assessmentId;
  const assessmentId = Array.isArray(rawId) ? rawId[0] : rawId ?? "";

  const [assessment, setAssessment] = useState<Awaited<ReturnType<typeof fetchAssessment>> | null>(null);
  const [subs, setSubs] = useState<SubmissionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [gradingId, setGradingId] = useState<string | null>(null);
  const [score, setScore] = useState("");
  const [feedback, setFeedback] = useState("");

  const reload = async () => {
    if (!assessmentId) return;
    setLoading(true);
    try {
      const [assessmentData, submissions] = await Promise.all([
        fetchAssessment(assessmentId),
        fetchSubmissionsByAssessment(assessmentId),
      ]);
      setAssessment(assessmentData);
      setSubs(submissions);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load submissions");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assessmentId]);

  const handleGrade = async (submissionId: string) => {
    const numericScore = Number(score);
    if (Number.isNaN(numericScore)) {
      toast.error("Enter a valid score");
      return;
    }
    try {
      await gradeSubmission(submissionId, numericScore, feedback);
      toast.success("Submission graded");
      setGradingId(null);
      setScore("");
      setFeedback("");
      await reload();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Grading failed");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={assessment?.title ?? "Submissions"}
        description={assessment?.description ?? "Learner submissions for this assessment."}
        action={
          assessment?.courseId ? (
            <Button variant="outline" asChild>
              <Link href={`/instructor/courses/${assessment.courseId}`}>Back to course</Link>
            </Button>
          ) : null
        }
      />

      <div className="soft-panel">
        {loading ? (
          <p className="p-6 text-center text-muted-foreground">Loading submissions…</p>
        ) : subs.length === 0 ? (
          <p className="p-6 text-center text-muted-foreground">No submissions yet</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full table-auto text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs text-muted-foreground">
                  <th className="px-4 py-3">Learner</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Score</th>
                  <th className="px-4 py-3">Submitted</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {subs.map((submission) => {
                  const fileHref = resolveFileUrl(submission.fileUrl);
                  return (
                    <tr key={submission.submissionId} className="border-t border-border">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-muted-foreground" />
                          <span>{submission.learnerName || submission.learnerId.slice(0, 8)}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="secondary">
                          {SUBMISSION_STATUS_LABELS[submission.status] ?? submission.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">{submission.score ?? "—"}</td>
                      <td className="px-4 py-3">
                        {submission.submittedAt
                          ? new Date(submission.submittedAt).toLocaleString()
                          : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-2">
                          {fileHref ? (
                            <Button size="sm" variant="outline" asChild>
                              <a href={fileHref} target="_blank" rel="noreferrer">
                                Download
                              </a>
                            </Button>
                          ) : null}
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setGradingId(submission.submissionId);
                              setScore(submission.score != null ? String(submission.score) : "");
                              setFeedback(submission.feedback ?? "");
                            }}
                          >
                            Grade
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {gradingId ? (
        <div className="soft-panel space-y-4 p-6">
          <h3 className="font-semibold">Grade submission</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Score</Label>
              <Input
                type="number"
                min={0}
                value={score}
                onChange={(event) => setScore(event.target.value)}
              />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label>Feedback</Label>
              <Input value={feedback} onChange={(event) => setFeedback(event.target.value)} />
            </div>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => handleGrade(gradingId)}>Save grade</Button>
            <Button variant="outline" onClick={() => setGradingId(null)}>
              Cancel
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
