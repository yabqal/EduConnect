"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Calendar,
  ClipboardList,
  GraduationCap,
  ShieldCheck,
  TrendingUp,
  CheckCircle,
  Clock3,
  XCircle,
  Loader2,
} from "lucide-react";

import AreaChart from "@/components/dashboard/AreaChart";
import DashboardHero, { type DateRange } from "@/components/dashboard/DashboardHero";
import DashboardShell from "@/components/dashboard/DashboardShell";
import EmptyState from "@/components/dashboard/EmptyState";
import IntelligenceWidget from "@/components/dashboard/IntelligenceWidget";
import KpiCard from "@/components/dashboard/KpiCard";
import RadialProgress from "@/components/dashboard/RadialProgress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { fetchAssessmentsByCourse } from "@/lib/api/assessment";
import { getCourseByInstructorId } from "@/lib/api/courses";
import { fetchSessionsByCourse } from "@/lib/api/coursesession";
import { ENROLLMENT_STATUS_LABELS, EnrollmentStatus, InstitutionStatus } from "@/lib/api/enums";
import { fetchCourseEnrollments, type EnrollmentRecord } from "@/lib/api/enrollment";
import { fetchSubmissionsByAssessment } from "@/lib/api/submission";
import { getCurrentUser } from "@/lib/api/users";
import { getUserIdFromToken } from "@/lib/auth/jwt";
import { getAuthToken } from "@/lib/auth/session";
import { downloadCsv } from "@/lib/dashboard/export";
import { formatDate, formatMetric } from "@/lib/dashboard/format";
import { computeInstructorHealth } from "@/lib/dashboard/health";
import {
  bucketByMonth,
  filterByDateRange,
  sparklineFromBuckets,
  trendPercent,
} from "@/lib/dashboard/time-series";
import type { CourseRecord } from "@/lib/api/types";

type CourseInsight = {
  course: CourseRecord;
  enrollmentCount: number;
  assessmentCount: number;
  enrollments: EnrollmentRecord[];
};

const progressFromStatus = (status: number) => {
  if (status === EnrollmentStatus.Completed) return 100;
  if (status === EnrollmentStatus.InProgress) return 72;
  if (status === EnrollmentStatus.Active) return 44;
  if (status === EnrollmentStatus.PendingPayment) return 18;
  return 0;
};

export default function EnterpriseInstructorDashboard() {
  const [dateRange, setDateRange] = useState<DateRange>("30d");
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [verified, setVerified] = useState<boolean | null>(null);
  const [courseCount, setCourseCount] = useState(0);
  const [studentCount, setStudentCount] = useState(0);
  const [assignmentCount, setAssignmentCount] = useState(0);
  const [ungradedCount, setUngradedCount] = useState(0);
  const [upcoming, setUpcoming] = useState<Array<{ sessionId?: string; title?: string; startTime?: string; course: CourseRecord }>>([]);
  const [courseInsights, setCourseInsights] = useState<CourseInsight[]>([]);
  const [enrollmentDates, setEnrollmentDates] = useState<string[]>([]);
  const [affiliationStatus, setAffiliationStatus] = useState(null);

  const load = useCallback(async () => {
    setRefreshing(true);
    const token = getAuthToken();
    const id = token ? getUserIdFromToken(token) : null;
    if (!id) {
      setLoading(false);
      setRefreshing(false);
      return;
    }

    try {
      const user = await getCurrentUser();
      setAffiliationStatus(user.verified);
      const isVerified = user.verified === InstitutionStatus.Verified && Boolean(user.institutionProfileId);
      setVerified(isVerified);
      if (!isVerified) {
        setCourseInsights([]);
        return;
      }

      const items = await getCourseByInstructorId(id);
      setCourseCount(items.length);
      const learners = new Set<string>();
      let assignments = 0;
      let ungraded = 0;
      const upcomingSessions: typeof upcoming = [];
      const dates: string[] = [];

      const insights = await Promise.all(
        items.map(async (course) => {
          const [assessments, sessions, enrollments] = await Promise.all([
            fetchAssessmentsByCourse(course.courseId).catch(() => []),
            fetchSessionsByCourse(course.courseId).catch(() => []),
            fetchCourseEnrollments(course.courseId).catch(() => []),
          ]);

          assignments += assessments.length;
          enrollments.forEach((enrollment) => {
            learners.add(enrollment.learnerId);
            if (enrollment.enrolledAt) dates.push(enrollment.enrolledAt);
          });

          await Promise.all(
            assessments.map(async (assessment) => {
              const subs = await fetchSubmissionsByAssessment(assessment.assessmentId).catch(() => []);
              ungraded += subs.filter((submission) => submission.status !== 2).length;
            })
          );

          sessions.forEach((session) => {
            if (session.startTime && new Date(session.startTime) > new Date()) {
              upcomingSessions.push({ ...session, course });
            }
          });

          return {
            course,
            enrollmentCount: enrollments.length,
            assessmentCount: assessments.length,
            enrollments,
          };
        })
      );

      setStudentCount(learners.size);
      setAssignmentCount(assignments);
      setUngradedCount(ungraded);
      setUpcoming(upcomingSessions.slice(0, 6));
      setEnrollmentDates(dates);
      setCourseInsights(
        insights.sort(
          (left, right) =>
            right.enrollmentCount - left.enrollmentCount || right.assessmentCount - left.assessmentCount
        )
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filteredEnrollmentDates = useMemo(
    () => filterByDateRange(enrollmentDates, (d) => d, dateRange),
    [enrollmentDates, dateRange]
  );
  const enrollmentBuckets = useMemo(
    () => bucketByMonth(filteredEnrollmentDates),
    [filteredEnrollmentDates]
  );
  const courseBuckets = useMemo(
    () => bucketByMonth(courseInsights.map((c) => c.course.createdAt)),
    [courseInsights]
  );

  const health = computeInstructorHealth({
    verified: Boolean(verified),
    courseCount,
    studentCount,
    ungradedCount,
    assignmentCount,
  });

  const learnerCards = useMemo(() => {
    const map = new Map<string, { name: string; courses: number; latest: string; status: number }>();
    courseInsights.forEach((row) => {
      row.enrollments.forEach((enrollment) => {
        const existing = map.get(enrollment.learnerId);
        if (!existing) {
          map.set(enrollment.learnerId, {
            name: enrollment.learnerName || "Learner",
            courses: 1,
            latest: enrollment.enrolledAt ?? "",
            status: enrollment.status,
          });
        } else {
          existing.courses += 1;
          if ((enrollment.enrolledAt ?? "") > existing.latest) {
            existing.latest = enrollment.enrolledAt ?? "";
            existing.status = enrollment.status;
          }
        }
      });
    });
    return [...map.values()].slice(0, 9);
  }, [courseInsights]);

  if (verified === false) {
    return (
      <DashboardShell>
        <EmptyState
          icon={ShieldCheck}
          title="Affiliation required"
          description="Request affiliation with a verified institution and wait for approval before teaching."
          action={
            <Button asChild className="rounded-xl bg-[#5798BF] hover:bg-[#4B89AF]">
              <Link href="/instructor/affiliation">Request affiliation</Link>
            </Button>
          }
        />
      </DashboardShell>
    );
  }

  if (affiliationStatus === InstitutionStatus.Rejected) {
    return (
      <DashboardShell>
        <EmptyState
          icon={ShieldCheck}
          title="Affiliation rejected"
          description="Your affiliation request was rejected. Please submit a new request."
          action={
            <Button asChild>
              <Link href="/instructor/affiliation">
                Request affiliation
              </Link>
            </Button>
          }
        />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <DashboardHero
        title="Teaching Command Center"
        subtitle="Courses, enrollments, assessments, and live sessions from your instructor APIs."
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
        onRefresh={load}
        refreshing={refreshing}
        onExport={() =>
          downloadCsv("educonnect-instructor-overview.csv", [
            ["Metric", "Value"],
            ["Courses", String(courseCount)],
            ["Students", String(studentCount)],
            ["Assessments", String(assignmentCount)],
            ["Ungraded", String(ungradedCount)],
            ["Health", String(health)],
          ])
        }
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <KpiCard icon={BookOpen} label="Courses" value={courseCount} context="Owned or managed" trend={trendPercent(courseBuckets)} sparkline={sparklineFromBuckets(courseBuckets)} loading={loading} />
        <KpiCard icon={GraduationCap} label="Students" value={studentCount} context="Unique learners" trend={trendPercent(enrollmentBuckets)} sparkline={sparklineFromBuckets(enrollmentBuckets)} loading={loading} />
        <KpiCard icon={ClipboardList} label="Assessments" value={assignmentCount} context="Across all courses" trend={0} loading={loading} />
        <KpiCard icon={ClipboardList} label="Needs Grading" value={ungradedCount} context="Ungraded submissions" trend={0} loading={loading} />
        <KpiCard icon={Calendar} label="Upcoming Sessions" value={upcoming.length} context="Scheduled live classes" trend={0} loading={loading} />
        <article className="flex min-h-[140px] flex-col justify-between rounded-[18px] border border-[#E2E8F0] bg-white p-6">
            <div className="mb-2">
              {affiliationStatus === InstitutionStatus.Verified && (
                <CheckCircle className="h-10 w-10 text-green-600" />
              )}

              {affiliationStatus === InstitutionStatus.Pending && (
                <Loader2 className="h-10 w-10 animate-spin text-amber-500" />
              )}

              {affiliationStatus === InstitutionStatus.Rejected && (
                <XCircle className="h-10 w-10 text-red-600" />
              )}
            </div>

            <div>
              <p className="text-sm font-medium text-[#475569]">
                Affiliation
              </p>

              <p className="mt-2 text-sm text-[#64748B]">
                {affiliationStatus === InstitutionStatus.Verified &&
                  "Verified"}
                {affiliationStatus === InstitutionStatus.Pending &&
                  "Pending"}
                {affiliationStatus === InstitutionStatus.Rejected &&
                  "Rejected"}
              </p>
            </div>
        </article>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="rounded-[18px] border border-[#E2E8F0] bg-white p-6">
          <h2 className="text-[22px] font-semibold text-[#0F172A]">Teaching Analytics</h2>
          <div className="mt-6">
            <AreaChart
              labels={enrollmentBuckets.map((b) => b.label)}
              series={[
                {
                  id: "enrollments",
                  label: "Enrollments",
                  color: "#5798BF",
                  values: enrollmentBuckets.map((b) => b.value),
                },
                {
                  id: "courses",
                  label: "Course Launches",
                  color: "#10B981",
                  values: courseBuckets.map((b) => b.value),
                },
              ]}
            />
          </div>
        </div>
        <div className="space-y-4">
          <IntelligenceWidget icon={ClipboardList} title="Grading Queue" value={formatMetric(ungradedCount)} hint="Submissions awaiting review" tone={ungradedCount > 0 ? "warning" : "success"} />
          <IntelligenceWidget icon={Calendar} title="Live Schedule" value={formatMetric(upcoming.length)} hint="Upcoming sessions across courses" />
          <div className="rounded-[18px] border border-[#E2E8F0] bg-white p-4">
            <p className="text-[13px] font-medium text-[#475569]">Teaching Health</p>
            <div className="mt-4 flex items-center gap-4">
              <RadialProgress value={health} size={88} />
              <p className="text-2xl font-bold text-[#0F172A]">{health}/100</p>
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-[18px] border border-[#E2E8F0] bg-white p-6">
        <h2 className="text-[22px] font-semibold text-[#0F172A]">Top Performing Courses</h2>
        <div className="mt-4 space-y-2">
          {courseInsights.length === 0 ? (
            <EmptyState icon={BookOpen} title="No courses yet" description="Create a course to see performance analytics." action={<Button asChild className="rounded-xl bg-[#5798BF]"><Link href="/instructor/courses">Create course</Link></Button>} />
          ) : (
            courseInsights.slice(0, 6).map((row, index) => (
              <Link key={row.course.courseId} href={`/instructor/courses/${row.course.courseId}`} className="flex items-center gap-4 rounded-2xl px-4 py-3 hover:bg-[#F4F9FC]">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EAF4FA] font-bold text-[#5798BF]">{index + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-[#0F172A]">{row.course.title}</p>
                  <p className="text-xs text-[#64748B]">{formatMetric(row.enrollmentCount)} enrollments · {formatMetric(row.assessmentCount)} assessments</p>
                </div>
                <TrendingUp className="h-4 w-4 text-[#10B981]" />
              </Link>
            ))
          )}
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-[22px] font-semibold text-[#0F172A]">Learner Progress</h2>
        {learnerCards.length === 0 ? (
          <EmptyState icon={GraduationCap} title="No enrollments yet" description="Learner progress cards appear when students enroll in your courses via the mobile app." />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {learnerCards.map((learner, index) => (
              <article key={`${learner.name}-${index}`} className="rounded-[18px] border border-[#E2E8F0] bg-white p-5">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#5798BF] text-sm font-bold text-white">
                    {learner.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-[#0F172A]">{learner.name}</p>
                    <p className="text-xs text-[#64748B]">{learner.courses} courses</p>
                  </div>
                  <RadialProgress value={progressFromStatus(learner.status)} size={64} />
                </div>
                <p className="mt-3 text-xs text-[#64748B]">
                  {ENROLLMENT_STATUS_LABELS[learner.status]} · {formatDate(learner.latest)}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-[18px] border border-[#E2E8F0] bg-white p-6">
        <h2 className="text-[22px] font-semibold text-[#0F172A]">Upcoming Live Sessions</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {upcoming.length === 0 ? (
            <EmptyState icon={Calendar} title="No upcoming sessions" description="Schedule live sessions from the sessions manager." action={<Button variant="outline" className="rounded-xl" asChild><Link href="/instructor/sessions">Open sessions</Link></Button>} />
          ) : (
            upcoming.map((session) => (
              <div key={session.sessionId ?? session.title} className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <p className="font-semibold text-[#0F172A]">{session.title ?? session.course.title}</p>
                <p className="mt-1 text-xs text-[#64748B]">{session.course.title}</p>
                <Badge className="mt-3 border-0 bg-[#EAF4FA] text-[#5798BF]">{formatDate(session.startTime)}</Badge>
              </div>
            ))
          )}
        </div>
      </section>
    </DashboardShell>
  );
}
