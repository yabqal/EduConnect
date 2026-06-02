"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Calendar, Eye, User, ClipboardList } from "lucide-react";

import PageHeader from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { fetchAllAssessments } from "@/lib/api/assessment";
import { fetchSubmissionsByAssessment } from "@/lib/api/submission";

export default function AdminAssignmentsPage() {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    fetchAllAssessments()
      .then(async (assessments) => {
        const all: any[] = [];
        await Promise.all(
          assessments.map(async (assessment) => {
            const subs = await fetchSubmissionsByAssessment(assessment.assessmentId).catch(() => []);
            all.push({
              assessment,
              submissionsCount: subs.length,
              ungraded: subs.filter((s: any) => s.status !== 2).length,
            });
          })
        );
        if (mounted) {
          setRows(all);
          setLoading(false);
        }
      })
      .catch(() => {
        if (mounted) {
          setRows([]);
          setLoading(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div>
      <PageHeader title="Assignments" description="Review submissions for all assessments across the platform." />

      {loading ? (
        <div className="grid gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-[18px] bg-muted/40" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="soft-panel flex flex-col items-center justify-center p-12 text-center">
          <ClipboardList className="mb-3 h-10 w-10 text-muted-foreground/40" />
          <p className="font-medium text-muted-foreground">No assignments yet</p>
          <p className="mt-1 text-sm text-muted-foreground">Assessments with submissions will appear here.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {rows.map((row) => (
            <div
              key={row.assessment.assessmentId}
              className="soft-panel flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-semibold text-foreground">{row.assessment.title}</h3>
                {row.assessment.description && (
                  <p className="mt-1 text-sm text-muted-foreground line-clamp-1">
                    {row.assessment.description}
                  </p>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" />
                    {row.assessment.dueDate
                      ? new Date(row.assessment.dueDate).toLocaleDateString()
                      : "No due date"}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5" />
                    {row.submissionsCount} submission{row.submissionsCount !== 1 ? "s" : ""}
                  </span>
                  {row.ungraded > 0 && (
                    <Badge variant="warning" className="text-xs">
                      {row.ungraded} ungraded
                    </Badge>
                  )}
                  {row.ungraded === 0 && row.submissionsCount > 0 && (
                    <Badge variant="success" className="text-xs">
                      All graded
                    </Badge>
                  )}
                </div>
              </div>
              <Button variant="outline" asChild className="shrink-0">
                <Link href={`/admin/assignments/${row.assessment.assessmentId}`}>
                  <Eye className="mr-2 h-4 w-4" /> View submissions
                </Link>
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
