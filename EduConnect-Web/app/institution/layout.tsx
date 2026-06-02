import type { ReactNode } from "react";

import PortalLayout from "@/components/layout/PortalLayout";

export default function InstitutionLayout({ children }: { children: ReactNode }) {
  return <PortalLayout role="Institution">{children}</PortalLayout>;
}
