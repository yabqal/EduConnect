"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import PageHeader from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createCourse } from "@/lib/api/courses";
import type { Mode } from "@/lib/api/types";
import { CourseStatus, MODE_LABELS } from "@/lib/api/enums";
import { fetchInstitutionProfiles, type InstitutionProfile } from "@/lib/api/institution";
import { InstitutionStatus } from "@/lib/api/enums";

export default function AdminCreateCoursePage() {
  const router = useRouter();
  const [institutions, setInstitutions] = useState<InstitutionProfile[]>([]);
  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "",
    mode: 0,
    price: 0,
    institutionId: "",
    ownerInstructorId: "",
    level: "",
  });

  useEffect(() => {
    fetchInstitutionProfiles()
      .then((list) => setInstitutions(list.filter((p) => p.status === InstitutionStatus.Verified)))
      .catch(() => setInstitutions([]));
  }, []);

  return (
    <div>
      <PageHeader title="Create course (admin)" description="Requires a verified institution." />
      <form
        className="soft-panel max-w-2xl space-y-4 p-6"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!form.institutionId) {
            toast.error("Select an institution");
            return;
          }
          try {
            const created = await createCourse({
              title: form.title,
              description: form.description,
              category: form.category,
              mode: form.mode as Mode,
              price: form.price,
              level: form.level,
              courseStatus: CourseStatus.Draft,
              institutionId: form.institutionId,
              ownerInstructorId: form.ownerInstructorId || undefined,
            });
            toast.success("Course created");
            router.push(`/admin/courses/${created.courseId}`);
          } catch (err) {
            toast.error(err instanceof Error ? err.message : "Failed");
          }
        }}
      >
        <div className="space-y-2">
          <Label>Verified institution</Label>
          <select
            className="h-10 w-full rounded-md border border-input px-3 text-sm"
            value={form.institutionId}
            onChange={(e) => setForm((p) => ({ ...p, institutionId: e.target.value }))}
            required
          >
            <option value="">Select institution</option>
            {institutions.map((i) => (
              <option key={i.profileId} value={i.profileId}>
                {i.organizationName}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <Label>Title</Label>
          <Input value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} required />
        </div>
        <div className="space-y-2">
          <Label>Description</Label>
          <Input value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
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
        </div>
        <div className="space-y-2">
          <Label>Price (0 = free on mobile)</Label>
          <Input
            type="number"
            value={form.price}
            onChange={(e) => setForm((p) => ({ ...p, price: Number(e.target.value) }))}
          />
        </div>
        <div className="space-y-2">
          <Label>Owner instructor ID (optional)</Label>
          <Input
            value={form.ownerInstructorId}
            onChange={(e) => setForm((p) => ({ ...p, ownerInstructorId: e.target.value }))}
          />
        </div>
        <Button type="submit">Create course</Button>
      </form>
    </div>
  );
}
