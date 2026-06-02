"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import PageHeader from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createCourse, searchCourses } from "@/lib/api/courses";
import type { CourseRecord, Mode } from "@/lib/api/types";
import { CourseStatus, MODE_LABELS } from "@/lib/api/enums";
import { fetchMyInstitution } from "@/lib/api/institution";
import { InstitutionStatus } from "@/lib/api/enums";

export default function InstitutionCoursesPage() {
  const router = useRouter();
  const [courses, setCourses] = useState<CourseRecord[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [institutionId, setInstitutionId] = useState("");
  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "",
    mode: 0,
    price: 0,
  });

  useEffect(() => {
    fetchMyInstitution().then((p) => {
      if (p.status !== InstitutionStatus.Verified) {
        router.replace("/institution/verify");
        return;
      }
      setInstitutionId(p.profileId);
      searchCourses({ pageSize: 50 })
        .then((r) => setCourses(r.items.filter((c) => c.institutionId === p.profileId)))
        .catch(() => setCourses([]));
    });
  }, [router]);

  return (
    <div>
      <PageHeader
        title="Courses"
        description="Create and manage your institution's catalog."
        action={<Button onClick={() => setShowCreate((v) => !v)}>{showCreate ? "Cancel" : "New course"}</Button>}
      />
      {showCreate ? (
        <form
          className="soft-panel mb-6 max-w-xl space-y-4 p-6"
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              const c = await createCourse({
                title: form.title,
                description: form.description,
                category: form.category,
                mode: form.mode as Mode,
                price: form.price,
                courseStatus: CourseStatus.Draft,
                institutionId,
              });
              toast.success("Course created");
              router.push(`/institution/courses/${c.courseId}`);
            } catch (err) {
              toast.error(err instanceof Error ? err.message : "Failed");
            }
          }}
        >
          <div className="space-y-2">
            <Label>Title</Label>
            <Input value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} required />
          </div>
          <div className="space-y-2">
            <Label>Category</Label>
            <Input value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))} />
          </div>
          <div className="space-y-2">
            <Label>Mode</Label>
            <select
              className="h-10 w-full rounded-md border border-input px-3 text-sm"
              value={form.mode}
              onChange={(e) => setForm((p) => ({ ...p, mode: Number(e.target.value) }))}
            >
              {MODE_LABELS.map((m, i) => (
                <option key={m} value={i}>
                  {m}
                </option>
              ))}
            </select>
          </div>
          <Button type="submit">Create</Button>
        </form>
      ) : null}
      <div className="soft-panel divide-y divide-border">
        {courses.map((c) => (
          <Link
            key={c.courseId}
            href={`/institution/courses/${c.courseId}`}
            className="flex items-center justify-between px-4 py-4 hover:bg-muted/50"
          >
            <span className="font-medium">{c.title}</span>
            <span className="text-xs text-muted-foreground">{c.courseId.slice(0, 8)}…</span>
          </Link>
        ))}
        {courses.length === 0 ? (
          <p className="p-8 text-center text-muted-foreground">No courses yet</p>
        ) : null}
      </div>
    </div>
  );
}
