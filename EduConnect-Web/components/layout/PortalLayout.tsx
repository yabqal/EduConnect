"use client";

import type { ReactNode } from "react";

import AuthGuard from "@/components/auth/AuthGuard";
import RoleGuard from "@/components/auth/RoleGuard";
import AppShell from "@/components/layout/AppShell";
import NotificationBell from "@/components/layout/NotificationBell";
import type { AuthRole } from "@/lib/auth/session";

type PortalLayoutProps = {
  role: Exclude<AuthRole, "Learner">;
  children: ReactNode;
};

export default function PortalLayout({ role, children }: PortalLayoutProps) {
  return (
    <AuthGuard>
      <RoleGuard allowed={[role]}>
        <AppShell role={role} notificationSlot={<NotificationBell />}>
          {children}
        </AppShell>
      </RoleGuard>
    </AuthGuard>
  );
}
