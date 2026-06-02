"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  INSTITUTION_STATUS_LABELS,
  InstitutionStatus,
  type InstitutionStatusValue,
  USER_ROLE_LABELS,
  UserRole,
} from "@/lib/api/enums";
import {
  activateUser,
  changeUserRole,
  deactivateUser,
  deleteUser,
  getUserById,
  resetUserPassword,
  verifyInstitutionUser,
  type UserRecord,
} from "@/lib/api/users";

export default function UserDetailPanel({ userId }: { userId: string }) {
  const [user, setUser] = useState<UserRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [verificationStatus, setVerificationStatus] = useState<InstitutionStatusValue>(
    InstitutionStatus.Pending
  );

  const load = async () => {
    setLoading(true);
    try {
      const data = await getUserById(userId);
      setUser(data);
      setVerificationStatus(data.verified);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load user");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [userId]);

  if (loading) return <p className="text-sm text-muted-foreground">Loading...</p>;
  if (!user) return <p className="text-sm text-destructive">User not found</p>;

  return (
    <div className="space-y-6">
      <Link href="/admin/users" className="text-sm text-primary hover:underline">
        ← Back to users
      </Link>
      <div className="soft-panel p-6">
        <h2 className="text-xl font-semibold">{user.fullName}</h2>
        <p className="text-muted-foreground">{user.email}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Badge>{USER_ROLE_LABELS[user.role]}</Badge>
          <Badge variant={user.isActive ? "success" : "destructive"}>
            {user.isActive ? "Active" : "Inactive"}
          </Badge>
          {(user.role === UserRole.Institution || user.role === UserRole.Instructor) && (
            <Badge variant="outline">{INSTITUTION_STATUS_LABELS[user.verified]}</Badge>
          )}
        </div>
        {(user.role === UserRole.Institution || user.role === UserRole.Instructor) ? (
          <div className="mt-6 rounded-lg border border-border bg-muted/20 p-4">
            <p className="text-sm font-medium">Verification status</p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <select
                className="h-10 rounded-md border border-input bg-background px-3 text-sm"
                value={verificationStatus}
                onChange={(e) => setVerificationStatus(Number(e.target.value) as InstitutionStatusValue)}
              >
                {INSTITUTION_STATUS_LABELS.map((label, index) => (
                  <option key={label} value={index}>
                    {label}
                  </option>
                ))}
              </select>
              <Button
                variant="outline"
                onClick={async () => {
                  try {
                    await verifyInstitutionUser(user.id, verificationStatus);
                    toast.success("Verification status updated");
                    load();
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : "Update failed");
                  }
                }}
              >
                Update verification
              </Button>
            </div>
          </div>
        ) : null}
        <dl className="mt-6 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground">User ID</dt>
            <dd className="font-mono text-xs">{user.id}</dd>
          </div>
          {user.institutionProfileId ? (
            <div>
              <dt className="text-muted-foreground">Institution profile</dt>
              <dd className="font-mono text-xs">{user.institutionProfileId}</dd>
            </div>
          ) : null}
        </dl>
        <div className="mt-6 flex flex-wrap gap-2">
          {user.isActive ? (
            <Button
              variant="outline"
              onClick={async () => {
                await deactivateUser(user.id);
                toast.success("Deactivated");
                load();
              }}
            >
              Deactivate
            </Button>
          ) : (
            <Button
              variant="outline"
              onClick={async () => {
                await activateUser(user.id);
                toast.success("Activated");
                load();
              }}
            >
              Activate
            </Button>
          )}
          <Button
            variant="outline"
            onClick={async () => {
              const role = prompt("New role: 1=Instructor, 2=Learner, 3=Institution");
              if (!role) return;
              const r = Number(role);
              if (r === UserRole.Admin) {
                toast.error("Cannot assign Admin");
                return;
              }
              await changeUserRole(user.id, r as UserRecord["role"]);
              toast.success("Role updated");
              load();
            }}
          >
            Change role
          </Button>
          <Button
            variant="outline"
            onClick={async () => {
              const pwd = prompt("New password:");
              if (!pwd) return;
              await resetUserPassword(user.id, pwd);
              toast.success("Password reset");
            }}
          >
            Reset password
          </Button>
          <Button
            variant="destructive"
            onClick={async () => {
              if (!confirm("Delete this user permanently?")) return;
              await deleteUser(user.id);
              toast.success("Deleted");
              window.location.href = "/admin/users";
            }}
          >
            Delete user
          </Button>
        </div>
        <p className="mt-4 text-xs text-muted-foreground">
          Institution profile verification is managed under Admin → Institutions.
        </p>
      </div>
    </div>
  );
}
