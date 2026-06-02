"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  addCourseInstructor,
  fetchCourseInstructors,
  removeCourseInstructor,
} from "@/lib/api/courses";

type CourseInstructor = {
  instructorId: string;
  fullName: string;
  email: string;
  role: string;
};

export default function CourseInstructorsTab({ courseId }: { courseId: string }) {
  const [rows, setRows] = useState<CourseInstructor[]>([]);
  const [form, setForm] = useState({ instructorId: "", role: "Instructor" });
  const [loading, setLoading] = useState(false);

  const load = async () => {
    if (!courseId) return;
    setLoading(true);
    try {
      setRows(await fetchCourseInstructors(courseId));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Unable to load instructors");
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId]);

  const handleAdd = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.instructorId) return;
    setLoading(true);
    try {
      await addCourseInstructor(courseId, form.instructorId, form.role);
      toast.success("Instructor added");
      setForm({ instructorId: "", role: "Instructor" });
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Unable to add instructor");
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async (instructorId: string) => {
    if (!confirm("Remove this instructor from the course?")) return;
    setLoading(true);
    try {
      await removeCourseInstructor(courseId, instructorId);
      toast.success("Instructor removed");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Unable to remove instructor");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleAdd} className="soft-panel space-y-4 p-6">
        <h3 className="text-base font-semibold">Assign instructor</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Instructor ID</Label>
            <Input
              value={form.instructorId}
              onChange={(e) => setForm((p) => ({ ...p, instructorId: e.target.value }))}
              required
            />
          </div>
          <div className="space-y-2">
            <Label>Role</Label>
            <Input
              value={form.role}
              onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
            />
          </div>
        </div>
        <Button type="submit" disabled={loading}>
          {loading ? "Saving..." : "Add instructor"}
        </Button>
      </form>

      <div className="soft-panel overflow-hidden">
        {rows.length === 0 ? (
          <p className="p-6 text-center text-sm text-muted-foreground">No instructors assigned yet.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-muted/50">
              <tr>
                <th className="px-4 py-3 text-left font-medium">Instructor</th>
                <th className="px-4 py-3 text-left font-medium">Role</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.instructorId} className="border-b border-border">
                  <td className="px-4 py-3">
                    <p className="font-medium">{row.fullName || row.email}</p>
                    <p className="text-xs text-muted-foreground">{row.email}</p>
                  </td>
                  <td className="px-4 py-3 text-sm text-muted-foreground">{row.role || "Instructor"}</td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleRemove(row.instructorId)}
                    >
                      Remove
                    </Button>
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
