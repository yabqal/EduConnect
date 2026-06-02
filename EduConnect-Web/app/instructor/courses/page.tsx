"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BadgeCheck,
  BookOpen,
  CalendarDays,
  Layers3,
  Search,
  SlidersHorizontal,
  Users,
} from "lucide-react";

import PageHeader from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getCourseModules, getCourseByInstructorId, getModuleLessons } from "@/lib/api/courses";
import { fetchCourseEnrollments } from "@/lib/api/enrollment";
import type { CourseRecord } from "@/lib/api/types";
import { InstitutionStatus } from "@/lib/api/enums";
import { getCurrentUser } from "@/lib/api/users";
import { getAuthToken } from "@/lib/auth/session";
import { getUserIdFromToken } from "@/lib/auth/jwt";

export default function InstructorCoursesPage() {
  const router = useRouter();
  const [courses, setCourses] = useState<CourseRecord[]>([]);
  const [canCreate, setCanCreate] = useState(false);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("newest");

  const stats = {
    courses: courses.length,
    students: courses.reduce((total, course) => total + (course.enrollmentCount ?? 0), 0),
    published: courses.filter((course) => course.courseStatus === 4).length,
    drafts: courses.filter((course) => course.courseStatus === 0).length,
  };

  useEffect(() => {
    const token = getAuthToken();
    const id = token ? getUserIdFromToken(token) : null;
    if (!id) return;
    getCurrentUser().then((u) => {
      const ok = u.verified === InstitutionStatus.Verified && Boolean(u.institutionProfileId);
      setCanCreate(ok);
      if (!ok) router.replace("/instructor/affiliation");
      else {
        getCourseByInstructorId(id).then((r) => {
          const ownedCourses = r || [];
          Promise.all(
            ownedCourses.map(async (course) => {
              const [enrolls, modules] = await Promise.all([
                fetchCourseEnrollments(course.courseId).catch(() => []),
                getCourseModules(course.courseId).catch(() => []),
              ]);

              const lessonCounts = await Promise.all(
                modules.map((module) =>
                  getModuleLessons(module.moduleId)
                    .then((lessons) => (lessons ?? []).length)
                    .catch(() => 0)
                )
              );

              return {
                ...course,
                enrollmentCount: enrolls.length,
                modulesCount: modules.length,
                lessonsCount: lessonCounts.reduce((sum, count) => sum + count, 0),
              };
            })
          ).then(setCourses);
        });
      }
    });
  }, [router]);

  return (
    <div>
      <PageHeader
        title="My courses"
        description="Courses you created and manage in one place."
        action={canCreate ? <span /> : undefined}
      />

      <div className="mb-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="soft-panel flex items-center gap-3 p-4">
          <div className="rounded-2xl bg-sky-500/10 p-3 text-sky-600">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <div className="text-2xl font-semibold">{stats.courses}</div>
            <div className="text-xs text-muted-foreground">Courses</div>
          </div>
        </div>
        <div className="soft-panel flex items-center gap-3 p-4">
          <div className="rounded-2xl bg-emerald-500/10 p-3 text-emerald-600">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <div className="text-2xl font-semibold">{stats.students}</div>
            <div className="text-xs text-muted-foreground">Students</div>
          </div>
        </div>
        <div className="soft-panel flex items-center gap-3 p-4">
          <div className="rounded-2xl bg-violet-500/10 p-3 text-violet-600">
            <BadgeCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="text-2xl font-semibold">{stats.published}</div>
            <div className="text-xs text-muted-foreground">Published</div>
          </div>
        </div>
        <div className="soft-panel flex items-center gap-3 p-4">
          <div className="rounded-2xl bg-amber-500/10 p-3 text-amber-600">
            <CalendarDays className="h-5 w-5" />
          </div>
          <div>
            <div className="text-2xl font-semibold">{stats.drafts}</div>
            <div className="text-xs text-muted-foreground">Drafts</div>
          </div>
        </div>
      </div>

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3">
          <Button asChild>
            <Link href="/instructor/courses/new">+ Add course</Link>
          </Button>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search courses..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="min-w-65 pl-9"
            />
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-border bg-background px-3 py-2">
            <SlidersHorizontal className="h-4 w-4 text-muted-foreground" />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="bg-transparent text-sm outline-none"
            >
              <option value="newest">Newest</option>
              <option value="students">Most students</option>
            </select>
          </div>
        </div>
      </div>
      <div className="grid gap-4">
        {courses
          .filter((c) => (q ? c.title.toLowerCase().includes(q.toLowerCase()) || (c.description || "").toLowerCase().includes(q.toLowerCase()) : true))
          .sort((a, b) => {
            if (sort === "students") return (b.enrollmentCount || 0) - (a.enrollmentCount || 0);
            return (new Date(b.createdAt).getTime() || 0) - (new Date(a.createdAt).getTime() || 0);
          })
          .map((c) => (
            <div
              key={c.courseId}
              className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="flex flex-col gap-5 p-5 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 flex-1 space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/10 px-3 py-1 text-xs font-medium text-sky-600">
                      <BookOpen className="h-3.5 w-3.5" />
                      Course
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
                      <Layers3 className="h-3.5 w-3.5" />
                      {(c as any).modulesCount ?? 0} modules
                    </span>
                  </div>

                  <div className="space-y-2">
                    <Link
                      href={`/instructor/courses/${c.courseId}`}
                      className="block text-xl font-semibold tracking-tight text-foreground hover:text-primary"
                    >
                      {c.title}
                    </Link>
                    <p className="max-w-3xl text-sm leading-6 text-muted-foreground">{c.description}</p>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="rounded-2xl border border-border bg-muted/20 p-3">
                      <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground">
                        <Users className="h-4 w-4 text-emerald-500" />
                        Students
                      </div>
                      <div className="mt-2 text-2xl font-semibold">{c.enrollmentCount ?? 0}</div>
                    </div>
                    <div className="rounded-2xl border border-border bg-muted/20 p-3">
                      <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground">
                        <Layers3 className="h-4 w-4 text-violet-500" />
                        Modules
                      </div>
                      <div className="mt-2 text-2xl font-semibold">{(c as any).modulesCount ?? 0}</div>
                    </div>
                    <div className="rounded-2xl border border-border bg-muted/20 p-3">
                      <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground">
                        <CalendarDays className="h-4 w-4 text-amber-500" />
                        Lessons
                      </div>
                      <div className="mt-2 text-2xl font-semibold">{(c as any).lessonsCount ?? 0}</div>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2 lg:flex-col lg:items-stretch">
                  <div className="rounded-2xl border border-border bg-background px-3 py-2 text-xs text-muted-foreground">
                    <div className="font-medium text-foreground">{c.category || "Uncategorized"}</div>
                    <div>{c.courseStatus === 4 ? "Published" : c.courseStatus === 0 ? "Draft" : "In review"}</div>
                  </div>
                  <Button asChild className="lg:w-full">
                    <Link href={`/instructor/courses/${c.courseId}`}>Edit</Link>
                  </Button>
                </div>
              </div>
            </div>
          ))}
      </div>
    </div>
  );
}
