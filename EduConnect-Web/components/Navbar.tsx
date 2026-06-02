"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Menu, X } from "lucide-react";
import { useState } from "react";

import { navigation, site } from "@/lib/constants";
import BrandLogo from "@/components/BrandLogo";

 

export default function Navbar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  const isActiveLink = (href: string) => pathname === href || (href !== "/" && pathname.startsWith(href));

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-card/95 backdrop-blur">
      <div className="page-shell flex h-16 items-center justify-between gap-6">
        <Link href="/" className="flex items-center gap-3" onClick={() => setMenuOpen(false)}>
          <BrandLogo className="h-12 w-12 shrink-0 overflow-hidden rounded-md" size={48} />
          <span>
            <span className="block text-base font-semibold text-foreground">{site.name}</span>
            <span className="block text-xs text-muted-foreground">Verified online learning</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          {navigation.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className={`px-4 py-2 text-sm font-medium transition ${
                isActiveLink(item.href) ? "text-primary" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <Link href={site.auth.login} className="cta-secondary">
            Sign in
          </Link>
          <Link href={site.auth.institution} className="cta-primary">
            Register
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <button
          type="button"
          aria-label="Toggle menu"
          className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-border lg:hidden"
          onClick={() => setMenuOpen((o) => !o)}
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {menuOpen ? (
        <div className="border-t border-border bg-card lg:hidden">
          <div className="page-shell flex flex-col gap-2 py-4">
            {navigation.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="px-3 py-2 text-sm font-medium"
                onClick={() => setMenuOpen(false)}
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-2 grid gap-2">
              <Link href={site.auth.login} className="cta-secondary text-center" onClick={() => setMenuOpen(false)}>
                Sign in
              </Link>
              <Link href={site.auth.institution} className="cta-primary text-center" onClick={() => setMenuOpen(false)}>
                Register institution
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}
