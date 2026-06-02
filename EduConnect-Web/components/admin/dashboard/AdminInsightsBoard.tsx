"use client";

import Link from "next/link";
import { useMemo } from "react";
import { toast } from "sonner";
import {
  BadgeCheck,
  BarChart3,
  BookOpen,
  Clock3,
  FileCheck2,
  Layers3,
  Users,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { COURSE_STATUS_LABELS, CourseStatus, ENROLLMENT_STATUS_LABELS, EnrollmentStatus, INSTITUTION_STATUS_LABELS, InstitutionStatus, MODE_LABELS } from "@/lib/api/enums";
import type { AdminCourseItem, PlatformStats } from "@/lib/api/admin";
import type { AssessmentRecord } from "@/lib/api/assessment";
import { getDocumentFullUrl, reviewInstitutionProfile, type InstitutionProfile } from "@/lib/api/institution";
import type { InstitutionStatusValue } from "@/lib/api/enums";
import type { EnrollmentRecord } from "@/lib/api/enrollment";

const numberFormatter = new Intl.NumberFormat("en-US");
const formatNumber = (value: number) => numberFormatter.format(value);
const safePercent = (value: number, total: number) => (total > 0 ? Math.round((value / total) * 100) : 0);
const statusTone = (status: InstitutionStatusValue) => {
  if (status === InstitutionStatus.Verified) return "success" as const;
  if (status === InstitutionStatus.Rejected) return "destructive" as const;
  return "warning" as const;
};
const courseTone = (status: number) => {
  if (status === CourseStatus.Published) return "success" as const;
  if (status === CourseStatus.UnderReview) return "warning" as const;
  if (status === CourseStatus.Draft) return "outline" as const;
  return "destructive" as const;
};
const enrollmentTone = (status: number) => {
  if (status === EnrollmentStatus.Completed) return "success" as const;
  if (status === EnrollmentStatus.InProgress) return "warning" as const;
  if (status === EnrollmentStatus.Active) return "outline" as const;
  if (status === EnrollmentStatus.Dropped) return "destructive" as const;
  return "warning" as const;
};
const enrollmentProgress = (status: number) => {
  if (status === EnrollmentStatus.Completed) return 100;
  if (status === EnrollmentStatus.InProgress) return 72;
  if (status === EnrollmentStatus.Active) return 44;
  if (status === EnrollmentStatus.PendingPayment) return 18;
  return 0;
};
const parseDate = (value?: string) => (value ? new Date(value).getTime() : 0);
const formatDate = (value?: string | null) => (value ? new Date(value).toLocaleDateString() : "—");

type AnalyticsBoardProps = {
  stats: PlatformStats | null;
  courses: AdminCourseItem[];
  profiles: InstitutionProfile[];
  enrollments: EnrollmentRecord[];
  assessments: AssessmentRecord[];
  loadingStats: boolean;
  loadingCourses: boolean;
  loadingProfiles: boolean;
  loadingEnrollments: boolean;
  loadingAssessments: boolean;
  onRefresh: () => void;
};

type CourseRow = {
  course: AdminCourseItem;
  enrollmentCount: number;
  assessmentCount: number;
};

type ModeSummary = {
  mode: number;
  label: string;
  courseCount: number;
  enrollmentCount: number;
  assessmentCount: number;
  publishedCount: number;
  averageEnrollments: number;
  averageAssessments: number;
};

type LearnerGroup = {
  learnerId: string;
  learnerName: string;
  enrollments: EnrollmentRecord[];
  latestEnrollmentAt: number;
};

export default function AnalyticsBoard({
  stats,
  courses,
  profiles,
  enrollments,
  assessments,
  loadingStats,
  loadingCourses,
  loadingProfiles,
  loadingEnrollments,
  loadingAssessments,
  onRefresh,
}: AnalyticsBoardProps) {
  const derived = useMemo(() => {
    const courseTitleById = new Map<string, string>();
    courses.forEach((course) => {
      courseTitleById.set(course.courseId, course.title);
    });

    const courseAssessmentCounts = new Map<string, number>();
    assessments.forEach((assessment) => {
      courseAssessmentCounts.set(assessment.courseId, (courseAssessmentCounts.get(assessment.courseId) ?? 0) + 1);
    });

    const courseEnrollments = new Map<string, EnrollmentRecord[]>();
    enrollments.forEach((enrollment) => {
      const current = courseEnrollments.get(enrollment.courseId) ?? [];
      current.push(enrollment);
      courseEnrollments.set(enrollment.courseId, current);
    });

    const courseRows: CourseRow[] = courses
      .map((course) => ({
        course,
        enrollmentCount: courseEnrollments.get(course.courseId)?.length ?? 0,
        assessmentCount: courseAssessmentCounts.get(course.courseId) ?? 0,
      }))
      .sort((left, right) => {
        const enrollmentDelta = right.enrollmentCount - left.enrollmentCount;
        if (enrollmentDelta !== 0) return enrollmentDelta;
        const assessmentDelta = right.assessmentCount - left.assessmentCount;
        if (assessmentDelta !== 0) return assessmentDelta;
        return left.course.title.localeCompare(right.course.title);
      });

    const learnerGroupsMap = new Map<string, LearnerGroup>();
    enrollments.forEach((enrollment) => {
      const key = enrollment.learnerId || enrollment.learnerName || "unknown-learner";
      const existing = learnerGroupsMap.get(key);
      if (existing) {
        existing.enrollments.push(enrollment);
        existing.latestEnrollmentAt = Math.max(existing.latestEnrollmentAt, parseDate(enrollment.enrolledAt));
        return;
      }
      learnerGroupsMap.set(key, {
        learnerId: enrollment.learnerId || key,
        learnerName: enrollment.learnerName || enrollment.learnerId || "Unknown learner",
        enrollments: [enrollment],
        latestEnrollmentAt: parseDate(enrollment.enrolledAt),
      });
    });

    const learnerGroups = [...learnerGroupsMap.values()]
      .map((group) => ({
        ...group,
        enrollments: [...group.enrollments].sort((left, right) => parseDate(right.enrolledAt) - parseDate(left.enrolledAt)),
      }))
      .sort((left, right) => {
        const countDelta = right.enrollments.length - left.enrollments.length;
        if (countDelta !== 0) return countDelta;
        const dateDelta = right.latestEnrollmentAt - left.latestEnrollmentAt;
        if (dateDelta !== 0) return dateDelta;
        return left.learnerName.localeCompare(right.learnerName);
      });

    const modeSummaries: ModeSummary[] = [0, 1].map((mode) => {
      const items = courseRows.filter((row) => row.course.mode === mode);
      const enrollmentCount = items.reduce((sum, row) => sum + row.enrollmentCount, 0);
      const assessmentCount = items.reduce((sum, row) => sum + row.assessmentCount, 0);
      return {
        mode,
        label: MODE_LABELS[mode] ?? `Mode ${mode}`,
        courseCount: items.length,
        enrollmentCount,
        assessmentCount,
        publishedCount: items.filter((row) => row.course.courseStatus === CourseStatus.Published).length,
        averageEnrollments: items.length ? Math.round(enrollmentCount / items.length) : 0,
        averageAssessments: items.length ? Math.round(assessmentCount / items.length) : 0,
      };
    });

    const institutionRows = profiles.map((profile) => {
      const institutionCourses = courseRows.filter((row) => row.course.institutionId === profile.profileId);
      const institutionEnrollments = institutionCourses.reduce((sum, row) => sum + row.enrollmentCount, 0);
      const institutionAssessments = institutionCourses.reduce((sum, row) => sum + row.assessmentCount, 0);
      return {
        profile,
        courseCount: institutionCourses.length,
        enrollmentCount: institutionEnrollments,
        assessmentCount: institutionAssessments,
        publishedCount: institutionCourses.filter((row) => row.course.courseStatus === CourseStatus.Published).length,
        averageEnrollments: institutionCourses.length ? Math.round(institutionEnrollments / institutionCourses.length) : 0,
      };
    }).sort((left, right) => right.enrollmentCount - left.enrollmentCount || right.courseCount - left.courseCount);

    const pendingInstitutions = profiles.filter((profile) => profile.status === InstitutionStatus.Pending).length;
    const verifiedInstitutions = profiles.filter((profile) => profile.status === InstitutionStatus.Verified).length;
    const publishedCourses = courseRows.filter((row) => row.course.courseStatus === CourseStatus.Published).length;
    const activeEnrollments = enrollments.filter((enrollment) => enrollment.status === EnrollmentStatus.Active || enrollment.status === EnrollmentStatus.InProgress).length;
    const gradedAssessments = stats?.gradedSubmissions ?? 0;
    const submissionCoverage = safePercent(gradedAssessments, stats?.totalSubmissions ?? 0);
    const totalInstitutionCourses = institutionRows.reduce((sum, item) => sum + item.courseCount, 0);
    const totalInstitutionEnrollments = institutionRows.reduce((sum, item) => sum + item.enrollmentCount, 0);
    const avgCoursesPerInstitution = profiles.length ? Math.round(totalInstitutionCourses / profiles.length) : 0;
    const avgEnrollmentsPerInstitution = profiles.length ? Math.round(totalInstitutionEnrollments / profiles.length) : 0;
    const verificationRate = safePercent(verifiedInstitutions, profiles.length);
    const modeKnownCourses = courseRows.filter((row) => row.course.mode !== undefined).length;

    return {
      courseRows,
      learnerGroups,
      courseTitleById,
      modeSummaries,
      institutionRows,
      pendingInstitutions,
      verifiedInstitutions,
      publishedCourses,
      activeEnrollments,
      gradedAssessments,
      submissionCoverage,
      avgCoursesPerInstitution,
      avgEnrollmentsPerInstitution,
      verificationRate,
      modeKnownCourses,
      topCourses: courseRows.slice(0, 8),
      assessmentFocusedCourses: [...courseRows]
        .filter((row) => row.assessmentCount > 0)
        .sort((left, right) => {
          const assessmentDelta = right.assessmentCount - left.assessmentCount;
          if (assessmentDelta !== 0) return assessmentDelta;
          return right.enrollmentCount - left.enrollmentCount;
        })
        .slice(0, 8),
    };
  }, [assessments, courses, enrollments, profiles, stats]);

  const metrics = [
    {
      label: "Users",
      value: formatNumber(stats?.totalUsers ?? 0),
      hint: `${formatNumber(stats?.totalLearners ?? 0)} learners, ${formatNumber(stats?.totalInstructors ?? 0)} instructors`,
      icon: Users,
      accent: "from-sky-500 via-cyan-500 to-emerald-400",
    },
    {
      label: "Courses",
      value: formatNumber(stats?.totalCourses ?? courses.length),
      hint: `${formatNumber(derived.publishedCourses)} published, ${formatNumber(courses.length - derived.publishedCourses)} other`,
      icon: BookOpen,
      accent: "from-indigo-500 via-blue-500 to-cyan-400",
    },
    {
      label: "Enrollments",
      value: formatNumber(stats?.totalEnrollments ?? enrollments.length),
      hint: `${formatNumber(derived.activeEnrollments)} active or in progress`,
      icon: Layers3,
      accent: "from-emerald-500 via-teal-500 to-sky-400",
    },
    {
      label: "Assessments",
      value: formatNumber(stats?.totalAssessments ?? assessments.length),
      hint: `${formatNumber(derived.gradedAssessments)} graded submissions`,
      icon: FileCheck2,
      accent: "from-slate-700 via-slate-500 to-slate-300",
    },
  ];

  const loading = loadingStats || loadingCourses || loadingProfiles || loadingEnrollments || loadingAssessments;
  const pendingProfiles = profiles.filter((profile) => profile.status === InstitutionStatus.Pending);
  const reviewedProfiles = profiles.filter((profile) => profile.status !== InstitutionStatus.Pending).slice(0, 3);

  const review = async (profileId: string, status: InstitutionStatusValue) => {
    try {
      await reviewInstitutionProfile(profileId, status);
      toast.success(`Marked as ${INSTITUTION_STATUS_LABELS[status]}`);
      onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Review failed");
    }
  };

  return (
    <div className="space-y-8">
      <section className="overflow-hidden rounded-[2rem] border border-border/70 bg-gradient-to-br from-background via-background to-muted/40 p-6 shadow-sm">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl space-y-4">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Platform dashboard</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-3xl border border-border bg-card p-4">
                <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                  <Clock3 className="h-4 w-4 text-sky-500" />
                  Institutions pending review
                </div>
                <p className="mt-2 text-3xl font-semibold">{formatNumber(derived.pendingInstitutions)}</p>
                <p className="mt-1 text-xs text-muted-foreground">Verification queue from the backend.</p>
              </div>
              <div className="rounded-3xl border border-border bg-card p-4">
                <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                  <BadgeCheck className="h-4 w-4 text-emerald-500" />
                  Verified institutions
                </div>
                <p className="mt-2 text-3xl font-semibold">{formatNumber(derived.verifiedInstitutions)}</p>
                <p className="mt-1 text-xs text-muted-foreground">Institutional trust status.</p>
              </div>
              <div className="rounded-3xl border border-border bg-card p-4">
                <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                  <BarChart3 className="h-4 w-4 text-violet-500" />
                  Submission coverage
                </div>
                <p className="mt-2 text-3xl font-semibold">{derived.submissionCoverage}%</p>
                <p className="mt-1 text-xs text-muted-foreground">Graded submissions over total submissions.</p>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button onClick={onRefresh} disabled={loading}>
              {loading ? "Refreshing..." : "Refresh data"}
            </Button>
            <Button variant="outline" asChild>
              <Link href="/admin/enrollments">Open enrollments</Link>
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

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
          <p className="text-sm font-medium text-muted-foreground">Institutions</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight">{formatNumber(profiles.length)}</p>
          <p className="mt-2 text-xs text-muted-foreground">Total institutions in the portal.</p>
        </div>
        <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
          <p className="text-sm font-medium text-muted-foreground">Verification rate</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight">{formatNumber(derived.verificationRate)}%</p>
          <p className="mt-2 text-xs text-muted-foreground">Verified institutions out of all profiles.</p>
        </div>
        <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
          <p className="text-sm font-medium text-muted-foreground">Courses per institution</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight">{formatNumber(derived.avgCoursesPerInstitution)}</p>
          <p className="mt-2 text-xs text-muted-foreground">Average number of released courses.</p>
        </div>
        <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
          <p className="text-sm font-medium text-muted-foreground">Enrollments per institution</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight">{formatNumber(derived.avgEnrollmentsPerInstitution)}</p>
          <p className="mt-2 text-xs text-muted-foreground">Average total enrollments.</p>
        </div>
      </section>

      <section className="rounded-[1.75rem] border border-border bg-card p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold">Learning mode analytics</h3>
            <p className="text-sm text-muted-foreground">Self-paced and instructor-led course comparison.</p>
          </div>
          <Badge variant="outline">Course mode split</Badge>
        </div>

        {derived.modeKnownCourses < derived.courseRows.length ? (
          <p className="mt-2 text-xs text-muted-foreground">
            Mode data available for {formatNumber(derived.modeKnownCourses)} of {formatNumber(derived.courseRows.length)} courses.
          </p>
        ) : null}

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {derived.modeSummaries.map((summary) => (
            <div key={summary.mode} className="rounded-3xl border border-border/70 bg-background p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">{summary.label}</p>
                  <p className="mt-1 text-2xl font-semibold">{formatNumber(summary.courseCount)} courses</p>
                </div>
                <Badge variant={summary.mode === 0 ? "outline" : "success"}>{summary.mode === 0 ? "Self-paced" : "Instructor-led"}</Badge>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-border bg-card p-3">
                  <p className="text-xs text-muted-foreground">Enrollments</p>
                  <p className="mt-1 text-lg font-semibold">{formatNumber(summary.enrollmentCount)}</p>
                </div>
                <div className="rounded-2xl border border-border bg-card p-3">
                  <p className="text-xs text-muted-foreground">Assessments</p>
                  <p className="mt-1 text-lg font-semibold">{formatNumber(summary.assessmentCount)}</p>
                </div>
                <div className="rounded-2xl border border-border bg-card p-3">
                  <p className="text-xs text-muted-foreground">Published</p>
                  <p className="mt-1 text-lg font-semibold">{formatNumber(summary.publishedCount)}</p>
                </div>
                <div className="rounded-2xl border border-border bg-card p-3">
                  <p className="text-xs text-muted-foreground">Avg enrollments</p>
                  <p className="mt-1 text-lg font-semibold">{formatNumber(summary.averageEnrollments)}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="rounded-[1.75rem] border border-border bg-card p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold">Courses vs enrollments</h3>
            </div>
            <Badge variant="outline">Ranked by enrollments</Badge>
          </div>

          <div className="mt-6 overflow-hidden rounded-3xl border border-border/70">
            <table className="w-full text-sm">
              <thead className="bg-muted/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Rank</th>
                  <th className="px-4 py-3">Course</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Enrollments</th>
                  <th className="px-4 py-3">Assessments</th>
                </tr>
              </thead>
              <tbody>
                {derived.topCourses.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                      No courses available for ranking yet.
                    </td>
                  </tr>
                ) : (
                  derived.topCourses.map((row, index) => (
                    <tr key={row.course.courseId} className="border-t border-border/70 align-top">
                      <td className="px-4 py-4 font-semibold text-muted-foreground">#{index + 1}</td>
                      <td className="px-4 py-4">
                        <p className="font-medium">{row.course.title}</p>
                      </td>
                      <td className="px-4 py-4">
                        <Badge variant={courseTone(row.course.courseStatus)}>{COURSE_STATUS_LABELS[row.course.courseStatus]}</Badge>
                      </td>
                      <td className="px-4 py-4 font-semibold">{formatNumber(row.enrollmentCount)}</td>
                      <td className="px-4 py-4 font-semibold">{formatNumber(row.assessmentCount)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

      </section>

      <section className="rounded-[1.75rem] border border-border bg-card p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold">Learner subscriptions and course progress</h3>
          </div>
          <Badge variant="outline">Grouped by learner</Badge>
        </div>

        <div className="mt-6 grid gap-4 xl:grid-cols-2">
          {derived.learnerGroups.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-background p-6 text-center text-sm text-muted-foreground xl:col-span-2">
              No learner enrollment records were returned by the backend.
            </div>
          ) : (
            derived.learnerGroups.slice(0, 6).map((group) => (
              <div key={group.learnerId} className="rounded-2xl border border-border/70 bg-background p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{group.learnerName}</p>
                  </div>
                  <Badge variant="outline">{formatNumber(group.enrollments.length)} courses</Badge>
                </div>
                <div className="mt-4 space-y-3">
                  {group.enrollments.slice(0, 4).map((enrollment) => {
                    const progress = enrollmentProgress(enrollment.status);
                    const courseName = derived.courseTitleById.get(enrollment.courseId) || enrollment.courseTitle || "Untitled course";
                    return (
                      <div key={enrollment.enrollmentId} className="rounded-2xl border border-border/70 p-3">
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">{courseName}</p>
                            <p className="mt-1 text-xs text-muted-foreground">Enrolled {formatDate(enrollment.enrolledAt)}</p>
                          </div>
                          <Badge variant={enrollmentTone(enrollment.status)}>{ENROLLMENT_STATUS_LABELS[enrollment.status]}</Badge>
                        </div>
                        <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                          <span>Progress</span>
                          <span className="font-medium text-foreground">{progress}%</span>
                        </div>
                      </div>
                    );
                  })}
                  {group.enrollments.length > 4 ? (
                    <p className="text-xs text-muted-foreground">+{group.enrollments.length - 4} more courses</p>
                  ) : null}
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <div className="rounded-[1.75rem] border border-border bg-card p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold">Institution review</h3>
              <p className="text-sm text-muted-foreground">Pending submissions and the latest reviewed institutions.</p>
            </div>
            <Badge variant="outline">{formatNumber(derived.pendingInstitutions)} pending</Badge>
          </div>

          <div className="mt-5 space-y-4">
            {pendingProfiles.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-background p-6 text-center text-sm text-muted-foreground">
                No institutions are waiting for review.
              </div>
            ) : (
              pendingProfiles.slice(0, 3).map((profile) => (
                <div key={profile.profileId} className="rounded-2xl border border-border/70 bg-background p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium">{profile.organizationName}</p>
                      <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{profile.description || "No description provided."}</p>
                      <p className="mt-2 text-xs text-muted-foreground">Submitted {profile.submittedAt ? new Date(profile.submittedAt).toLocaleString() : "recently"}</p>
                    </div>
                    <Badge variant="warning">Pending</Badge>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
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
              ))
            )}
          </div>
        </div>

        <div className="rounded-[1.75rem] border border-border bg-card p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold">Recently reviewed institutions</h3>
              <p className="text-sm text-muted-foreground">Latest review outcomes from the backend.</p>
            </div>
            <Badge variant="outline">{formatNumber(derived.verifiedInstitutions)} verified</Badge>
          </div>
          <div className="mt-5 space-y-3">
            {reviewedProfiles.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-background p-6 text-center text-sm text-muted-foreground">
                No review history returned yet.
              </div>
            ) : (
              reviewedProfiles.map((profile) => (
                <div key={profile.profileId} className="flex items-center justify-between gap-3 rounded-2xl border border-border/70 bg-background px-4 py-3">
                  <div>
                    <p className="text-sm font-medium">{profile.organizationName}</p>
                    <p className="text-xs text-muted-foreground">{profile.reviewedAt ? `Reviewed ${new Date(profile.reviewedAt).toLocaleDateString()}` : "Reviewed recently"}</p>
                  </div>
                  <Badge variant={statusTone(profile.status)}>{INSTITUTION_STATUS_LABELS[profile.status]}</Badge>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      <section className="rounded-[1.75rem] border border-border bg-card p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold">Institutions by course activity</h3>
            <p className="text-sm text-muted-foreground">Released courses, enrollments, and publishing activity per institution.</p>
          </div>
          <Badge variant="outline">Ranked by enrollments</Badge>
        </div>

        <div className="mt-5 overflow-hidden rounded-3xl border border-border/70">
          <table className="w-full text-sm">
            <thead className="bg-muted/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Institution</th>
                <th className="px-4 py-3">Courses released</th>
                <th className="px-4 py-3">Enrollments</th>
                <th className="px-4 py-3">Published</th>
                <th className="px-4 py-3">Avg/course</th>
              </tr>
            </thead>
            <tbody>
              {derived.institutionRows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                    No institution analytics available yet.
                  </td>
                </tr>
              ) : (
                derived.institutionRows.slice(0, 6).map((item) => (
                  <tr key={item.profile.profileId} className="border-t border-border/70">
                    <td className="px-4 py-4">
                      <p className="font-medium">{item.profile.organizationName}</p>
                      <p className="text-xs text-muted-foreground">{INSTITUTION_STATUS_LABELS[item.profile.status]}</p>
                    </td>
                    <td className="px-4 py-4 font-semibold">{formatNumber(item.courseCount)}</td>
                    <td className="px-4 py-4 font-semibold">{formatNumber(item.enrollmentCount)}</td>
                    <td className="px-4 py-4 font-semibold">{formatNumber(item.publishedCount)}</td>
                    <td className="px-4 py-4 font-semibold">{formatNumber(item.averageEnrollments)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
