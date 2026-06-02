"use client";

import { useParams } from "next/navigation";

import UserDetailPanel from "@/components/admin/users/UserDetailPanel";

export default function AdminUserDetailPage() {
  const params = useParams();
  const rawId = params?.id;
  const userId = Array.isArray(rawId) ? rawId[0] : rawId ?? "";

  return <UserDetailPanel userId={userId} />;
}
