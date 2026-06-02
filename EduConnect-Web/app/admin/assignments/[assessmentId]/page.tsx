"use client";

import { use, useEffect, useState } from "react";
import { FileText, CheckCircle, Clock } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";

import PageHeader from "@/components/shared/PageHeader";
import { fetchAssessment } from "@/lib/api/assessment";
import { fetchSubmissionsByAssessment, gradeSubmission } from "@/lib/api/submission";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import { useParams } from "next/navigation";

export default function AdminAssessmentSubmissions() {
  const params = useParams();
  const rawId = params?.assessmentId;
  const assessmentId = Array.isArray(rawId) ? rawId[0] : rawId ?? "";
  const [assessment, setAssessment] = useState<any | null>(null);
  const [subs, setSubs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = async () => {
    setLoading(true);
    try {
      const [a, s] = await Promise.all([
        fetchAssessment(assessmentId).catch(() => null),
        fetchSubmissionsByAssessment(assessmentId).catch(() => []),
      ]);
      setAssessment(a);
      setSubs(s);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assessmentId]);

  return (
    <div>
      <div className="mb-4">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/admin/assignments">← Back to Assignments</Link>
        </Button>
      </div>
      <PageHeader
        title={assessment?.title ?? "Submissions"}
        description={assessment?.description ?? "Review all learner submissions for this assessment."}
      />

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-xl bg-muted/40" />
          ))}
        </div>
      ) : (
        <div className="soft-panel overflow-hidden">
          {subs.length === 0 ? (
            <p className="p-10 text-center text-muted-foreground">No submissions yet for this assessment.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full table-auto text-sm">
                <thead className="border-b border-border bg-muted/50">
                  <tr>
                    <th className="px-5 py-3 text-left font-medium">Learner</th>
                    <th className="px-5 py-3 text-left font-medium">Submitted</th>
                    <th className="px-5 py-3 text-left font-medium">Score</th>
                    <th className="px-5 py-3 text-left font-medium">Status</th>
                    <th className="px-5 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {subs.map((s) => {
                    const isGraded = s.status === 2;
                    return (
                      <tr key={s.submissionId} className="border-t border-border">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EAF4FA] text-xs font-bold text-[#5798BF]">
                              {(s.learnerName ?? "?")[0]?.toUpperCase()}
                            </div>
                            <span className="font-medium">{s.learnerName ?? "Unknown Learner"}</span>
                          </div>
                        </td>
                        <td className="px-5 py-4 text-muted-foreground">
                          {s.submittedAt ? new Date(s.submittedAt).toLocaleString() : "—"}
                        </td>
                        <td className="px-5 py-4 font-semibold">
                          {s.score != null ? `${s.score}` : "—"}
                        </td>
                        <td className="px-5 py-4">
                          {isGraded ? (
                            <Badge variant="success" className="flex w-fit items-center gap-1">
                              <CheckCircle className="h-3 w-3" /> Graded
                            </Badge>
                          ) : (
                            <Badge variant="warning" className="flex w-fit items-center gap-1">
                              <Clock className="h-3 w-3" /> Pending
                            </Badge>
                          )}
                        </td>
                        <td className="px-5 py-4 text-right">
                          {!isGraded && (
                            <Button
                              size="sm"
                              onClick={async () => {
                                try {
                                  await gradeSubmission(s.submissionId, 100, "Admin graded");
                                  toast.success("Marked as graded");
                                  reload();
                                } catch (err) {
                                  toast.error(err instanceof Error ? err.message : "Failed");
                                }
                              }}
                            >
                              Mark graded
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
