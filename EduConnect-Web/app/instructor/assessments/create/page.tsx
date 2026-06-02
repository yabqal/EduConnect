"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";

import AssessmentCreateForm from "@/components/course-editor/AssessmentCreateForm";
import type { LessonOption } from "@/components/course-editor/AssessmentCreateForm";
import PageHeader from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AssessmentType, type AssessmentTypeValue } from "@/lib/api/enums";
import { getCourseByInstructorId, getCourseModules, getModuleLessons } from "@/lib/api/courses";
import { getAuthToken } from "@/lib/auth/session";
import { getUserIdFromToken } from "@/lib/auth/jwt";
import type { CourseRecord } from "@/lib/api/types";

export default function InstructorCreateAssessmentPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialCourseId = searchParams.get("courseId") ?? "";
  const initialType = searchParams.get("type");

  const defaultType = useMemo(() => {
    if (initialType === "exam") return AssessmentType.Exam;
    if (initialType === "assignment") return AssessmentType.Assignment;
    if (initialType === "quiz") return AssessmentType.Quiz;
    return AssessmentType.Quiz;
  }, [initialType]) as AssessmentTypeValue;

  const [courses, setCourses] = useState<CourseRecord[]>([]);
  const [courseId, setCourseId] = useState(initialCourseId);
  const [lessons, setLessons] = useState<LessonOption[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getAuthToken();
    const instructorId = token ? getUserIdFromToken(token) : null;
    if (!instructorId) {
      setLoading(false);
      return;
    }

    getCourseByInstructorId(instructorId)
      .then((items) => {
        setCourses(items);
        if (!courseId && items[0]?.courseId) setCourseId(items[0].courseId);
      })
      .catch(() => toast.error("Failed to load your courses"))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!courseId) {
      setLessons([]);
      return;
    }

    let ignore = false;

    (async () => {
      try {
        const modules = await getCourseModules(courseId);
        const lessonRows = await Promise.all(
          modules.map(async (module) => {
            const moduleLessons = await getModuleLessons(module.moduleId);
            return moduleLessons.map((lesson) => ({
              lessonId: lesson.lessonId,
              title: lesson.title,
              moduleTitle: module.title,
            }));
          })
        );
        if (!ignore) setLessons(lessonRows.flat());
      } catch {
        if (!ignore) setLessons([]);
      }
    })();

    return () => {
      ignore = true;
    };
  }, [courseId]);

  if (loading) {
    return <p className="text-sm text-muted-foreground">Loading…</p>;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Create assessment"
        description="Add a quiz, assignment, or exam to one of your courses."
      />

      <div className="soft-panel space-y-4 p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-[240px] flex-1 space-y-2">
            <Label>Course</Label>
            <Select value={courseId || undefined} onValueChange={setCourseId}>
              <SelectTrigger>
                <SelectValue placeholder="Select a course" />
              </SelectTrigger>
              <SelectContent>
                {courses.map((course) => (
                  <SelectItem key={course.courseId} value={course.courseId}>
                    {course.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {courseId ? (
            <Button variant="outline" asChild>
              <Link href={`/instructor/courses/${courseId}`}>Open course editor</Link>
            </Button>
          ) : null}
        </div>

        {courses.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            You need at least one course before creating assessments.{" "}
            <Link href="/instructor/courses/new" className="text-primary hover:underline">
              Create a course
            </Link>
          </p>
        ) : null}
      </div>

      {courseId ? (
        <AssessmentCreateForm
          key={`${courseId}-${defaultType}`}
          courseId={courseId}
          lessons={lessons}
          defaultAssessmentType={defaultType}
          onCreated={() => router.push(`/instructor/courses/${courseId}`)}
          onCancel={() => router.back()}
        />
      ) : null}
    </div>
  );
}
