"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BadgeCheck, Calendar, Clipboard, Eye, Plus, User } from "lucide-react";

import PageHeader from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { getCourseByInstructorId } from "@/lib/api/courses";
import { getAuthToken } from "@/lib/auth/session";
import { getUserIdFromToken } from "@/lib/auth/jwt";
import { fetchAssessmentsByCourse } from "@/lib/api/assessment";
import { fetchSubmissionsByAssessment } from "@/lib/api/submission";
import { Badge } from "@/components/ui/badge";

export default function InstructorAssignmentsPage() {
  const [assessments, setAssessments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const stats = {
    assessments: assessments.length,
    submissions: assessments.reduce((s, a) => s + (a.submissionsCount || 0), 0),
    ungraded: assessments.reduce((s, a) => s + (a.ungraded || 0), 0),
    graded: assessments.reduce((s, a) => s + ((a.submissionsCount || 0) - (a.ungraded || 0)), 0),
  };

  useEffect(() => {
    let mounted = true;

    const token = getAuthToken();
    const id = token ? getUserIdFromToken(token) : null;
    if (!id) return;

    (async () => {
      try {
        const owned = await getCourseByInstructorId(id).catch(() => []);
        const all: any[] = [];

        await Promise.all(
          owned.map(async (c: any) => {
            const a = await fetchAssessmentsByCourse(c.courseId).catch(() => []);
            for (const item of a) {
              const subs = await fetchSubmissionsByAssessment(item.assessmentId).catch(() => []);
              all.push({ course: c, assessment: item, submissionsCount: subs.length, ungraded: subs.filter((s: any) => s.status !== 2).length });
            }
          })
        );

        if (mounted) setAssessments(all);
      } catch (err) {
        // ignore
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div>
      <PageHeader
        title="Submissions"
        description="Review learner submissions and open the assessment builder to add quizzes, assignments, or exams."
        action={
          <Button asChild>
            <Link href="/instructor/assessments/create">
              <Plus className="mr-2 h-4 w-4" />
              Create assessment
            </Link>
          </Button>
        }
      />

      <div className="mb-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="soft-panel flex items-center gap-3 p-4">
          <div className="rounded-2xl bg-violet-500/10 p-3 text-violet-600">
            <Clipboard className="h-5 w-5" />
          </div>
          <div>
            <div className="text-2xl font-semibold">{stats.assessments}</div>
            <div className="text-xs text-muted-foreground">Assessments</div>
          </div>
        </div>
        <div className="soft-panel flex items-center gap-3 p-4">
          <div className="rounded-2xl bg-emerald-500/10 p-3 text-emerald-600">
            <User className="h-5 w-5" />
          </div>
          <div>
            <div className="text-2xl font-semibold">{stats.submissions}</div>
            <div className="text-xs text-muted-foreground">Submissions</div>
          </div>
        </div>
        <div className="soft-panel flex items-center gap-3 p-4">
          <div className="rounded-2xl bg-amber-500/10 p-3 text-amber-600">
            <Eye className="h-5 w-5" />
          </div>
          <div>
            <div className="text-2xl font-semibold">{stats.ungraded}</div>
            <div className="text-xs text-muted-foreground">Ungraded</div>
          </div>
        </div>
        <div className="soft-panel flex items-center gap-3 p-4">
          <div className="rounded-2xl bg-sky-500/10 p-3 text-sky-600">
            <BadgeCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="text-2xl font-semibold">{stats.graded}</div>
            <div className="text-xs text-muted-foreground">Graded</div>
          </div>
        </div>
      </div>

      <div className="grid gap-4">
        {loading ? (
          <p className="p-6 text-center text-muted-foreground">Loading assignments…</p>
        ) : assessments.length === 0 ? (
          <p className="p-6 text-center text-muted-foreground">No assignments yet</p>
        ) : (
          <div className="grid gap-4">
            {assessments.map((row) => (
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
    </div>
  );
}
