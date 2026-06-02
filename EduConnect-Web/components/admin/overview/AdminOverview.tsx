"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { fetchUsers, normalizeUserRecord } from "../../../lib/api/users";
import {
  INSTITUTION_STATUS_LABELS,
  USER_ROLE_LABELS,
  type UserRecord,
} from "../../../lib/api/types";
import { getAuthToken } from "../../../lib/auth/session";

const ROLE_INDEX = {
  Admin: 0,
  Instructor: 1,
  Learner: 2,
  Institution: 3,
} as const;

const STATUS_INDEX = {
  Pending: 0,
  Verified: 1,
  Rejected: 2,
} as const;

export default function AdminOverview() {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const loadUsers = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const token = getAuthToken();
      if (!token) {
        throw new Error("Missing session token.");
      }

      const response = await fetchUsers();
      setUsers(response);
      setLastUpdated(new Date());
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to load users.";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const stats = useMemo(() => {
    const summary = {
      total: users.length,
      active: 0,
      admins: 0,
      instructors: 0,
      learners: 0,
      institutions: 0,
      pendingInstitutions: 0,
      verifiedInstitutions: 0,
      rejectedInstitutions: 0,
    };

    users.forEach((user) => {
      if (user.isActive) {
        summary.active += 1;
      }

      if (user.role === ROLE_INDEX.Admin) {
        summary.admins += 1;
      }

      if (user.role === ROLE_INDEX.Instructor) {
        summary.instructors += 1;
      }

      if (user.role === ROLE_INDEX.Learner) {
        summary.learners += 1;
      }

      if (user.role === ROLE_INDEX.Institution) {
        summary.institutions += 1;

        if (user.verified === STATUS_INDEX.Pending) {
          summary.pendingInstitutions += 1;
        } else if (user.verified === STATUS_INDEX.Verified) {
          summary.verifiedInstitutions += 1;
        } else if (user.verified === STATUS_INDEX.Rejected) {
          summary.rejectedInstitutions += 1;
        }
      }
    });

    return summary;
  }, [users]);

  const pendingInstitutions = useMemo(
    () =>
      users
        .filter(
          (user) =>
            user.role === ROLE_INDEX.Institution && user.verified === STATUS_INDEX.Pending
        )
        .slice(0, 5),
    [users]
  );

  const formatCount = (value: number) => value.toLocaleString();

  return (
    <div className="space-y-6">
      <div className="soft-panel p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
              System overview
            </p>
            <h2 className="mt-2 text-2xl font-semibold text-slate-950">
              EduConnect admin dashboard
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Monitor account activity and prioritize verification work for institutions and instructors.
            </p>
          </div>
          <div className="flex flex-col items-end gap-2 text-sm text-slate-500">
            <button
              type="button"
              onClick={loadUsers}
              className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:text-brand-blue"
            >
              Refresh metrics
            </button>
            <span>
              {lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString()}` : "Not updated"}
            </span>
          </div>
        </div>
      </div>

      {error ? (
        <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total users", value: stats.total },
          { label: "Active accounts", value: stats.active },
          { label: "Institutions", value: stats.institutions },
          { label: "Instructors", value: stats.instructors },
          { label: "Learners", value: stats.learners },
          { label: "Pending institutions", value: stats.pendingInstitutions },
          { label: "Verified institutions", value: stats.verifiedInstitutions },
          { label: "Rejected institutions", value: stats.rejectedInstitutions },
        ].map((card) => (
          <div key={card.label} className="soft-panel p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
              {card.label}
            </p>
            <p className="mt-3 text-3xl font-semibold text-slate-950">
              {isLoading ? "..." : formatCount(card.value)}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr,0.8fr]">
        <div className="soft-panel p-6">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-slate-950">Verification queue</h3>
            <Link
              href="/admin/users"
              className="text-sm font-semibold text-brand-blue"
            >
              View all users
            </Link>
          </div>
          <p className="mt-2 text-sm text-slate-600">
            Institutions awaiting verification are prioritized here.
          </p>

          <div className="mt-4 space-y-3">
            {isLoading ? (
              <p className="text-sm text-slate-500">Loading institutions...</p>
            ) : pendingInstitutions.length === 0 ? (
              <p className="text-sm text-slate-500">No pending institutions right now.</p>
            ) : (
              pendingInstitutions.map((institution) => (
                <div
                  key={institution.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-slate-200 bg-white px-4 py-3"
                >
                  <div>
                    <Link
                      href={`/admin/users/${institution.id}`}
                      className="text-sm font-semibold text-slate-900 hover:text-brand-blue"
                    >
                      {institution.fullName}
                    </Link>
                    <p className="text-xs text-slate-500">{institution.email}</p>
                  </div>
                  <span className="text-xs font-semibold text-amber-700">
                    {INSTITUTION_STATUS_LABELS[institution.verified] ?? "Pending"}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="soft-panel p-6">
          <h3 className="text-lg font-semibold text-slate-950">Quick actions</h3>
          <p className="mt-2 text-sm text-slate-600">
            Jump to the most common admin workflows.
          </p>

          <div className="mt-4 space-y-3">
            {[
              {
                label: "Manage users",
                detail: "Verify institutions, activate accounts, and review roles.",
                href: "/admin/users",
              },
              {
                label: "Course builder",
                detail: "Create modules, lessons, and upload materials.",
                href: "/admin/courses",
              },
              {
                label: "Institution registration",
                detail: "Send new institutions to the onboarding form.",
                href: "/register",
              },
            ].map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="block rounded-md border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 transition hover:border-blue-200 hover:text-brand-blue"
              >
                <span className="block font-semibold text-slate-900">{item.label}</span>
                <span className="mt-1 block text-xs text-slate-500">{item.detail}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>

      <div className="soft-panel p-6">
        <h3 className="text-lg font-semibold text-slate-950">Role distribution</h3>
        <p className="mt-2 text-sm text-slate-600">
          A quick scan of platform access across all roles.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {USER_ROLE_LABELS.map((label, index) => {
            const count = users.filter((user) => user.role === index).length;
            return (
              <div key={label} className="rounded-md border border-slate-200 bg-white px-4 py-3">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                  {label}
                </p>
                <p className="mt-2 text-lg font-semibold text-slate-950">
                  {isLoading ? "..." : formatCount(count)}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
