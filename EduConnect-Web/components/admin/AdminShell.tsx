import type { ReactNode } from "react";
import Link from "next/link";

import LogoutButton from "../auth/LogoutButton";
import { site } from "../../lib/constants";

type AdminShellProps = {
  children: ReactNode;
};

const navItems = [
  { label: "Overview", href: "/admin" },
  { label: "Users", href: "/admin/users" },
  { label: "Courses", href: "/admin/courses" },
];

export default function AdminShell({ children }: AdminShellProps) {
  return (
    <div className="bg-brand-gray/70">
      <div className="border-b border-slate-200 bg-white">
        <div className="page-shell flex flex-wrap items-center justify-between gap-4 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
              {site.name} Console
            </p>
            <h1 className="text-xl font-semibold text-slate-950">Admin Workspace</h1>
          </div>
          <LogoutButton />
        </div>
      </div>

      <div className="page-shell py-8">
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
        {children}
      </div>
    </div>
  );
}
