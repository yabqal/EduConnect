"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Activity,
  BookOpen,
  Building2,
  ClipboardList,
  FileCheck2,
  GraduationCap,
  ShieldCheck,
  TrendingUp,
  Users,
} from "lucide-react";

import AreaChart from "@/components/dashboard/AreaChart";
import DashboardHero, { type DateRange } from "@/components/dashboard/DashboardHero";
import DashboardShell from "@/components/dashboard/DashboardShell";
import EmptyState from "@/components/dashboard/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  fetchAdminCourses,
  fetchAdminStats,
  type AdminCourseItem,
  type PlatformStats,
} from "@/lib/api/admin";
import { fetchAssessmentsByCourse } from "@/lib/api/assessment";
import { COURSE_STATUS_LABELS, InstitutionStatus, INSTITUTION_STATUS_LABELS } from "@/lib/api/enums";
import { fetchAllEnrollments, type EnrollmentRecord } from "@/lib/api/enrollment";
import {
  fetchInstitutionProfiles,
  reviewInstitutionProfile,
  type InstitutionProfile,
} from "@/lib/api/institution";
import { downloadCsv } from "@/lib/dashboard/export";
import { formatDate, formatMetric } from "@/lib/dashboard/format";
import { computePlatformHealth } from "@/lib/dashboard/health";
import {
  bucketByMonth,
  sparklineFromBuckets,
  trendPercent,
} from "@/lib/dashboard/time-series";

type LearnerGroup = {
  learnerId: string;
  learnerName: string;
  courseCount: number;
  latestEnrollmentAt: string;
  dominantStatus: number;
};

export default function EnterpriseAdminDashboard() {
  const [dateRange, setDateRange] = useState<DateRange>("30d");
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [courses, setCourses] = useState<AdminCourseItem[]>([]);
  const [profiles, setProfiles] = useState<InstitutionProfile[]>([]);
  const [enrollments, setEnrollments] = useState<EnrollmentRecord[]>([]);
  const [assessmentDates, setAssessmentDates] = useState<string[]>([]);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const now = new Date();
      let startDate: string | undefined;
      if (dateRange === "7d") {
        startDate = new Date(now.setDate(now.getDate() - 7)).toISOString();
      } else if (dateRange === "30d") {
        startDate = new Date(now.setDate(now.getDate() - 30)).toISOString();
      } else if (dateRange === "90d") {
        startDate = new Date(now.setDate(now.getDate() - 90)).toISOString();
      }

      const [nextStats, nextCourses, nextProfiles, nextEnrollments] = await Promise.all([
        fetchAdminStats(startDate, undefined),
        fetchAdminCourses(startDate, undefined),
        fetchInstitutionProfiles(), // Profiles don't really need filtering unless requested, but we'll leave it
        fetchAllEnrollments(startDate, undefined),
      ]);
      setStats(nextStats);
      setCourses(nextCourses);
      setProfiles(nextProfiles);
      setEnrollments(nextEnrollments);

      const ranked = [...nextCourses].sort((a, b) => b.activeEnrollments - a.activeEnrollments).slice(0, 12);
      const assessmentLists = await Promise.all(
        ranked.map((course) => fetchAssessmentsByCourse(course.courseId).catch(() => []))
      );
      const dates = assessmentLists.flatMap((list) =>
        list.map((a) => a.dueDate).filter((d): d is string => Boolean(d))
      );
      setAssessmentDates(dates);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load dashboard");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [dateRange]);

  useEffect(() => {
    load();
  }, [load]);

  const filteredEnrollments = enrollments;
  const filteredCourses = courses;

  const enrollmentBuckets = useMemo(
    () => bucketByMonth(filteredEnrollments.map((e) => e.enrolledAt)),
    [filteredEnrollments]
  );
  const courseBuckets = useMemo(
    () => bucketByMonth(filteredCourses.map((c) => c.createdAt)),
    [filteredCourses]
  );
  const assessmentBuckets = useMemo(
    () => bucketByMonth(assessmentDates),
    [assessmentDates]
  );

  const chartLabels = enrollmentBuckets.map((b) => b.label);
  const pendingProfiles = profiles.filter((p) => p.status === InstitutionStatus.Pending);
  const verifiedProfiles = profiles.filter((p) => p.status === InstitutionStatus.Verified);
  const reviewedProfiles = profiles
    .filter((p) => p.status !== InstitutionStatus.Pending && p.reviewedAt)
    .sort((a, b) => new Date(b.reviewedAt ?? 0).getTime() - new Date(a.reviewedAt ?? 0).getTime());

  const submissionCoverage = stats
    ? stats.totalSubmissions > 0
      ? Math.round((stats.gradedSubmissions / stats.totalSubmissions) * 100)
      : 100
    : 0;

  const topCourses = useMemo(
    () => [...courses].sort((a, b) => b.activeEnrollments - a.activeEnrollments).slice(0, 8),
    [courses]
  );

  const learnerGroups = useMemo(() => {
    const map = new Map<string, LearnerGroup>();
    enrollments.forEach((enrollment) => {
      // Strictly use the learner's real name. Avoid showing generated IDs.
      if (!enrollment.learnerName || enrollment.learnerName.trim() === "") return;

      const existing = map.get(enrollment.learnerId);
      if (!existing) {
        map.set(enrollment.learnerId, {
          learnerId: enrollment.learnerId,
          learnerName: enrollment.learnerName,
          courseCount: 1,
          latestEnrollmentAt: enrollment.enrolledAt ?? "",
          dominantStatus: enrollment.status,
        });
        return;
      }
      existing.courseCount += 1;
      if ((enrollment.enrolledAt ?? "") > existing.latestEnrollmentAt) {
        existing.latestEnrollmentAt = enrollment.enrolledAt ?? "";
        existing.dominantStatus = enrollment.status;
      }
      if (enrollment.learnerName) existing.learnerName = enrollment.learnerName;
    });
    return [...map.values()]
      .sort((a, b) => b.courseCount - a.courseCount || b.latestEnrollmentAt.localeCompare(a.latestEnrollmentAt))
      .slice(0, 9);
  }, [enrollments]);

  const handleReview = async (profileId: string, status: typeof InstitutionStatus.Verified | typeof InstitutionStatus.Rejected) => {
    try {
      await reviewInstitutionProfile(profileId, status);
      toast.success(status === InstitutionStatus.Verified ? "Institution verified" : "Institution rejected");
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Review failed");
    }
  };

  const handleExport = () => {
    if (!stats) return;
    downloadCsv("educonnect-platform-overview.csv", [
      ["Metric", "Value"],
      ["Total Users", String(stats.totalUsers)],
      ["Total Courses", String(stats.totalCourses)],
      ["Active Enrollments", String(stats.activeEnrollments)],
      ["Pending Institution Reviews", String(stats.pendingInstitutionVerifications)],
    ]);
  };

  return (
    <DashboardShell>
      <DashboardHero
        title="Platform Overview"
        subtitle="A concise operational summary of platform performance and educational impact across institutions, courses, and enrollments."
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
        onRefresh={load}
        onExport={handleExport}
        refreshing={refreshing}
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-7">
        <div className="rounded-[18px] border border-[#E2E8F0] bg-white p-5">
          <p className="text-sm font-medium text-[#64748B]">Institutions Pending</p>
          <p className="mt-2 text-2xl font-bold text-[#0F172A]">{loading ? "-" : stats?.pendingInstitutionVerifications ?? 0}</p>
          <p className="mt-1 text-xs text-[#94A3B8]">Awaiting admin verification</p>
        </div>
        <div className="rounded-[18px] border border-[#E2E8F0] bg-white p-5">
          <p className="text-sm font-medium text-[#64748B]">Verified Institutions</p>
          <p className="mt-2 text-2xl font-bold text-[#0F172A]">{loading ? "-" : verifiedProfiles.length}</p>
          <p className="mt-1 text-xs text-[#94A3B8]">{formatMetric(stats?.totalInstitutions ?? 0)} total institutions</p>
        </div>
        <div className="rounded-[18px] border border-[#E2E8F0] bg-white p-5">
          <p className="text-sm font-medium text-[#64748B]">Submission Coverage</p>
          <p className="mt-2 text-2xl font-bold text-[#0F172A]">{loading ? "-" : submissionCoverage}%</p>
          <p className="mt-1 text-xs text-[#94A3B8]">{formatMetric(stats?.gradedSubmissions ?? 0)} graded submissions</p>
        </div>
        <div className="rounded-[18px] border border-[#E2E8F0] bg-white p-5">
          <p className="text-sm font-medium text-[#64748B]">Total Users</p>
          <p className="mt-2 text-2xl font-bold text-[#0F172A]">{loading ? "-" : stats?.totalUsers ?? 0}</p>
          <p className="mt-1 text-xs text-[#94A3B8]">{formatMetric(stats?.totalInstructors ?? 0)} ins · {formatMetric(stats?.totalLearners ?? 0)} lrn</p>
        </div>
        <div className="rounded-[18px] border border-[#E2E8F0] bg-white p-5">
          <p className="text-sm font-medium text-[#64748B]">Courses</p>
          <p className="mt-2 text-2xl font-bold text-[#0F172A]">{loading ? "-" : stats?.totalCourses ?? 0}</p>
          <p className="mt-1 text-xs text-[#94A3B8]">{formatMetric(stats?.publishedCourses ?? 0)} published</p>
        </div>
        <div className="rounded-[18px] border border-[#E2E8F0] bg-white p-5">
          <p className="text-sm font-medium text-[#64748B]">Enrollments</p>
          <p className="mt-2 text-2xl font-bold text-[#0F172A]">{loading ? "-" : stats?.activeEnrollments ?? 0}</p>
          <p className="mt-1 text-xs text-[#94A3B8]">{formatMetric(stats?.totalEnrollments ?? 0)} total records</p>
        </div>
        <div className="rounded-[18px] border border-[#E2E8F0] bg-white p-5">
          <p className="text-sm font-medium text-[#64748B]">Assessments</p>
          <p className="mt-2 text-2xl font-bold text-[#0F172A]">{loading ? "-" : stats?.totalAssessments ?? 0}</p>
          <p className="mt-1 text-xs text-[#94A3B8]">{formatMetric(stats?.totalSubmissions ?? 0)} submissions</p>
        </div>
      </section>



      <section className="rounded-[18px] border border-[#E2E8F0] bg-white p-6">
        <div className="mb-6 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-[22px] font-semibold text-[#0F172A]">Top Performing Courses</h2>
            <p className="mt-1 text-sm text-[#64748B]">Ranked by active enrollments from the admin courses API.</p>
          </div>
          <Button variant="outline" className="rounded-xl" asChild>
            <Link href="/admin/courses">View all</Link>
          </Button>
        </div>
        <div className="space-y-2">
          {topCourses.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="No courses yet"
              description="Published and draft courses will appear here once institutions and instructors create content."
              action={
                <Button asChild className="rounded-xl bg-[#5798BF] hover:bg-[#4B89AF]">
                  <Link href="/admin/courses">Open course moderation</Link>
                </Button>
              }
            />
          ) : (
            topCourses.map((course, index) => (
              <Link
                key={course.courseId}
                href={`/admin/courses/${course.courseId}`}
                className="group flex items-center gap-4 rounded-2xl px-4 py-3 transition-all duration-200 hover:bg-[#F4F9FC]"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EAF4FA] text-sm font-bold text-[#5798BF]">
                  {index + 1}
                </span>
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-[#EAF4FA] to-[#F4F9FC] text-[#5798BF]">
                  <BookOpen className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-[#0F172A]">{course.title}</p>
                  <p className="text-xs text-[#64748B]">Created {formatDate(course.createdAt)}</p>
                </div>
                <Badge className="border-0 bg-[#F4F9FC] text-[#475569]">
                  {COURSE_STATUS_LABELS[course.courseStatus]}
                </Badge>
                <div className="hidden text-right sm:block">
                  <p className="text-sm font-semibold text-[#0F172A]">{formatMetric(course.activeEnrollments)}</p>
                  <p className="text-xs text-[#64748B]">enrollments</p>
                </div>
                <div className="hidden items-center gap-1 text-[#10B981] md:flex">
                  <TrendingUp className="h-4 w-4" />
                  <span className="text-xs font-medium">Active</span>
                </div>
              </Link>
            ))
          )}
        </div>
      </section>

      <section>
        <div className="mb-4">
          <h2 className="text-[22px] font-semibold text-[#0F172A]">Learner Progress Experience</h2>
          <p className="mt-1 text-sm text-[#64748B]">Enrollment intelligence aggregated from live enrollment records.</p>
        </div>
        {learnerGroups.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No learner enrollments yet"
            description="When learners enroll through the mobile app, their progress cards will appear here for operational monitoring."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {learnerGroups.map((learner) => {
              const progress =
                learner.dominantStatus === 3 ? 100 : learner.dominantStatus === 2 ? 72 : learner.dominantStatus === 1 ? 44 : 18;
              return (
                <article
                  key={learner.learnerId}
                  className="rounded-[18px] border border-[#E2E8F0] bg-white p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_30px_rgba(15,23,42,0.06)]"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#5798BF] text-sm font-bold text-white">
                      {learner.learnerName.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-[#0F172A]">{learner.learnerName}</p>
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                    <div className="rounded-xl bg-[#F8FAFC] p-3">
                      <p className="text-[#64748B]">Courses</p>
                      <p className="mt-1 text-lg font-bold text-[#0F172A]">{learner.courseCount}</p>
                    </div>
                    <div className="rounded-xl bg-[#F8FAFC] p-3">
                      <p className="text-[#64748B]">Latest enrollment</p>
                      <p className="mt-1 font-medium text-[#0F172A]">{formatDate(learner.latestEnrollmentAt)}</p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section>
        <div className="mb-4">
          <h2 className="text-[22px] font-semibold text-[#0F172A]">Institution Review Center</h2>
          <p className="mt-1 text-sm text-[#64748B]">Review queue and decision timeline from institution profiles API.</p>
        </div>
        <div className="grid gap-6 xl:grid-cols-2">
          <div className="rounded-[18px] border border-[#E2E8F0] bg-white p-6">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-[#64748B]">Pending Reviews</h3>
            <div className="mt-4 space-y-3">
              {pendingProfiles.length === 0 ? (
                <EmptyState
                  icon={ShieldCheck}
                  title="No institutions awaiting review"
                  description="All submitted accreditation documents have been processed. New submissions will appear here automatically."
                  action={
                    <Button variant="outline" className="rounded-xl" asChild>
                      <Link href="/admin/institutions">Open institutions</Link>
                    </Button>
                  }
                />
              ) : (
                pendingProfiles.map((profile) => (
                  <div key={profile.profileId} className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-[#0F172A]">{profile.organizationName}</p>
                        <p className="mt-1 text-xs text-[#64748B]">Submitted {formatDate(profile.submittedAt)}</p>
                      </div>
                      <Badge className="border-0 bg-amber-100 text-amber-800">Priority</Badge>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        className="rounded-xl bg-[#5798BF] hover:bg-[#4B89AF]"
                        onClick={() => handleReview(profile.profileId, InstitutionStatus.Verified)}
                      >
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-xl"
                        onClick={() => handleReview(profile.profileId, InstitutionStatus.Rejected)}
                      >
                        Reject
                      </Button>
                      <Button size="sm" variant="ghost" className="rounded-xl" asChild>
                        <Link href="/admin/institutions">Details</Link>
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-[18px] border border-[#E2E8F0] bg-white p-6">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-[#64748B]">Recently Reviewed</h3>
            <div className="mt-4 space-y-0">
              {reviewedProfiles.length === 0 ? (
                <EmptyState
                  icon={Building2}
                  title="No review history yet"
                  description="Approved and rejected institutions will appear on this executive timeline."
                />
              ) : (
                reviewedProfiles.slice(0, 8).map((profile, index) => (
                  <div key={profile.profileId} className="relative flex gap-4 pb-6 last:pb-0">
                    {index < reviewedProfiles.length - 1 ? (
                      <span className="absolute left-[11px] top-6 h-full w-px bg-[#E2E8F0]" />
                    ) : null}
                    <span
                      className={`relative z-10 mt-1 h-6 w-6 rounded-full border-2 border-white ${
                        profile.status === InstitutionStatus.Verified ? "bg-[#10B981]" : "bg-[#EF4444]"
                      }`}
                    />
                    <div>
                      <p className="font-medium text-[#0F172A]">{profile.organizationName}</p>
                      <p className="mt-1 text-xs text-[#64748B]">
                        {INSTITUTION_STATUS_LABELS[profile.status]} · {formatDate(profile.reviewedAt)}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </section>
    </DashboardShell>
  );
}
