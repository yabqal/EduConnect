"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import PageHeader from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { INSTITUTION_STATUS_LABELS, InstitutionStatus } from "@/lib/api/enums";
import { fetchInstitutionInstructors, reviewInstructorAffiliation } from "@/lib/api/institution";
import type { UserRecord } from "@/lib/api/users";

export default function InstitutionInstructorsPage() {
  const [instructors, setInstructors] = useState<UserRecord[]>([]);

  const load = () => fetchInstitutionInstructors().then(setInstructors).catch(() => setInstructors([]));

  useEffect(() => {
    load();
  }, []);

  return (
    <div>
      <PageHeader title="Instructors" description="Approve or reject affiliation requests." />
      <div className="soft-panel divide-y divide-border">
        {instructors.map((u) => (
          <div key={u.id} className="flex flex-wrap items-center justify-between gap-4 px-4 py-4">
            <div>
              <p className="font-medium">{u.fullName}</p>
              <p className="text-sm text-muted-foreground">{u.email}</p>
              <p className="text-xs text-muted-foreground">
                Affiliation: {INSTITUTION_STATUS_LABELS[u.verified]}
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={async () => {
                  await reviewInstructorAffiliation(u.id, InstitutionStatus.Verified);
                  toast.success("Approved");
                  load();
                }}
              >
                Approve
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={async () => {
                  await reviewInstructorAffiliation(u.id, InstitutionStatus.Rejected);
                  toast.success("Rejected");
                  load();
                }}
              >
                Reject
              </Button>
            </div>
          </div>
        ))}
        {instructors.length === 0 ? (
          <p className="p-8 text-center text-muted-foreground">No instructors yet</p>
        ) : null}
      </div>
    </div>
  );
}
