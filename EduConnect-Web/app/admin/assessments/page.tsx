"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import PageHeader from "@/components/shared/PageHeader";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ASSESSMENT_STATUS_LABELS, ASSESSMENT_TYPE_LABELS } from "@/lib/api/enums";
import { fetchAllAssessments, type AssessmentRecord } from "@/lib/api/assessment";

export default function AdminAssessmentsPage() {
  const [rows, setRows] = useState<AssessmentRecord[]>([]);
  const [query, setQuery] = useState("");
  const [courseNameFilter, setCourseNameFilter] = useState("");
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      setRows(await fetchAllAssessments());
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const cn = courseNameFilter.trim().toLowerCase();
    return rows.filter((row) => {
      // filter by course name (courseTitle field on the record)
      if (cn && !(row.courseTitle ?? "").toLowerCase().includes(cn)) return false;
      if (!q) return true;
      return (
        row.title.toLowerCase().includes(q) ||
        (row.description ?? "").toLowerCase().includes(q)
      );
    });
  }, [rows, query, courseNameFilter]);

  return (
    <div>
      <PageHeader
        title="Assessments"
        description="Review and manage all assessments across the platform."
        action={
          <Button variant="outline" onClick={load} disabled={loading}>
            {loading ? "Refreshing..." : "Refresh"}
          </Button>
        }
      />
      <div className="mb-4 flex flex-wrap gap-3">
        <Input
          placeholder="Search by title or description"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="max-w-sm"
        />
        <Input
          placeholder="Filter by course name"
          value={courseNameFilter}
          onChange={(e) => setCourseNameFilter(e.target.value)}
          className="max-w-sm"
        />
      </div>
      {loading ? (
        <div className="space-y-3">
          {[1,2,3].map(i => <div key={i} className="h-16 animate-pulse rounded-xl bg-muted/40" />)}
        </div>
      ) : (
        <div className="soft-panel overflow-x-auto">
          <table className="w-full min-w-[680px] text-sm">
            <thead className="border-b border-border bg-muted/50">
              <tr>
                <th className="px-5 py-3 text-left font-medium">Title</th>
                <th className="px-5 py-3 text-left font-medium">Course</th>
                <th className="px-5 py-3 text-left font-medium">Type</th>
                <th className="px-5 py-3 text-left font-medium">Status</th>
                <th className="px-5 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-muted-foreground">No assessments found.</td>
                </tr>
              ) : (
                filtered.map((assessment) => (
                  <tr key={assessment.assessmentId} className="border-b border-border">
                    <td className="px-5 py-4">
                      <p className="font-medium">{assessment.title}</p>
                      {assessment.description && (
                        <p className="text-xs text-muted-foreground line-clamp-1">{assessment.description}</p>
                      )}
                    </td>
                    <td className="px-5 py-4 text-sm text-muted-foreground">
                      {assessment.courseTitle || "—"}
                    </td>
                    <td className="px-5 py-4">
                      <Badge variant="secondary">{ASSESSMENT_TYPE_LABELS[assessment.assessmentType]}</Badge>
                    </td>
                    <td className="px-5 py-4">
                      <Badge variant={assessment.assessmentStatus === 1 ? "success" : "warning"}>
                        {ASSESSMENT_STATUS_LABELS[assessment.assessmentStatus]}
                      </Badge>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Button size="sm" variant="outline" asChild>
                        <Link
                          href={`/admin/courses/${assessment.courseId}/assessments/${assessment.assessmentId}`}
                        >
                          Edit
                        </Link>
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
