"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import PageHeader from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  deleteAdminCourse,
  fetchAdminCourses,
  updateAdminCourseStatus,
  type AdminCourseItem,
} from "@/lib/api/admin";
import { COURSE_STATUS_LABELS, CourseStatus } from "@/lib/api/enums";

export default function AdminCoursesPage() {
  const [courses, setCourses] = useState<AdminCourseItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      setCourses(await fetchAdminCourses());
    } catch {
      setCourses([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const statusBadgeVariant = (status: number) => {
    if (status === CourseStatus.Published) return "success";
    if (status === CourseStatus.Draft) return "warning";
    return "secondary";
  };

  return (
    <div>
      <PageHeader
        title="Course moderation"
        description="Publish, unpublish, or remove courses platform-wide."
        action={
          <Button asChild>
            <Link href="/admin/courses/new">Create course</Link>
          </Button>
        }
      />
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-xl bg-muted/40" />
          ))}
        </div>
      ) : (
        <div className="soft-panel overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="border-b border-border bg-muted/50">
              <tr>
                <th className="px-5 py-3 text-left font-medium">Title</th>
                <th className="px-5 py-3 text-left font-medium">Status</th>
                <th className="px-5 py-3 text-left font-medium">Enrollments</th>
                <th className="px-5 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {courses.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-10 text-center text-muted-foreground">
                    No courses found.
                  </td>
                </tr>
              ) : (
                courses.map((c) => (
                  <tr key={c.courseId} className="border-b border-border">
                    <td className="px-5 py-4 font-medium">{c.title}</td>
                    <td className="px-5 py-4">
                      <Badge variant={statusBadgeVariant(c.courseStatus)}>
                        {COURSE_STATUS_LABELS[c.courseStatus]}
                      </Badge>
                    </td>
                    <td className="px-5 py-4">{c.activeEnrollments}</td>
                    <td className="px-5 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        {/* Only show Publish if NOT already published */}
                        {c.courseStatus !== CourseStatus.Published && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={async () => {
                              await updateAdminCourseStatus(c.courseId, CourseStatus.Published);
                              toast.success("Course published");
                              load();
                            }}
                          >
                            Publish
                          </Button>
                        )}
                        {/* Only show Unpublish (revert to draft) if currently published */}
                        {c.courseStatus === CourseStatus.Published && (
                          <Button
                            size="sm"
                            variant="outline"
                            title="Revert this course to Draft status"
                            onClick={async () => {
                              await updateAdminCourseStatus(c.courseId, CourseStatus.Draft);
                              toast.success("Course moved to draft");
                              load();
                            }}
                          >
                            Unpublish
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={async () => {
                            const confirmDelete = c.activeEnrollments > 0;
                            if (
                              confirmDelete &&
                              !window.confirm(
                                `This course has ${c.activeEnrollments} active enrollment(s). Confirm delete?`
                              )
                            )
                              return;
                            try {
                              const res = await deleteAdminCourse(c.courseId, confirmDelete);
                              toast.success(res.message || "Deleted");
                              load();
                            } catch (err) {
                              toast.error(
                                err instanceof Error ? err.message : "Delete failed"
                              );
                            }
                          }}
                        >
                          Delete
                        </Button>
                      </div>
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
