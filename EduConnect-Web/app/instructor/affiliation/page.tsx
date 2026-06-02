"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Building2, Copy } from "lucide-react";

import PageHeader from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { INSTITUTION_STATUS_LABELS, InstitutionStatus } from "@/lib/api/enums";
import {
  getCurrentUser,
  leaveInstitutionAffiliation,
  requestAffiliation,
  type UserRecord,
} from "@/lib/api/users";

export default function InstructorAffiliationPage() {
  const [user, setUser] = useState<UserRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [institutionProfileId, setInstitutionProfileId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const loadUser = () =>
    getCurrentUser()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setLoading(false));

  useEffect(() => {
    loadUser();
  }, []);

  const hasInstitution = Boolean(user?.institutionProfileId);

  const copyId = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id);
      toast.success("Institution profile ID copied");
    } catch {
      toast.error("Copy failed");
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title="Institution affiliation"
        description="Link your instructor account to a verified institution."
      />

      {loading ? (
        <div className="soft-panel p-6 text-sm text-muted-foreground">Loading affiliation...</div>
      ) : (
        <>
          {hasInstitution ? (
            <div className="soft-panel space-y-4 p-6">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                  <Building2 className="h-5 w-5 text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-muted-foreground">Current institution</p>
                  <p className="mt-1 font-mono text-sm break-all text-foreground">
                    {user?.institutionProfileId}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Badge
                      variant={
                        user?.verified === InstitutionStatus.Verified
                          ? "success"
                          : user?.verified === InstitutionStatus.Rejected
                            ? "destructive"
                            : "warning"
                      }
                    >
                      Affiliation: {INSTITUTION_STATUS_LABELS[user?.verified ?? 0]}
                    </Badge>
                  </div>
                  <p className="mt-3 text-sm text-muted-foreground">
                    Leave your current institution before requesting affiliation with another organization.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => user?.institutionProfileId && copyId(user.institutionProfileId)}
                >
                  <Copy className="mr-2 h-4 w-4" />
                  Copy institution ID
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  disabled={leaving}
                  onClick={async () => {
                    if (!window.confirm("Leave your current institution? You will need to request affiliation again.")) {
                      return;
                    }
                    setLeaving(true);
                    try {
                      const updated = await leaveInstitutionAffiliation();
                      setUser(updated);
                      toast.success("You left the institution.");
                    } catch (err) {
                      toast.error(err instanceof Error ? err.message : "Could not leave institution");
                    } finally {
                      setLeaving(false);
                    }
                  }}
                >
                  {leaving ? "Leaving..." : "Leave current institution"}
                </Button>
              </div>
            </div>
          ) : (
            <div className="soft-panel p-6 text-sm text-muted-foreground">
              You are not linked to an institution yet. Submit a profile ID from your organization below.
            </div>
          )}

          <form
            className="soft-panel space-y-4 p-6"
            onSubmit={async (e) => {
              e.preventDefault();
              setSubmitting(true);
              try {
                const updated = await requestAffiliation(institutionProfileId);
                setUser(updated);
                toast.success("Affiliation request sent. Wait for institution approval.");
                setInstitutionProfileId("");
              } catch (err) {
                toast.error(err instanceof Error ? err.message : "Failed");
              } finally {
                setSubmitting(false);
              }
            }}
          >
            <div className="space-y-2">
              <Label>Institution profile ID</Label>
              <Input
                value={institutionProfileId}
                onChange={(e) => setInstitutionProfileId(e.target.value)}
                placeholder="UUID from your institution"
                required
              />
              <p className="text-xs text-muted-foreground">
                Ask your institution admin for this ID (also shown in their settings menu).
              </p>
            </div>
            <Button type="submit" disabled={submitting}>
              {hasInstitution ? "Request new affiliation" : "Submit request"}
            </Button>
          </form>
        </>
      )}
    </div>
  );
}
