"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import PageHeader from "@/components/shared/PageHeader";
import { searchCourses } from "@/lib/api/courses";
import { fetchSessionsByCourse } from "@/lib/api/coursesession";
import { Button } from "@/components/ui/button";

export default function InstructorSessionsPage() {
  const [sessions, setSessions] = useState<any[]>([]);

  useEffect(() => {
    let mounted = true;
    searchCourses({ pageSize: 50 })
      .then(async (r) => {
        const courses = r.items || [];
        const all: any[] = [];
        await Promise.all(
          courses.map(async (c) => {
            const s = await fetchSessionsByCourse(c.courseId).catch(() => []);
            for (const item of s) all.push({ ...item, course: c });
          })
        );
        if (mounted) setSessions(all.sort((a, b) => (a.startTime > b.startTime ? 1 : -1)).slice(0, 50));
      })
      .catch(() => {});
    return () => { mounted = false; };
  }, []);

  return (
    <div>
      <PageHeader title="Live sessions" description="Scheduled and past live classes." />
      <div className="grid gap-3">
        {sessions.length === 0 ? (
          <p className="p-6 text-center text-muted-foreground">No sessions scheduled</p>
        ) : (
          sessions.map((s) => (
            <div key={s.sessionId} className="soft-panel flex items-center justify-between">
              <div>
                <p className="font-semibold">{s.title ?? s.course.title}</p>
                <div className="text-xs text-muted-foreground">{s.course.title} — {s.startTime ?? "—"}</div>
              </div>
              <div className="flex items-center gap-2">
                {s.meetingUrl ? (
                  <a href={s.meetingUrl} target="_blank" rel="noreferrer"><Button>Join</Button></a>
                ) : (
                  <Button variant="outline">Details</Button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
