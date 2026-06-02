"use client";

import Link from "next/link";
import { useMemo } from "react";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowUpRight,
  BadgeCheck,
  BarChart3,
  BookOpen,
  Building2,
  Clock3,
  FileCheck2,
  Layers3,
  ShieldAlert,
  TrendingUp,
  Users,
 
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { COURSE_STATUS_LABELS, CourseStatus, INSTITUTION_STATUS_LABELS, InstitutionStatus } from "@/lib/api/enums";
import type { AdminCourseItem, PlatformStats } from "@/lib/api/admin";
import { getDocumentFullUrl, reviewInstitutionProfile, type InstitutionProfile } from "@/lib/api/institution";
import type { InstitutionStatusValue } from "@/lib/api/enums";

const numberFormatter = new Intl.NumberFormat("en-US");
const compactFormatter = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

const safePercent = (value: number, total: number) => (total > 0 ? Math.round((value / total) * 100) : 0);
const clamp = (value: number) => Math.min(100, Math.max(0, value));
const formatNumber = (value: number) => numberFormatter.format(value);
const formatCompact = (value: number) => compactFormatter.format(value);


const statusTone = (status: InstitutionStatusValue) => {
  if (status === InstitutionStatus.Verified) return "success" as const;
  if (status === InstitutionStatus.Rejected) return "destructive" as const;
  return "warning" as const;
};

type AnalyticsBoardProps = {
  stats: PlatformStats | null;
  courses: AdminCourseItem[];
  profiles: InstitutionProfile[];
  loadingStats: boolean;
  loadingCourses: boolean;
  loadingProfiles: boolean;
  onRefresh: () => void;
};

export default function AnalyticsBoard({
  stats,
  courses,
  profiles,
  loadingStats,
  loadingCourses,
  loadingProfiles,
  onRefresh,
}: AnalyticsBoardProps) {
  const derived = useMemo(() => {
    const totalInstitutions = profiles.length || stats?.totalInstitutions || 0;
    const pendingInstitutions = profiles.filter((profile) => profile.status === InstitutionStatus.Pending).length;
    const verifiedInstitutions = profiles.filter((profile) => profile.status === InstitutionStatus.Verified).length;
    const rejectedInstitutions = profiles.filter((profile) => profile.status === InstitutionStatus.Rejected).length;
    // Payment/revenue metrics removed — only backend-provided analytics are shown
    const topCourses = [...courses].sort((left, right) => right.activeEnrollments - left.activeEnrollments).slice(0, 5);
    const activeCourses = courses.filter((course) => course.courseStatus === CourseStatus.Published).length;
    const draftCourses = courses.filter((course) => course.courseStatus === CourseStatus.Draft).length;

    const publishRate = safePercent(stats?.publishedCourses ?? activeCourses, stats?.totalCourses ?? courses.length);
    const gradingRate = safePercent(stats?.gradedSubmissions ?? 0, stats?.totalSubmissions ?? 0);
    const activationRate = safePercent(stats?.activeEnrollments ?? 0, stats?.totalEnrollments ?? 0);
    const certificateCoverage = safePercent(stats?.totalCertificates ?? 0, stats?.activeEnrollments ?? stats?.totalEnrollments ?? 0);
    const verificationRate = safePercent(verifiedInstitutions, totalInstitutions);
    const backlogRate = safePercent(pendingInstitutions, totalInstitutions);
    const healthScore = Math.round((publishRate + gradingRate + activationRate + verificationRate + (100 - backlogRate)) / 5);

    return {
      totalInstitutions,
      pendingInstitutions,
      verifiedInstitutions,
      rejectedInstitutions,
      topCourses,
      activeCourses,
      draftCourses,
      publishRate,
      gradingRate,
      activationRate,
      certificateCoverage,
      verificationRate,
      backlogRate,
      healthScore,
    };
  }, [courses, profiles, stats]);

  const metrics = [
    {
      label: "Total users",
      value: formatNumber(stats?.totalUsers ?? 0),
      hint: `${formatNumber(stats?.totalLearners ?? 0)} learners and ${formatNumber(stats?.totalInstructors ?? 0)} instructors`,
      icon: Users,
      accent: "from-sky-500 via-cyan-500 to-emerald-400",
    },
    {
      label: "Courses in portfolio",
      value: formatNumber(stats?.totalCourses ?? courses.length),
      hint: `${formatNumber(stats?.publishedCourses ?? derived.activeCourses)} published, ${formatNumber(stats?.draftCourses ?? derived.draftCourses)} draft`,
      icon: BookOpen,
      accent: "from-indigo-500 via-blue-500 to-cyan-400",
    },
    {
      label: "Enrollment flow",
      value: formatNumber(stats?.activeEnrollments ?? 0),
      hint: `${formatPercent(stats?.activeEnrollments ?? 0, stats?.totalEnrollments ?? 0)} of enrollments are active`,
      icon: TrendingUp,
      accent: "from-emerald-500 via-teal-500 to-sky-400",
    },
    {
      label: "Certificates issued",
      value: formatNumber(stats?.totalCertificates ?? 0),
      hint: `${formatPercent(stats?.totalCertificates ?? 0, stats?.activeEnrollments ?? stats?.totalEnrollments ?? 0)} coverage across active learners`,
      icon: FileCheck2,
      accent: "from-slate-700 via-slate-500 to-slate-300",
    },
  ];

  const operations = [
    {
      label: "Courses",
      href: "/admin/courses",
      description: "Moderate publishing, removal, and course ownership.",
      icon: BookOpen,
    },
    {
      label: "Enrollments",
      href: "/admin/enrollments",
      description: "Track lifecycle changes and override access when needed.",
      icon: Layers3,
    },
    {
      label: "Assessments",
      href: "/admin/assessments",
      description: "Inspect quizzes, exams, and assessment status at scale.",
      icon: BarChart3,
    },
    {
      label: "Certificates",
      href: "/admin/certificates",
      description: "Manual issuance, backfill, and certificate registry review.",
      icon: FileCheck2,
    },
    {
      label: "Institutions",
      href: "/admin/institutions",
      description: "Review approvals, revoke access, and inspect submissions.",
      icon: Building2,
    },
    {
      label: "Users",
      href: "/admin/users",
      description: "Manage accounts, roles, and institutional identities.",
      icon: BadgeCheck,
    },
  ];

  const pendingProfiles = profiles.filter((profile) => profile.status === InstitutionStatus.Pending);
  const reviewedProfiles = profiles
    .filter((profile) => profile.status !== InstitutionStatus.Pending)
    .slice(0, 3);

  const review = async (profileId: string, status: InstitutionStatusValue) => {
    try {
      await reviewInstitutionProfile(profileId, status);
      toast.success(`Marked as ${INSTITUTION_STATUS_LABELS[status]}`);
      onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Review failed");
    }
  };

  const loading = loadingStats || loadingCourses || loadingProfiles;

  return (
    <div className="space-y-8">
      <section className="soft-panel overflow-hidden border border-border/60 bg-gradient-to-br from-background via-background to-muted/30 p-6 shadow-sm">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={stats ? "success" : "warning"}>{stats ? "Live analytics" : "Analytics offline"}</Badge>
              <Badge variant="outline">Updated from platform APIs</Badge>
            </div>
            <div>
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Platform operations and analytics</h2>
              <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
                This dashboard now shows governance and learning signals together: not just totals, but how the platform is moving.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-border bg-card p-4">
                <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                  <ShieldAlert className="h-4 w-4 text-amber-500" />
                  Health score
                </div>
                <p className="mt-2 text-3xl font-semibold">{derived.healthScore}%</p>
                <p className="mt-1 text-xs text-muted-foreground">Composite from publishing, grading, activation, and verification.</p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-4">
                <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                  <ShieldAlert className="h-4 w-4 text-emerald-500" />
                  Platform signals
                </div>
                <p className="mt-2 text-3xl font-semibold">{formatNumber(stats?.totalUsers ?? 0)}</p>
                <p className="mt-1 text-xs text-muted-foreground">Operational counts sourced from platform APIs.</p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-4">
                <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                  <Clock3 className="h-4 w-4 text-sky-500" />
                  Verification queue
                </div>
                <p className="mt-2 text-3xl font-semibold">{formatNumber(derived.pendingInstitutions)}</p>
                <p className="mt-1 text-xs text-muted-foreground">Pending institution submissions waiting for review.</p>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button onClick={onRefresh} disabled={loading}>
              {loading ? "Refreshing..." : "Refresh analytics"}
            </Button>
            <Button variant="outline" asChild>
              <Link href="/admin/institutions">Open institutions</Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <div key={metric.label} className="rounded-3xl border border-border bg-card p-5 shadow-sm">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">{metric.label}</p>
                  <p className="mt-2 text-3xl font-semibold tracking-tight">{metric.value}</p>
                  <p className="mt-2 text-xs text-muted-foreground">{metric.hint}</p>
                </div>
                <div className={`rounded-2xl bg-gradient-to-br ${metric.accent} p-3 text-white shadow-lg`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            </div>
          );
        })}
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="soft-panel p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold">Learning pipeline</h3>
              <p className="text-sm text-muted-foreground">A sequential view from enrollments to certificates, with health signals on each stage.</p>
            </div>
            <Badge variant="outline">Derived from platform totals</Badge>
          </div>

          <div className="mt-6 space-y-5">
            {[
              { label: "Enrollments", value: stats?.totalEnrollments ?? 0, tone: "from-sky-500 to-cyan-400", note: "All recorded enrollments" },
              { label: "Active enrollments", value: stats?.activeEnrollments ?? 0, tone: "from-emerald-500 to-teal-400", note: "Learners currently active" },
              { label: "Graded submissions", value: stats?.gradedSubmissions ?? 0, tone: "from-violet-500 to-fuchsia-400", note: "Assessments that reached grading" },
              { label: "Certificates", value: stats?.totalCertificates ?? 0, tone: "from-slate-700 to-slate-400", note: "Issued credentials" },
            ].map((stage, index, list) => {
              const max = Math.max(...list.map((item) => item.value), 1);
              return (
                <div key={stage.label} className="rounded-2xl border border-border bg-background p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-medium">{stage.label}</p>
                      <p className="text-xs text-muted-foreground">{stage.note}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-semibold">{formatNumber(stage.value)}</p>
                      <p className="text-xs text-muted-foreground">{safePercent(stage.value, max)}% of pipeline peak</p>
                    </div>
                  </div>
                  <div className="mt-3 h-3 overflow-hidden rounded-full bg-muted">
                    <div className={`h-full rounded-full bg-gradient-to-r ${stage.tone}`} style={{ width: `${clamp((stage.value / max) * 100)}%` }} />
                  </div>
                  {index < list.length - 1 ? <div className="mx-auto mt-3 h-3 w-px bg-border" /> : null}
                </div>
              );
            })}
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-border bg-background p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-medium">Publishing rate</p>
                  <p className="text-xs text-muted-foreground">Published courses over total courses.</p>
                </div>
                <Badge variant="outline">{derived.publishRate}%</Badge>
              </div>
              <div className="mt-4 h-3 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-blue-500 to-cyan-400" style={{ width: `${derived.publishRate}%` }} />
              </div>
            </div>
            <div className="rounded-2xl border border-border bg-background p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-medium">Grading rate</p>
                  <p className="text-xs text-muted-foreground">Graded submissions over total submissions.</p>
                </div>
                <Badge variant="outline">{derived.gradingRate}%</Badge>
              </div>
              <div className="mt-4 h-3 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-teal-500 to-sky-400" style={{ width: `${derived.gradingRate}%` }} />
              </div>
            </div>
            <div className="rounded-2xl border border-border bg-background p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-medium">Certificate coverage</p>
                  <p className="text-xs text-muted-foreground">Issued certificates relative to active enrollment volume.</p>
                </div>
                <Badge variant="outline">{derived.certificateCoverage}%</Badge>
              </div>
              <div className="mt-4 h-3 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-gradient-to-r from-slate-700 via-slate-500 to-slate-300" style={{ width: `${derived.certificateCoverage}%` }} />
              </div>
            </div>
            <div className="rounded-2xl border border-border bg-background p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-medium">Verification backlog</p>
                  <p className="text-xs text-muted-foreground">Pending institutions over the total review pool.</p>
                </div>
                <Badge variant="outline">{derived.backlogRate}%</Badge>
              </div>
              <div className="mt-4 h-3 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-gradient-to-r from-amber-500 via-orange-500 to-red-400" style={{ width: `${derived.backlogRate}%` }} />
              </div>
            </div>
          </div>
        </div>

        <div className="soft-panel p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold">Institution oversight</h3>
              <p className="text-sm text-muted-foreground">Live review queue and status breakdown.</p>
            </div>
            <Badge variant="outline">{derived.verifiedInstitutions} verified</Badge>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {[
              { label: "Pending", value: derived.pendingInstitutions, tone: "warning" as const },
              { label: "Verified", value: derived.verifiedInstitutions, tone: "success" as const },
              { label: "Rejected", value: derived.rejectedInstitutions, tone: "destructive" as const },
            ].map((item) => (
              <div key={item.label} className="rounded-2xl border border-border bg-background p-4">
                <p className="text-xs uppercase tracking-wide text-muted-foreground">{item.label}</p>
                <p className="mt-2 text-2xl font-semibold">{formatNumber(item.value)}</p>
                <Badge className="mt-3" variant={item.tone}>{INSTITUTION_STATUS_LABELS[item.label === "Pending" ? InstitutionStatus.Pending : item.label === "Verified" ? InstitutionStatus.Verified : InstitutionStatus.Rejected]}</Badge>
              </div>
            ))}
          </div>

          <div className="mt-6 space-y-4">
            {pendingProfiles.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-background p-6 text-center text-sm text-muted-foreground">
                No institutions are waiting for review.
              </div>
            ) : (
              pendingProfiles.slice(0, 4).map((profile) => (
                <div key={profile.profileId} className="rounded-2xl border border-border bg-background p-4">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium">{profile.organizationName}</p>
                        <Badge variant="warning">Pending</Badge>
                      </div>
                      <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{profile.description || "No description provided."}</p>
                      <p className="mt-2 text-xs text-muted-foreground">
                        Submitted {profile.submittedAt ? new Date(profile.submittedAt).toLocaleString() : "recently"}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {profile.documentUrl ? (
                        <Button variant="outline" asChild>
                          <a href={getDocumentFullUrl(profile.documentUrl)} target="_blank" rel="noreferrer">
                            View file
                          </a>
                        </Button>
                      ) : null}
                      <Button size="sm" onClick={() => review(profile.profileId, InstitutionStatus.Verified)}>
                        Approve
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => review(profile.profileId, InstitutionStatus.Rejected)}>
                        Reject
                      </Button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {reviewedProfiles.length > 0 ? (
            <div className="mt-6 rounded-2xl border border-border bg-background p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-medium">Recently reviewed</p>
                  <p className="text-xs text-muted-foreground">Use the institutions page to revoke or restore status.</p>
                </div>
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/admin/institutions">Open review page</Link>
                </Button>
              </div>
              <div className="mt-4 space-y-3">
                {reviewedProfiles.map((profile) => (
                  <div key={profile.profileId} className="flex items-center justify-between gap-3 rounded-xl border border-border/70 px-3 py-2">
                    <div>
                      <p className="text-sm font-medium">{profile.organizationName}</p>
                      <p className="text-xs text-muted-foreground">{profile.reviewedAt ? `Reviewed ${new Date(profile.reviewedAt).toLocaleDateString()}` : "Reviewed recently"}</p>
                    </div>
                    <Badge variant={statusTone(profile.status)}>{INSTITUTION_STATUS_LABELS[profile.status]}</Badge>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="soft-panel p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold">Course portfolio</h3>
              <p className="text-sm text-muted-foreground">Top courses by active enrollments, with status and revenue context.</p>
            </div>
            <Badge variant="outline">{formatNumber(courses.length)} courses loaded</Badge>
          </div>
          <div className="mt-5 space-y-4">
            {derived.topCourses.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-background p-6 text-center text-sm text-muted-foreground">
                No courses available for analytics yet.
              </div>
            ) : (
              derived.topCourses.map((course, index) => {
                const topEnrollments = Math.max(...derived.topCourses.map((item) => item.activeEnrollments), 1);
                return (
                  <div key={course.courseId} className="rounded-2xl border border-border bg-background p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-medium">{course.title}</p>
                          <Badge variant="outline">{COURSE_STATUS_LABELS[course.courseStatus]}</Badge>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">{course.courseId}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-semibold">{formatNumber(course.activeEnrollments)}</p>
                      </div>
                    </div>
                    <div className="mt-4 h-3 overflow-hidden rounded-full bg-muted">
                      <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-blue-500 to-cyan-400" style={{ width: `${clamp((course.activeEnrollments / topEnrollments) * 100)}%` }} />
                    </div>
                    <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                      <span>Rank #{index + 1}</span>
                      <span>{safePercent(course.activeEnrollments, topEnrollments)}% of top-course activity</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="soft-panel p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold">Action center</h3>
              <p className="text-sm text-muted-foreground">Navigate into deeper admin workflows.</p>
            </div>
            <Badge variant="outline">Fast access</Badge>
          </div>
          <div className="mt-5 grid gap-3">
            {operations.map((operation) => {
              const Icon = operation.icon;
              return (
                <Button key={operation.href} variant="outline" className="h-auto justify-start px-4 py-4" asChild>
                  <Link href={operation.href}>
                    <div className="flex w-full items-start gap-3 text-left">
                      <div className="rounded-2xl bg-muted p-2 text-foreground">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-3">
                          <span className="font-medium">{operation.label}</span>
                          <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">{operation.description}</p>
                      </div>
                    </div>
                  </Link>
                </Button>
              );
            })}
          </div>

          <div className="mt-6 rounded-2xl border border-border bg-background p-4">
            <p className="font-medium">Dashboard interpretation</p>
            <p className="mt-2 text-sm text-muted-foreground">
              {stats
                ? `Publishing is at ${derived.publishRate}%, grading is at ${derived.gradingRate}%, and certificate coverage is at ${derived.certificateCoverage}%. This is a management view, not a static scorecard.`
                : "Waiting for live platform data to build the operational picture."}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

function formatPercent(value: number, total: number) {
  return `${safePercent(value, total)}%`;
}
