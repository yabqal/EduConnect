"use client";

import { useRouter } from "next/navigation";

import { clearAuthSession } from "../../lib/auth/session";

export default function LogoutButton() {
  const router = useRouter();

  const handleLogout = () => {
    clearAuthSession();
    router.replace("/login");
  };

  return (
    <button
      type="button"
      onClick={handleLogout}
      className="rounded-md border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:text-brand-blue"
    >
      Log out
    </button>
  );
}
