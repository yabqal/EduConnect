"use client";

import { usePathname } from "next/navigation";

import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";

const HIDE_PREFIXES = ["/admin", "/institution", "/instructor", "/auth"];

export default function MarketingChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const hide = HIDE_PREFIXES.some((p) => pathname.startsWith(p));

  if (hide) {
    return <>{children}</>;
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
