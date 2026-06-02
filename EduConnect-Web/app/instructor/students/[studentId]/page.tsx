"use client";

import { useEffect, useState } from "react";
import PageHeader from "@/components/shared/PageHeader";
import { getUserById } from "@/lib/api/users";

export default function StudentDetail({ params }: { params: { studentId: string } }) {
  const { studentId } = params;
  const [user, setUser] = useState<any | null>(null);

  useEffect(() => {
    let mounted = true;
    getUserById(studentId).then((u) => mounted && setUser(u)).catch(() => {});
    return () => { mounted = false; };
  }, [studentId]);

  return (
    <div>
      <PageHeader title={user?.fullName ?? "Student details"} description={user?.email ?? ""} />
      <div className="soft-panel">
        <p><strong>Email:</strong> {user?.email}</p>
        <p><strong>Joined:</strong> {user?.createdAt ?? "-"}</p>
        <p><strong>Profile ID:</strong> {user?.id ?? "-"}</p>
      </div>
    </div>
  );
}
