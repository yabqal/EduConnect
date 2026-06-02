"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import PageHeader from "@/components/shared/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { INSTITUTION_STATUS_LABELS, InstitutionStatus } from "@/lib/api/enums";
import {
  fetchInstitutionProfiles,
  getDocumentFullUrl,
  reviewInstitutionProfile,
  type InstitutionProfile,
} from "@/lib/api/institution";

export default function AdminInstitutionsPage() {
  const [profiles, setProfiles] = useState<InstitutionProfile[]>([]);

  const load = () => fetchInstitutionProfiles().then(setProfiles).catch(() => setProfiles([]));

  useEffect(() => {
    load();
  }, []);

  const summary = useMemo(
    () => ({
      pending: profiles.filter((profile) => profile.status === InstitutionStatus.Pending).length,
      verified: profiles.filter((profile) => profile.status === InstitutionStatus.Verified).length,
      rejected: profiles.filter((profile) => profile.status === InstitutionStatus.Rejected).length,
    }),
    [profiles]
  );

  const review = async (id: string, status: number) => {
    try {
      await reviewInstitutionProfile(id, status as typeof InstitutionStatus.Pending);
      toast.success(`Marked as ${INSTITUTION_STATUS_LABELS[status]}`);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    }
  };

  return (
    <div>
      <PageHeader
        title="Institution verification"
        description="Review accreditation submissions, revoke approvals, and restore rejected institutions when needed."
      />
      <div className="mb-4 flex flex-wrap gap-3">
        <Button asChild>
          <Link href="/admin/dashboard">Back to dashboard</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/institution/verify">Preview upload flow</Link>
        </Button>
      </div>
      <div className="mb-4 grid gap-3 md:grid-cols-3">
        {[
          { label: "Pending", value: summary.pending, tone: "warning" as const },
          { label: "Verified", value: summary.verified, tone: "success" as const },
          { label: "Rejected", value: summary.rejected, tone: "destructive" as const },
        ].map((item) => (
          <div key={item.label} className="rounded-2xl border border-border bg-card p-4">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">{item.label}</p>
            <p className="mt-2 text-2xl font-semibold">{item.value}</p>
            <Badge className="mt-3" variant={item.tone}>
              {item.label}
            </Badge>
          </div>
        ))}
      </div>
      <div className="soft-panel overflow-x-auto">
        <table className="w-full min-w-[800px] text-sm">
          <thead className="border-b border-border bg-muted/50">
            <tr>
              <th className="px-4 py-3 text-left font-medium">Organization</th>
              <th className="px-4 py-3 text-left font-medium">Status</th>
              <th className="px-4 py-3 text-left font-medium">Submitted</th>
              <th className="px-4 py-3 text-left font-medium">Document</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {profiles.map((p) => (
              <tr key={p.profileId} className="border-b border-border">
                <td className="px-4 py-3">
                  <p className="font-medium">{p.organizationName}</p>
                  <p className="text-xs text-muted-foreground line-clamp-2">{p.description}</p>
                </td>
                <td className="px-4 py-3">
                  <Badge
                    variant={
                      p.status === InstitutionStatus.Verified
                        ? "success"
                        : p.status === InstitutionStatus.Rejected
                          ? "destructive"
                          : "warning"
                    }
                  >
                    {INSTITUTION_STATUS_LABELS[p.status]}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {p.submittedAt ? new Date(p.submittedAt).toLocaleDateString() : "—"}
                </td>
                <td className="px-4 py-3">
                  {p.documentUrl ? (
                    <Button variant="outline" size="sm" asChild>
                      <a
                        href={getDocumentFullUrl(p.documentUrl)}
                        target="_blank"
                        rel="noreferrer"
                      >
                        View Document
                      </a>
                    </Button>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex justify-end gap-2">
                    {p.status === InstitutionStatus.Pending ? (
                      <>
                        <Button size="sm" onClick={() => review(p.profileId, InstitutionStatus.Verified)}>
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => review(p.profileId, InstitutionStatus.Rejected)}
                        >
                          Reject
                        </Button>
                      </>
                    ) : p.status === InstitutionStatus.Verified ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => review(p.profileId, InstitutionStatus.Rejected)}
                      >
                        Revoke approval
                      </Button>
                    ) : (
                      <Button size="sm" onClick={() => review(p.profileId, InstitutionStatus.Verified)}>
                        Restore approval
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {profiles.length === 0 ? (
          <p className="p-8 text-center text-muted-foreground">No institution profiles</p>
        ) : null}
      </div>
    </div>
  );
}
