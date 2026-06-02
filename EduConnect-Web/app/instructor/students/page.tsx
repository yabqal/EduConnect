"use client";

import Link from "next/link";
import { useEffect, useState, useMemo } from "react";
import PageHeader from "@/components/shared/PageHeader";
import { BookOpen, Users, Search } from "lucide-react";
import { getCourseByInstructorId } from "@/lib/api/courses";
import { getAuthToken } from "@/lib/auth/session";
import { getUserIdFromToken } from "@/lib/auth/jwt";
import { fetchCourseEnrollments } from "@/lib/api/enrollment";
import { getUserById } from "@/lib/api/users";

export default function InstructorStudentsPage() {
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCourse, setSelectedCourse] = useState("all");

  useEffect(() => {
    let mounted = true;
    const token = getAuthToken();
    const id = token ? getUserIdFromToken(token) : null;
    if (!id) return;

    (async () => {
      try {
        const owned = await getCourseByInstructorId(id).catch(() => []);
        const map: Record<string, any> = {};

        await Promise.all(
          owned.map(async (c: any) => {
            const enrolls = await fetchCourseEnrollments(c.courseId).catch(() => []);
            for (const e of enrolls) {
              const uid = (e as any).learnerId || (e as any).userId;
              if (!uid) continue;
              if (!map[uid]) {
                const user = await getUserById(uid).catch(() => null);
                map[uid] = { user, courses: new Set() };
              }
              map[uid].courses.add(c.title);
            }
          })
        );

        if (mounted) setStudents(Object.values(map).map((v: any) => ({ ...v, courses: Array.from(v.courses) })));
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

  const courseOptions = useMemo(() => {
    const courses = new Set<string>();

    students.forEach((s) => {
      s.courses.forEach((c: string) => courses.add(c));
    });

    return Array.from(courses).sort();
  }, [students]);

  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      const name = s.user?.fullName?.toLowerCase() ?? "";
      const email = s.user?.email?.toLowerCase() ?? "";

      const matchesSearch =
        name.includes(search.toLowerCase()) ||
        email.includes(search.toLowerCase());

      const matchesCourse =
        selectedCourse === "all" ||
        s.courses.includes(selectedCourse);

      return matchesSearch && matchesCourse;
    });
  }, [students, search, selectedCourse]);

  const totalStudents = filteredStudents.length;

  return (
    <div>
      <PageHeader title="Students" description="Learners registered for your courses." />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="soft-panel flex items-center gap-3 p-4">
          <div className="rounded-2xl bg-emerald-500/10 p-3 text-emerald-600">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <div className="text-2xl font-semibold">{totalStudents}</div>
            <div className="text-xs text-muted-foreground">Unique students</div>
          </div>
        </div>
        {/* <div className="soft-panel flex items-center gap-3 p-4">
          <div className="rounded-2xl bg-sky-500/10 p-3 text-sky-600">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <div className="text-2xl font-semibold"></div>
            <div className="text-xs text-muted-foreground">Courses (owned)</div>
          </div>
        </div> */}
      </div>

      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative w-full md:max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search students..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-md border border-input bg-background py-2 pl-9 pr-3 text-sm"
          />
        </div>

        <select
          value={selectedCourse}
          onChange={(e) => setSelectedCourse(e.target.value)}
          className="rounded-md border border-input bg-background px-3 py-2 text-sm"
        >
          <option value="all">All Courses</option>

          {courseOptions.map((course) => (
            <option key={course} value={course}>
              {course}
            </option>
          ))}
        </select>
      </div>

      <div className="soft-panel overflow-x-auto w-full">
        {loading ? (
          <p className="p-6 text-center text-muted-foreground">
            Loading students…
          </p>
        ) : filteredStudents.length === 0 ? (
          <p className="p-6 text-center text-muted-foreground">
            No students found
          </p>
        ) : (
          <table className="w-full min-w-max text-sm">
            <thead className="border-b border-border bg-muted/50">
              <tr>
                <th className="px-5 py-3 text-left font-medium">Student</th>
                <th className="px-5 py-3 text-left font-medium">Courses</th>
                <th className="px-5 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredStudents.map((s, i) => (
                <tr
                  key={s.user?.id ?? i}
                  className="border-b border-border"
                >
                  <td className="px-5 py-4">
                    <div className="space-y-1">
                      <p className="font-semibold">
                        {s.user?.fullName ?? "Student"}
                      </p>

                      <p className="text-xs text-muted-foreground">
                        {s.user?.email ?? "No email available"}
                      </p>
                    </div>
                  </td>

                  <td className="px-5 py-4">
                    <div className="text-sm">
                      {s.courses.length > 0
                        ? s.courses.join(", ")
                        : "No enrolled courses"}
                    </div>
                  </td>

                  <td className="px-5 py-4 text-right">
                    <Link
                      href={`/instructor/students/${
                        s.user?.id ?? s.user?.userId ?? i
                      }`}
                      className="text-primary hover:underline"
                    >
                      View details
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
