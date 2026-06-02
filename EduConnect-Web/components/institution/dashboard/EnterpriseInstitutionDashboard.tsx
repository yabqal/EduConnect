"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  FileCheck2,
  FileUp,
  Lock,
  ShieldCheck,
  TrendingUp,
  Users,
  Wallet,
  Clock,
  ArrowRight,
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
import { Input } from "@/components/ui/input";
import { registerInstructor } from "@/lib/api/auth";
import { searchCourses } from "@/lib/api/courses";
import { fetchCourseEnrollments } from "@/lib/api/enrollment";
import { CourseStatus, INSTITUTION_STATUS_LABELS, InstitutionStatus } from "@/lib/api/enums";
import {
  fetchInstitutionInstructors,
  type InstitutionStats,
} from "@/lib/api/institution";
import { downloadCsv } from "@/lib/dashboard/export";
import { formatDate, formatMetric } from "@/lib/dashboard/format";
import { computeInstitutionHealth } from "@/lib/dashboard/health";
import { loadInstitutionStats } from "@/lib/institution-context";
import {
  bucketByMonth,
  filterByDateRange,
  sparklineFromBuckets,
  trendPercent,
} from "@/lib/dashboard/time-series";
import type { CourseRecord } from "@/lib/api/types";
import type { UserRecord } from "@/lib/api/users";

const toInstitutionCode = (name: string) =>
  name
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 24) || "INSTITUTION";

export default function EnterpriseInstitutionDashboard() {
  const [dateRange, setDateRange] = useState<DateRange>("30d");
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<InstitutionStats | null>(null);
  const [courses, setCourses] = useState<CourseRecord[]>([]);
  const [instructors, setInstructors] = useState<UserRecord[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [newInstructor, setNewInstructor] = useState({ fullName: "", email: "", password: "" });
  const [enrollmentDates, setEnrollmentDates] = useState<string[]>([]);

  const load = useCallback(async () => {
    setRefreshing(true);
    setLoadError(null);
    try {
      const institutionStats = await loadInstitutionStats();
      setStats(institutionStats);

      if (institutionStats.status !== InstitutionStatus.Verified) {
        setCourses([]);
        setInstructors([]);
        return;
      }

      const [instructorRows, courseResponse] = await Promise.all([
        fetchInstitutionInstructors(),
        institutionStats.courseCount > 0
          ? searchCourses({ pageSize: Math.min(institutionStats.courseCount + 10, 50) })
          : Promise.resolve({ items: [], totalCount: 0, page: 1, pageSize: 0 }),
      ]);

      const institutionCourses = courseResponse.items.filter(
        (course) => course.institutionId === institutionStats.institutionProfileId
      );
      setCourses(institutionCourses);
      setInstructors(instructorRows);

      const enrollmentLists = await Promise.all(
        institutionCourses.slice(0, 12).map((course) =>
          fetchCourseEnrollments(course.courseId).catch(() => [])
        )
      );
      setEnrollmentDates(
        enrollmentLists.flatMap((list) => list.map((e) => e.enrolledAt).filter((d): d is string => Boolean(d)))
      );
    } catch (error) {
      setStats(null);
      setLoadError(error instanceof Error ? error.message : "Unable to load institution dashboard.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filteredCourses = useMemo(
    () => filterByDateRange(courses, (c) => c.createdAt, dateRange),
    [courses, dateRange]
  );

  const filteredEnrollmentDates = useMemo(
    () => filterByDateRange(enrollmentDates, (d) => d, dateRange),
    [enrollmentDates, dateRange]
  );

  const enrollmentBuckets = useMemo(
    () => bucketByMonth(filteredEnrollmentDates),
    [filteredEnrollmentDates]
  );
  const courseBuckets = useMemo(
    () => bucketByMonth(filteredCourses.map((c) => c.createdAt)),
    [filteredCourses]
  );

  const publishedCount = courses.filter((c) => c.courseStatus === CourseStatus.Published).length;
  const draftCount = courses.filter((c) => c.courseStatus === CourseStatus.Draft).length;
  const health = computeInstitutionHealth({
    verified: stats?.status === InstitutionStatus.Verified,
    courseCount: stats?.courseCount ?? 0,
    publishedCount,
    activeEnrollments: stats?.activeEnrollments ?? 0,
    pendingInstructorReviews: stats?.pendingInstructorReviews ?? 0,
    instructorCount: stats?.instructorCount ?? 0,
  });

  const topCourses = useMemo(
    () =>
      [...courses]
        .sort((a, b) => (b.enrollmentCount ?? 0) - (a.enrollmentCount ?? 0))
        .slice(0, 8),
    [courses]
  );

  const pendingInstructors = instructors.filter((i) => i.verified === InstitutionStatus.Pending);

  if (loading) {
    return (
      <DashboardShell>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-[140px] animate-pulse rounded-[18px] border border-[#E2E8F0] bg-white" />
          ))}
        </div>
      </DashboardShell>
    );
  }

  if (!stats) {
    return (
      <DashboardShell>
        <EmptyState
          icon={AlertCircle}
          title="Institution profile missing"
          description={loadError ?? "Create your institution profile and submit verification to unlock the portal."}
          action={
            <Button asChild className="rounded-xl bg-[#5798BF] hover:bg-[#4B89AF]">
              <Link href="/institution/verify">Submit verification</Link>
            </Button>
          }
        />
      </DashboardShell>
    );
  }

  if (stats.status !== InstitutionStatus.Verified) {
    const isPending = stats.status === InstitutionStatus.Pending;
    const isRejected = stats.status === InstitutionStatus.Rejected;

    const roadmapSteps = [
      {
        num: 1,
        title: "Account created",
        desc: "Institution account registered on EduConnect.",
        done: true,
        active: false,
      },
      {
        num: 2,
        title: isPending || isRejected ? "Documents submitted" : "Submit accreditation documents",
        desc: isPending
          ? "Your accreditation documents are uploaded and waiting for admin review."
          : isRejected
          ? "Previous submission was rejected. Upload updated documents to try again."
          : "Upload your institution's accreditation certificate or official document (PDF, JPEG, PNG).",
        done: isPending || isRejected,
        active: !isPending && !isRejected,
      },
      {
        num: 3,
        title: "Admin review",
        desc: isPending
          ? "An admin is currently reviewing your submission. This typically takes 1–2 business days."
          : "An admin will review your documents and approve or reject the application.",
        done: false,
        active: isPending,
      },
      {
        num: 4,
        title: "Fully verified",
        desc: "Unlock courses, instructors, publishing, and revenue tracking.",
        done: false,
        active: false,
      },
    ];

    const lockedFeatures = [
      { icon: BookOpen, label: "Course creation", desc: "Create and publish courses" },
      { icon: Users, label: "Instructor management", desc: "Hire and manage instructors" },
      { icon: TrendingUp, label: "Analytics & publishing", desc: "Track enrollments and performance" },
      { icon: Wallet, label: "Revenue tracking", desc: "Monitor payments and earnings" },
    ];

    return (
      <DashboardShell>
        <DashboardHero
          title={stats.organizationName}
          subtitle={
            isPending
              ? "Your documents are under admin review. You will be notified once a decision is made."
              : isRejected
              ? "Your previous submission was rejected. Please upload updated documents."
              : "Complete verification to unlock all institution features."
          }
          dateRange={dateRange}
          onDateRangeChange={setDateRange}
          onRefresh={load}
          refreshing={refreshing}
        />

        {/* Status banner */}
        <div
          className={`flex flex-wrap items-start gap-4 rounded-[18px] border p-5 ${
            isPending
              ? "border-amber-200 bg-amber-50/70"
              : isRejected
              ? "border-red-200 bg-red-50/60"
              : "border-blue-200 bg-blue-50/60"
          }`}
        >
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
              isPending ? "bg-amber-100" : isRejected ? "bg-red-100" : "bg-blue-100"
            }`}
          >
            {isPending ? (
              <Clock className="h-5 w-5 text-amber-600" />
            ) : isRejected ? (
              <AlertCircle className="h-5 w-5 text-red-600" />
            ) : (
              <FileUp className="h-5 w-5 text-blue-600" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-[#0F172A]">
              {isPending
                ? "Pending admin review"
                : isRejected
                ? "Submission rejected — please resubmit"
                : "Action required: Submit your documents"}
            </p>
            <p className="mt-0.5 text-sm text-[#475569]">
              {isPending
                ? "Your documents have been received. An admin will approve or reject them within 1–2 business days."
                : isRejected
                ? "The admin declined your previous submission. Upload a clearer accreditation document and try again."
                : "Upload your institution's accreditation certificate to begin the review process."}
            </p>
          </div>
          <Button asChild className="shrink-0 rounded-xl bg-[#5798BF] hover:bg-[#4B89AF]">
            <Link href="/institution/verify">
              <FileUp className="mr-2 h-4 w-4" />
              {isPending ? "View submission" : isRejected ? "Resubmit" : "Upload now"}
            </Link>
          </Button>
        </div>

        {/* Roadmap timeline */}
        <div className="rounded-[18px] border border-[#E2E8F0] bg-white p-6">
          <h2 className="text-[20px] font-semibold text-[#0F172A]">Verification roadmap</h2>
          <p className="mt-1 text-sm text-[#64748B]">
            Follow these steps to unlock the full institution portal.
          </p>
          <ol className="mt-6 space-y-0">
            {roadmapSteps.map((step, idx) => (
              <li key={step.num} className="flex gap-4">
                <div className="flex flex-col items-center">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 font-bold text-sm transition-colors ${
                      step.done
                        ? "border-emerald-500 bg-emerald-500 text-white"
                        : step.active
                        ? "border-[#5798BF] bg-[#5798BF] text-white"
                        : "border-[#CBD5E1] bg-white text-[#94A3B8]"
                    }`}
                  >
                    {step.done ? <CheckCircle2 className="h-4 w-4" /> : step.num}
                  </div>
                  {idx < roadmapSteps.length - 1 && (
                    <div
                      className={`mt-1 w-0.5 min-h-[32px] flex-1 rounded-full ${
                        step.done ? "bg-emerald-400" : "bg-[#E2E8F0]"
                      }`}
                    />
                  )}
                </div>
                <div className={`min-w-0 flex-1 pt-1 ${idx < roadmapSteps.length - 1 ? "pb-6" : "pb-0"}`}>
                  <p
                    className={`font-semibold leading-tight ${
                      step.done
                        ? "text-emerald-700"
                        : step.active
                        ? "text-[#0F172A]"
                        : "text-[#94A3B8]"
                    }`}
                  >
                    {step.title}
                    {step.active && !isPending && (
                      <span className="ml-2 inline-flex items-center rounded-full bg-[#EAF4FA] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#5798BF]">
                        Current
                      </span>
                    )}
                    {isPending && step.num === 3 && (
                      <span className="ml-2 inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-amber-700">
                        In progress
                      </span>
                    )}
                  </p>
                  <p className="mt-1 text-sm text-[#64748B]">{step.desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        {/* Locked features preview */}
        <div className="rounded-[18px] border border-[#E2E8F0] bg-white p-6">
          <div className="mb-4 flex items-center gap-2">
            <Lock className="h-4 w-4 text-[#94A3B8]" />
            <h2 className="text-[18px] font-semibold text-[#0F172A]">Features unlocked after verification</h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {lockedFeatures.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.label}
                  className="flex items-start gap-3 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 opacity-60"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E2E8F0]">
                    <Icon className="h-4 w-4 text-[#94A3B8]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#475569]">{f.label}</p>
                    <p className="mt-0.5 text-xs text-[#94A3B8]">{f.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-[#E2E8F0] pt-5">
            <Button asChild className="rounded-xl bg-[#5798BF] hover:bg-[#4B89AF]">
              <Link href="/institution/verify">
                <FileCheck2 className="mr-2 h-4 w-4" />
                {isPending ? "Track submission status" : "Start verification"}
              </Link>
            </Button>
            <Button variant="outline" className="rounded-xl" asChild>
              <Link href="/institution/instructors">
                <ArrowRight className="mr-2 h-4 w-4" />
                Pre-register instructors
              </Link>
            </Button>
          </div>
        </div>
      </DashboardShell>
    );
  }

  const institutionCode = toInstitutionCode(stats.organizationName);

  return (
    <DashboardShell>
      <DashboardHero
        title={stats.organizationName}
        subtitle="Operational summary of your institution's instructors, courses, enrollments, and accreditation health."
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
        onRefresh={load}
        refreshing={refreshing}
        onExport={() =>
          downloadCsv("educonnect-institution-overview.csv", [
            ["Metric", "Value"],
            ["Organization", stats.organizationName],
            ["Courses", String(stats.courseCount)],
            ["Instructors", String(stats.instructorCount)],
            ["Active Enrollments", String(stats.activeEnrollments)],
            ["Health Score", String(health)],
          ])
        }
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-6">
        <KpiCard
          icon={Users}
          label="Instructors"
          value={stats.instructorCount}
          context={`${formatMetric(pendingInstructors.length)} pending approval`}
          trend={trendPercent(bucketByMonth(instructors.map((i) => i.createdAt)))}
          sparkline={sparklineFromBuckets(bucketByMonth(instructors.map((i) => i.createdAt)))}
        />
        <KpiCard
          icon={BookOpen}
          label="Courses"
          value={stats.courseCount}
          context={`${formatMetric(publishedCount)} published`}
          trend={trendPercent(courseBuckets)}
          sparkline={sparklineFromBuckets(courseBuckets)}
        />
        <KpiCard
          icon={ShieldCheck}
          label="Active Enrollments"
          value={stats.activeEnrollments}
          context="Across institution catalog"
          trend={trendPercent(enrollmentBuckets)}
          sparkline={sparklineFromBuckets(enrollmentBuckets)}
        />
        <KpiCard
          icon={CheckCircle2}
          label="Draft Courses"
          value={draftCount}
          context="Needs publishing"
          trend={trendPercent(courseBuckets)}
          sparkline={sparklineFromBuckets(courseBuckets)}
        />
        <KpiCard
          icon={Wallet}
          label="Revenue"
          value={Math.round(stats.totalRevenue)}
          context="Successful payments (ETB)"
          trend={0}
          sparkline={sparklineFromBuckets(enrollmentBuckets)}
        />
        <KpiCard
          icon={ShieldCheck}
          label="Verification"
          value={100}
          format="percent"
          context={INSTITUTION_STATUS_LABELS[stats.status]}
          trend={0}
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="rounded-[18px] border border-[#E2E8F0] bg-white p-6">
          <h2 className="text-[22px] font-semibold text-[#0F172A]">Institution Analytics</h2>
          <p className="mt-1 text-sm text-[#64748B]">Course creation and enrollment momentum.</p>
          <div className="mt-6">
            <AreaChart
              labels={courseBuckets.map((b) => b.label)}
              series={[
                {
                  id: "courses",
                  label: "New Courses",
                  color: "#5798BF",
                  values: courseBuckets.map((b) => b.value),
                },
                {
                  id: "enrollments",
                  label: "Enrollment Signal",
                  color: "#10B981",
                  values: enrollmentBuckets.map((b) => b.value),
                },
              ]}
            />
          </div>
        </div>
        <div className="space-y-4">
          <IntelligenceWidget
            icon={Users}
            title="Instructor Queue"
            value={formatMetric(stats.pendingInstructorReviews)}
            hint="Affiliation requests awaiting review"
            tone={stats.pendingInstructorReviews > 0 ? "warning" : "success"}
          />
          <IntelligenceWidget icon={BookOpen} title="Published Catalog" value={formatMetric(publishedCount)} hint={`Code: ${institutionCode}`} />
          <div className="rounded-[18px] border border-[#E2E8F0] bg-white p-4">
            <p className="text-[13px] font-medium text-[#475569]">Institution Health</p>
            <div className="mt-4 flex items-center gap-4">
              <RadialProgress value={health} size={88} />
              <p className="text-2xl font-bold text-[#0F172A]">{health}/100</p>
            </div>
          </div>
          <IntelligenceWidget
            icon={ShieldCheck}
            title="Profile ID"
            value={stats.institutionProfileId.slice(0, 8) + "…"}
            hint="Share with instructors for affiliation"
          />
        </div>
      </section>

      <section className="rounded-[18px] border border-[#E2E8F0] bg-white p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-[22px] font-semibold text-[#0F172A]">Top Courses</h2>
          <Button variant="outline" className="rounded-xl" asChild>
            <Link href="/institution/courses">Manage courses</Link>
          </Button>
        </div>
        <div className="space-y-2">
          {topCourses.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="No courses yet"
              description="Create your first course to populate performance analytics."
              action={
                <Button asChild className="rounded-xl bg-[#5798BF] hover:bg-[#4B89AF]">
                  <Link href="/institution/courses">Create course</Link>
                </Button>
              }
            />
          ) : (
            topCourses.map((course, index) => (
              <Link
                key={course.courseId}
                href={`/institution/courses/${course.courseId}`}
                className="flex items-center gap-4 rounded-2xl px-4 py-3 hover:bg-[#F4F9FC]"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EAF4FA] font-bold text-[#5798BF]">
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-[#0F172A]">{course.title}</p>
                  <p className="text-xs text-[#64748B]">{formatMetric(course.enrollmentCount ?? 0)} enrollments</p>
                </div>
                <TrendingUp className="h-4 w-4 text-[#10B981]" />
              </Link>
            ))
          )}
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <div id="add-instructor" className="rounded-[18px] border border-[#E2E8F0] bg-white p-6">
          <h2 className="text-[22px] font-semibold text-[#0F172A]">Add Instructor</h2>
          <p className="mt-1 text-sm text-[#64748B]">Creates an instructor linked to this institution via the API.</p>
          <div className="mt-4 grid gap-2">
            <Input
              placeholder="Full name"
              value={newInstructor.fullName}
              onChange={(e) => setNewInstructor({ ...newInstructor, fullName: e.target.value })}
              className="rounded-xl"
            />
            <Input
              placeholder="Email"
              value={newInstructor.email}
              onChange={(e) => setNewInstructor({ ...newInstructor, email: e.target.value })}
              className="rounded-xl"
            />
            <Input
              placeholder="Password"
              type="password"
              value={newInstructor.password}
              onChange={(e) => setNewInstructor({ ...newInstructor, password: e.target.value })}
              className="rounded-xl"
            />
            <Button
              disabled={adding}
              className="rounded-xl bg-[#5798BF] hover:bg-[#4B89AF]"
              onClick={async () => {
                if (!newInstructor.fullName || !newInstructor.email || !newInstructor.password) {
                  toast.error("Please fill all fields");
                  return;
                }
                try {
                  setAdding(true);
                  await registerInstructor({
                    fullName: newInstructor.fullName,
                    email: newInstructor.email,
                    password: newInstructor.password,
                    institutionProfileId: stats.institutionProfileId,
                  });
                  toast.success("Instructor added");
                  setNewInstructor({ fullName: "", email: "", password: "" });
                  load();
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : "Could not add instructor");
                } finally {
                  setAdding(false);
                }
              }}
            >
              Add instructor
            </Button>
          </div>
        </div>

        <div className="rounded-[18px] border border-[#E2E8F0] bg-white p-6">
          <h2 className="text-[22px] font-semibold text-[#0F172A]">Instructor Affiliations</h2>
          <div className="mt-4 space-y-3">
            {instructors.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No instructors yet"
                description="Approved instructors will appear here once they join your institution."
              />
            ) : (
              instructors.slice(0, 6).map((instructor) => (
                <div
                  key={instructor.id}
                  className="flex items-center justify-between rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3"
                >
                  <div>
                    <p className="font-medium text-[#0F172A]">{instructor.fullName}</p>
                    <p className="text-xs text-[#64748B]">{instructor.email}</p>
                  </div>
                  <Badge className="border-0 bg-[#EAF4FA] text-[#5798BF]">
                    {INSTITUTION_STATUS_LABELS[instructor.verified]}
                  </Badge>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </DashboardShell>
  );
}
