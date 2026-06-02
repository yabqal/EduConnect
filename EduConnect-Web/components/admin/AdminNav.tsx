"use client";

import Link from "next/link";

import { getAuthRole } from "../../lib/auth/session";

const adminItems = [
  { label: "Overview", href: "/admin" },
  { label: "Users", href: "/admin/users" },
  { label: "Courses", href: "/admin/courses" },
];

const managerItems = [{ label: "Courses", href: "/admin/courses" }];

export default function AdminNav() {
  const role = getAuthRole();
  const navItems =
    role === "Admin"
      ? adminItems
      : role === "Instructor" || role === "Institution"
        ? managerItems
        : [];

  if (navItems.length === 0) {
    return null;
  }

  return (
    <nav className="mb-6 flex flex-wrap gap-3 text-sm font-medium text-slate-600">
      {navItems.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="rounded-full border border-slate-200 bg-white px-4 py-2 text-slate-700 transition hover:border-blue-200 hover:text-brand-blue"
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
