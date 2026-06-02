import type { ReactNode } from "react";

import PortalLayout from "@/components/layout/PortalLayout";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <PortalLayout role="Admin">{children}</PortalLayout>;
}
