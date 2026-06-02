import type { ReactNode } from "react";

import PortalLayout from "@/components/layout/PortalLayout";

export default function InstructorLayout({ children }: { children: ReactNode }) {
  return <PortalLayout role="Instructor">{children}</PortalLayout>;
}
