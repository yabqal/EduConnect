"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  cancelSession,
  completeSession,
  createSession,
  fetchSessionsByCourse,
  updateSession,
  type SessionRecord,
} from "@/lib/api/coursesession";

export default function LiveSessionsTab({ courseId }: { courseId: string }) {
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [form, setForm] = useState({
    title: "",
    startTime: "",
    endTime: "",
    meetingUrl: "",
  });
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const toDateTimeLocal = (iso?: string) => {
    if (!iso) return "";
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "";
    const pad = (value: number) => String(value).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
      date.getHours()
    )}:${pad(date.getMinutes())}`;
  };

  const resetForm = () => {
    setForm({ title: "", startTime: "", endTime: "", meetingUrl: "" });
    setEditingId(null);
  };

  const load = async () => {
    try {
      setSessions(await fetchSessionsByCourse(courseId));
    } catch {
      setSessions([]);
    }
  };

  useEffect(() => {
    if (courseId) load();
  }, [courseId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        title: form.title,
        startTime: new Date(form.startTime).toISOString(),
        endTime: new Date(form.endTime).toISOString(),
        meetingUrl: form.meetingUrl,
      };

      if (editingId) {
        await updateSession(editingId, payload);
        toast.success("Session updated");
      } else {
        await createSession({ courseId, ...payload });
        toast.success("Live session scheduled");
      }

      resetForm();
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save session");
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (session: SessionRecord) => {
    setEditingId(session.sessionId);
    setForm({
      title: session.title ?? "",
      startTime: toDateTimeLocal(session.startTime),
      endTime: toDateTimeLocal(session.endTime),
      meetingUrl: session.meetingUrl ?? "",
    });
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="soft-panel space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-semibold text-foreground">
            {editingId ? "Update session" : "Schedule live class"}
          </h3>
          {editingId ? (
            <Button type="button" variant="outline" onClick={resetForm}>
              Cancel edit
            </Button>
          ) : null}
        </div>
        <div className="space-y-2">
          <Label>Title</Label>
          <Input value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} required />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Start (local)</Label>
            <Input
              type="datetime-local"
              value={form.startTime}
              onChange={(e) => setForm((p) => ({ ...p, startTime: e.target.value }))}
              required
            />
          </div>
          <div className="space-y-2">
            <Label>End (local)</Label>
            <Input
              type="datetime-local"
              value={form.endTime}
              onChange={(e) => setForm((p) => ({ ...p, endTime: e.target.value }))}
              required
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label>Meeting URL (Zoom / Google Meet)</Label>
          <Input
            value={form.meetingUrl}
            onChange={(e) => setForm((p) => ({ ...p, meetingUrl: e.target.value }))}
            placeholder="https://meet.google.com/..."
            required
          />
        </div>
        <Button type="submit" disabled={loading}>
          {editingId ? "Save changes" : "Schedule session"}
        </Button>
      </form>
      <div className="soft-panel overflow-hidden">
        <table className="w-full text-sm">
          <thead className="border-b border-border bg-muted/50">
            <tr>
              <th className="px-4 py-3 text-left font-medium">Title</th>
              <th className="px-4 py-3 text-left font-medium">Start</th>
              <th className="px-4 py-3 text-left font-medium">Link</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {sessions.map((s) => (
              <tr key={s.sessionId} className="border-b border-border">
                <td className="px-4 py-3">{s.title}</td>
                <td className="px-4 py-3 text-muted-foreground">
                  {s.startTime ? new Date(s.startTime).toLocaleString() : "—"}
                </td>
                <td className="px-4 py-3">
                  {s.meetingUrl ? (
                    <a href={s.meetingUrl} target="_blank" rel="noreferrer" className="text-primary hover:underline">
                      Join
                    </a>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEdit(s)}
                    >
                      Edit
                    </Button>
                    {s.status !== 1 ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={async () => {
                          try {
                            await completeSession(s.sessionId);
                            toast.success("Session marked complete");
                            load();
                          } catch (err) {
                            toast.error(err instanceof Error ? err.message : "Failed");
                          }
                        }}
                      >
                        Complete
                      </Button>
                    ) : null}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={async () => {
                        try {
                          await cancelSession(s.sessionId);
                          toast.success("Session cancelled");
                          load();
                        } catch (err) {
                          toast.error(err instanceof Error ? err.message : "Failed");
                        }
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {sessions.length === 0 ? (
          <p className="p-6 text-center text-sm text-muted-foreground">No sessions scheduled</p>
        ) : null}
      </div>
    </div>
  );
}
