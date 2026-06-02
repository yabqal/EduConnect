"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import PageHeader from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { ENROLLMENT_STATUS_LABELS, type EnrollmentStatusValue } from "@/lib/api/enums";
import {
  fetchAllEnrollments,
  unenrollByAdmin,
  updateEnrollmentStatus,
  type EnrollmentRecord,
} from "@/lib/api/enrollment";

export default function AdminEnrollmentsPage() {
  const [rows, setRows] = useState<EnrollmentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [learnerSearch, setLearnerSearch] = useState("");
  const [courseSearch, setCourseSearch] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      setRows(await fetchAllEnrollments());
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
    const ls = learnerSearch.trim().toLowerCase();
    const cs = courseSearch.trim().toLowerCase();
    return rows.filter((r) => {
      if (ls && !(r.learnerName ?? "").toLowerCase().includes(ls)) return false;
      if (cs && !(r.courseTitle ?? "").toLowerCase().includes(cs)) return false;
      return true;
    });
  }, [rows, learnerSearch, courseSearch]);

  return (
    <div>
      <PageHeader title="Enrollments" description="View and manage learner enrollments across all courses." />

      <div className="soft-panel mb-6 grid gap-4 p-6 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Filter by learner name</Label>
          <Input
            placeholder="e.g. Abebe Bekele"
            value={learnerSearch}
            onChange={(e) => setLearnerSearch(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label>Filter by course name</Label>
          <Input
            placeholder="e.g. Introduction to Python"
            value={courseSearch}
            onChange={(e) => setCourseSearch(e.target.value)}
          />
        </div>
        <div className="flex items-end gap-2">
          <Button type="button" variant="outline" onClick={load} disabled={loading}>
            {loading ? "Loading..." : "Refresh"}
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1,2,3,4].map(i => <div key={i} className="h-16 animate-pulse rounded-xl bg-muted/40" />)}
        </div>
      ) : (
        <div className="soft-panel overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-muted/50">
              <tr>
                <th className="px-5 py-3 text-left">Learner</th>
                <th className="px-5 py-3 text-left">Course</th>
                <th className="px-5 py-3 text-left">Enrolled</th>
                <th className="px-5 py-3 text-left">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-muted-foreground">No enrollments found.</td>
                </tr>
              ) : (
                filtered.map((r) => (
                  <tr key={r.enrollmentId} className="border-b border-border">
                    <td className="px-5 py-4">
                      <p className="font-medium">{r.learnerName || "Unknown Learner"}</p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-medium">{r.courseTitle || "Unknown Course"}</p>
                    </td>
                    <td className="px-5 py-4 text-muted-foreground">
                      {r.enrolledAt ? new Date(r.enrolledAt).toLocaleDateString() : "—"}
                    </td>
                    <td className="px-5 py-4">
                      <select
                        className="rounded border border-input px-2 py-1 text-xs"
                        value={r.status}
                        onChange={async (e) => {
                          await updateEnrollmentStatus(
                            r.enrollmentId,
                            Number(e.target.value) as EnrollmentStatusValue
                          );
                          toast.success("Status updated");
                          load();
                        }}
                      >
                        {ENROLLMENT_STATUS_LABELS.map((l, i) => (
                          <option key={l} value={i}>{l}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={async () => {
                          if (!confirm(`Unenroll ${r.learnerName || "this learner"} from ${r.courseTitle || "this course"}?`)) return;
                          await unenrollByAdmin(r.learnerId, r.courseId);
                          toast.success("Unenrolled");
                          load();
                        }}
                      >
                        Unenroll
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
