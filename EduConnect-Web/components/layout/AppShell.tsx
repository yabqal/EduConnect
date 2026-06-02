"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Building2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  School,
  Users,
  ClipboardList,
  Bell,
  UserCircle2,
  Copy,
  Award,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { clearAuthSession, getAuthUser } from "@/lib/auth/session";
import type { AuthRole } from "@/lib/auth/session";
import { fetchMyInstitution } from "@/lib/api/institution";
import {
  getCachedInstitutionProfile,
  setCachedInstitutionProfile,
  setInstitutionProfilePromise,
  getInstitutionProfilePromise,
  clearInstitutionCache,
} from "@/lib/institution-context";

export type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
};

const NAV_BY_ROLE: Record<Exclude<AuthRole, "Learner">, NavItem[]> = {
  Admin: [
    { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/admin/notifications", label: "Notifications", icon: Bell },
    { href: "/admin/users", label: "Users", icon: Users },
    { href: "/admin/institutions", label: "Institutions", icon: Building2 },
    { href: "/admin/courses", label: "Courses", icon: BookOpen },
    { href: "/admin/assessments", label: "Assessments", icon: ClipboardList },
    { href: "/admin/assignments", label: "Assignments", icon: ClipboardCheck },
    { href: "/admin/enrollments", label: "Enrollments", icon: ClipboardList },
    { href: "/admin/certificates", label: "Certificates", icon: Award },
  ],
  Institution: [
    { href: "/institution/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/institution/notifications", label: "Notifications", icon: Bell },
    { href: "/institution/instructors", label: "Instructors", icon: Users },
    { href: "/institution/courses", label: "Courses", icon: BookOpen },
    { href: "/institution/verify", label: "Verify", icon: Building2 },
  ],
  Instructor: [
    { href: "/instructor/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/instructor/notifications", label: "Notifications", icon: Bell },
    { href: "/instructor/courses", label: "Courses", icon: BookOpen },
    { href: "/instructor/assessments/create", label: "Quizzes & exams", icon: ClipboardCheck },
    { href: "/instructor/assignments", label: "Submissions", icon: ClipboardList },
    { href: "/instructor/students", label: "Students", icon: Users },
    { href: "/instructor/grading", label: "Grades", icon: GraduationCap },
    { href: "/instructor/sessions", label: "Live sessions", icon: Bell },
    { href: "/instructor/certificates", label: "Certificates", icon: Award },
  ],
};

const ROLE_LABELS: Record<Exclude<AuthRole, "Learner">, string> = {
  Admin: "Admin Portal",
  Institution: "Institution Portal",
  Instructor: "Instructor Portal",
};

type AppShellProps = {
  role: Exclude<AuthRole, "Learner">;
  children: React.ReactNode;
  notificationSlot?: React.ReactNode;
};

export default function AppShell({ role, children, notificationSlot }: AppShellProps) {
  const pathname = usePathname();
  const user = getAuthUser();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [institutionName, setInstitutionName] = useState<string | null>(
    () => getCachedInstitutionProfile()?.organizationName ?? null
  );
  const navItems = NAV_BY_ROLE[role];

  const settingsHref =
    role === "Admin" ? "/admin/settings" : role === "Institution" ? "/institution/settings" : "/instructor/settings";

  useEffect(() => {
    if (role !== "Institution") return;

    const cached = getCachedInstitutionProfile();
    if (cached) {
      setInstitutionName(cached.organizationName);
      return;
    }

    let mounted = true;
    const existing = getInstitutionProfilePromise();
    const request =
      existing ??
      fetchMyInstitution().then((profile) => {
        setCachedInstitutionProfile(profile);
        return profile;
      });

    if (!existing) {
      setInstitutionProfilePromise(request);
    }

    request
      .then((profile) => {
        if (mounted) setInstitutionName(profile.organizationName);
      })
      .catch(() => {
        if (mounted) setInstitutionName(null);
      })
      .finally(() => {
        if (!existing) setInstitutionProfilePromise(null);
      });

    return () => {
      mounted = false;
    };
  }, [role]);

  const avatarLabel = useMemo(() => {
    if (role === "Institution" && institutionName) {
      return institutionName;
    }
    return user?.fullName ?? role;
  }, [institutionName, role, user?.fullName]);

  const avatarInitials = useMemo(() => {
    if (role === "Institution" && institutionName) {
      return institutionName
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? "")
        .join("")
        .slice(0, 2) || "I";
    }

    const source = user?.fullName ?? role;
    return source
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("")
      .slice(0, 2) || "U";
  }, [institutionName, role, user?.fullName]);

  const institutionCode = useMemo(() => {
    const source = institutionName?.trim();
    if (!source) return "INSTITUTION";
    return source
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .replace(/-{2,}/g, "-")
      .slice(0, 24);
  }, [institutionName]);

  const copyInstitutionCode = async () => {
    try {
      await navigator.clipboard.writeText(institutionCode);
      toast.success("Institution code copied");
      setMenuOpen(false);
    } catch {
      toast.error("Copy failed");
    }
  };

  const handleLogout = () => {
    clearInstitutionCache();
    clearAuthSession();
    window.location.href = "/auth/login";
  };

  const sidebar = (
    <aside
      className={cn(
        "flex h-full flex-col border-r border-[#E2E8F0] bg-white transition-all duration-200",
        collapsed ? "w-[72px]" : "w-[280px]"
      )}
    >
      <div className="flex h-16 items-center justify-between border-b border-border px-4">
        {!collapsed && (
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#5798BF]">
              EduConnect
            </p>
            <p className="text-sm font-semibold text-[#0F172A]">{ROLE_LABELS[role]}</p>
          </div>
        )}
        <Button
          variant="ghost"
          size="icon"
          className="hidden lg:inline-flex"
          onClick={() => setCollapsed((v) => !v)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </Button>
      </div>
      <nav className="flex-1 space-y-1 p-3">
        {navItems.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-r-lg py-2.5 pl-3 pr-3 text-sm font-medium transition-all duration-200",
                active
                  ? "portal-sidebar-active"
                  : "border-l-[3px] border-transparent text-[#64748B] hover:bg-[#F4F9FC] hover:text-[#0F172A]"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {!collapsed && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-border p-3">
        <Button variant="ghost" className="w-full justify-start gap-3" asChild>
          <Link href={settingsHref} onClick={() => setMobileOpen(false)}>
            <Settings className="h-4 w-4" />
            {!collapsed && <span>Settings</span>}
          </Link>
        </Button>
      </div>
    </aside>
  );

  return (
    <div className="flex min-h-screen bg-[#F8FAFC]">
      <div className="hidden lg:block">{sidebar}</div>
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <div className="absolute left-0 top-0 h-full">{sidebar}</div>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#E2E8F0] bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </Button>
            <School className="h-5 w-5 text-primary lg:hidden" />
          </div>
          <div className="flex items-center gap-3">
            {notificationSlot ?? (
              <Button variant="ghost" size="icon" aria-label="Notifications" disabled>
                <Bell className="h-5 w-5 text-muted-foreground" />
              </Button>
            )}
            <div className="relative">
              <Button
                variant="ghost"
                className="flex h-auto items-center gap-3 rounded-2xl px-2 py-1.5"
                onClick={() => setMenuOpen((v) => !v)}
                aria-label="Account menu"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground shadow-sm">
                  {avatarInitials}
                </span>
              </Button>

              {menuOpen ? (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                  <div className="absolute right-0 top-full z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-border bg-card shadow-xl">
                    <div className="border-b border-border px-4 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                          {avatarInitials}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-foreground">{avatarLabel}</p>
                          <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
                          {role === "Institution" ? (
                            <p className="mt-1 truncate text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                              Code: {institutionCode}
                            </p>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    <div className="p-2">
                      {role === "Institution" ? (
                        <>
                          <MenuItem
                            href="/institution/verify"
                            label="Change institution name"
                            description="Update your profile name and documents"
                            onClick={() => setMenuOpen(false)}
                          />
                          <MenuItem
                            href="/institution/dashboard#add-instructor"
                            label="Add staff / instructors"
                            description="Create more teaching accounts"
                            onClick={() => setMenuOpen(false)}
                          />
                          <button
                            type="button"
                            onClick={copyInstitutionCode}
                            className="flex w-full items-start gap-3 rounded-xl px-3 py-3 text-left text-sm transition-colors hover:bg-muted"
                          >
                            <Copy className="mt-0.5 h-4 w-4 text-muted-foreground" />
                            <span>
                              <span className="block font-medium text-foreground">Copy institution code</span>
                              <span className="block text-xs text-muted-foreground">Human-friendly code from your name</span>
                            </span>
                          </button>
                        </>
                      ) : role === "Admin" ? (
                        <>
                          <MenuItem
                            href="/admin/users#create-admin"
                            label="Add other admins"
                            description="Create platform admin accounts"
                            onClick={() => setMenuOpen(false)}
                          />
                          <MenuItem
                            href="/admin/users"
                            label="Manage users"
                            description="Roles, activation, and passwords"
                            onClick={() => setMenuOpen(false)}
                          />
                        </>
                      ) : (
                        <>
                          <MenuItem
                            href="/instructor/courses"
                            label="Add course"
                            description="Create and manage your courses"
                            onClick={() => setMenuOpen(false)}
                          />
                          <MenuItem
                            href="/instructor/affiliation"
                            label="Update affiliation"
                            description="Change institution request"
                            onClick={() => setMenuOpen(false)}
                          />
                        </>
                      )}

                      <div className="my-2 h-px bg-border" />
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-start gap-3 rounded-xl px-3 py-3 text-left text-sm transition-colors hover:bg-muted"
                      >
                        <LogOut className="mt-0.5 h-4 w-4 text-muted-foreground" />
                        <span>
                          <span className="block font-medium text-foreground">Sign out</span>
                          <span className="block text-xs text-muted-foreground">End this session</span>
                        </span>
                      </button>
                    </div>
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </header>
        <main className="flex-1 p-4 sm:p-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}

function MenuItem({
  href,
  label,
  description,
  onClick,
}: {
  href: string;
  label: string;
  description: string;
  onClick: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="flex items-start gap-3 rounded-xl px-3 py-3 text-sm transition-colors hover:bg-muted"
    >
      <UserCircle2 className="mt-0.5 h-4 w-4 text-muted-foreground" />
      <span>
        <span className="block font-medium text-foreground">{label}</span>
        <span className="block text-xs text-muted-foreground">{description}</span>
      </span>
    </Link>
  );
}
