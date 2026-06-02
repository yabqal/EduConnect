"use client";

import { useEffect, useState } from "react";

import EmptyState from "@/components/shared/EmptyState";
import { ENROLLMENT_STATUS_LABELS } from "@/lib/api/enums";
import { fetchCourseEnrollments, type EnrollmentRecord } from "@/lib/api/enrollment";

export default function EnrollmentsTab({ courseId }: { courseId: string }) {
  const [rows, setRows] = useState<EnrollmentRecord[]>([]);

  useEffect(() => {
    fetchCourseEnrollments(courseId).then(setRows).catch(() => setRows([]));
  }, [courseId]);

  if (rows.length === 0) {
    return <EmptyState title="No enrollments" description="Learners enroll via the mobile app." />;
  }

  return (
    <div className="soft-panel overflow-hidden">
      <table className="w-full text-sm">
        <thead className="border-b border-border bg-muted/50">
          <tr>
            <th className="px-4 py-3 text-left font-medium">Learner</th>
            <th className="px-4 py-3 text-left font-medium">Status</th>
            <th className="px-4 py-3 text-left font-medium">Enrolled</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.enrollmentId} className="border-b border-border">
              <td className="px-4 py-3">{r.learnerName || "Learner"}</td>
              <td className="px-4 py-3">{ENROLLMENT_STATUS_LABELS[r.status] ?? r.status}</td>
              <td className="px-4 py-3 text-muted-foreground">
                {r.enrolledAt ? new Date(r.enrolledAt).toLocaleDateString() : "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
