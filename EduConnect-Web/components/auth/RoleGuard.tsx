"use client";

import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { Skeleton } from "@/components/ui/skeleton";
import { getAuthRole, getDashboardPath, type AuthRole } from "@/lib/auth/session";

type RoleGuardProps = {
  allowed: AuthRole[];
  children: ReactNode;
};

export default function RoleGuard({ allowed, children }: RoleGuardProps) {
  const router = useRouter();
  const [ok, setOk] = useState(false);

  useEffect(() => {
    const role = getAuthRole();
    if (!role) {
      router.replace("/auth/login");
      return;
    }
    if (!allowed.includes(role)) {
      router.replace(getDashboardPath(role));
      return;
    }
    setOk(true);
  }, [router, allowed]);

  if (!ok) {
    return (
      <div className="flex min-h-[40vh] flex-col gap-4 p-8">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  return <>{children}</>;
}
