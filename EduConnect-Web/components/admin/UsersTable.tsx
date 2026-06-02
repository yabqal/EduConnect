"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import EmptyState from "@/components/shared/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { INSTITUTION_STATUS_LABELS, USER_ROLE_LABELS } from "@/lib/api/enums";
import {
  activateUser,
  changeUserRole,
  deactivateUser,
  deleteUser,
  fetchUsers,
  type UserRecord,
} from "@/lib/api/users";
import { UserRole } from "@/lib/api/enums";

export default function UsersTable() {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({ fullName: "", email: "", password: "" });

  const loadUsers = async () => {
    setIsLoading(true);
    try {
      setUsers(await fetchUsers());
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Unable to load users");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const filtered = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "all" && String(u.role) !== roleFilter) return false;
      if (!q) return true;
      return u.fullName.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
    });
  }, [users, searchTerm, roleFilter]);

  const handleRoleChange = async (userId: string, role: number) => {
    if (role === UserRole.Admin) {
      toast.error("Cannot assign Admin role");
      return;
    }
    try {
      await changeUserRole(userId, role as UserRecord["role"]);
      toast.success("Role updated");
      loadUsers();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-3 p-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-16 animate-pulse rounded-xl bg-muted/40" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6 px-1">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <Input
            placeholder="Search name or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-64"
          />
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="h-10 rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="all">All roles</option>
            {USER_ROLE_LABELS.map((l, i) => (
              <option key={l} value={String(i)}>
                {l}
              </option>
            ))}
          </select>
        </div>
        <Button onClick={() => setShowCreate((s) => !s)}>+ Create admin</Button>
      </div>

      {showCreate ? (
        <div className="soft-panel p-6">
          <h3 className="mb-4 text-sm font-semibold">Create new admin</h3>
          <div className="grid gap-3 sm:grid-cols-3">
            <Input
              placeholder="Full name"
              value={createForm.fullName}
              onChange={(e) => setCreateForm((p) => ({ ...p, fullName: e.target.value }))}
            />
            <Input
              placeholder="Email"
              value={createForm.email}
              onChange={(e) => setCreateForm((p) => ({ ...p, email: e.target.value }))}
            />
            <Input
              placeholder="Password"
              type="password"
              value={createForm.password}
              onChange={(e) => setCreateForm((p) => ({ ...p, password: e.target.value }))}
            />
          </div>
          <div className="mt-4 flex gap-2">
            <Button
              onClick={async () => {
                try {
                  const api = await import("@/lib/api/admin");
                  await api.createAdminUser({
                    fullName: createForm.fullName,
                    email: createForm.email,
                    password: createForm.password,
                  });
                  setShowCreate(false);
                  setCreateForm({ fullName: "", email: "", password: "" });
                  toast.success("Admin created");
                  loadUsers();
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : "Failed");
                }
              }}
            >
              Create admin
            </Button>
            <Button variant="outline" onClick={() => setShowCreate(false)}>
              Cancel
            </Button>
          </div>
        </div>
      ) : null}

      {filtered.length === 0 ? (
        <EmptyState title="No users found" />
      ) : (
        <div className="soft-panel overflow-x-auto w-full">
          <table className="w-full min-w-max text-sm">
            <thead className="border-b border-border bg-muted/50">
              <tr>
                <th className="px-5 py-3 text-left font-medium">User</th>
                <th className="px-5 py-3 text-left font-medium">Role</th>
                <th className="px-5 py-3 text-left font-medium">Status</th>
                <th className="px-5 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((user) => (
                <tr key={user.id} className="border-b border-border">
                  <td className="px-5 py-4">
                    <Link
                      href={`/admin/users/${user.id}`}
                      className="font-medium text-primary hover:underline"
                    >
                      {user.fullName}
                    </Link>
                    <p className="text-xs text-muted-foreground">{user.email}</p>
                  </td>
                  <td className="px-5 py-4">
                    <select
                      value={user.role}
                      onChange={(e) => handleRoleChange(user.id, Number(e.target.value))}
                      className="rounded border border-input px-2 py-1 text-xs"
                      disabled={user.role === UserRole.Admin}
                    >
                      {USER_ROLE_LABELS.map((l, i) => (
                        <option key={l} value={i} disabled={i === UserRole.Admin}>
                          {l}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-5 py-4">
                    <Badge variant={user.isActive ? "success" : "destructive"}>
                      {user.isActive ? "Active" : "Inactive"}
                    </Badge>
                    {user.role === UserRole.Institution || user.role === UserRole.Instructor ? (
                      <span className="ml-2 text-xs text-muted-foreground">
                        {INSTITUTION_STATUS_LABELS[user.verified]}
                      </span>
                    ) : null}
                  </td>
                  <td className="px-5 py-4 text-right">
                    <div className="flex justify-end gap-2">
                      {user.isActive ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={async () => {
                            await deactivateUser(user.id);
                            toast.success("Deactivated");
                            loadUsers();
                          }}
                        >
                          Deactivate
                        </Button>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={async () => {
                            await activateUser(user.id);
                            toast.success("Activated");
                            loadUsers();
                          }}
                        >
                          Activate
                        </Button>
                      )}
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={async () => {
                          if (!confirm(`Delete ${user.fullName}?`)) return;
                          await deleteUser(user.id);
                          toast.success("User deleted");
                          loadUsers();
                        }}
                      >
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
