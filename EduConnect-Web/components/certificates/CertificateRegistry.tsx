"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getCourseById } from "@/lib/api/courses";
import { MODE_LABELS, Mode, type ModeValue } from "@/lib/api/enums";
import {
  generateCertificate,
  type CertificateRecord,
} from "@/lib/api/certificate";

type CertificateRegistryItem = CertificateRecord & {
  courseTitle?: string;
  courseMode?: ModeValue | null;
  courseCategory?: string;
  learnerName?: string;
  loadedAt: string;
};

type CertificateRegistryProps = {
  title: string;
  description: string;
};

const STORAGE_KEY = "educonnect-certificate-registry-v1";

const modeValueToLabel = (mode?: ModeValue | null) => {
  if (mode === Mode.SelfPaced) return "Self-paced";
  if (mode === Mode.InstructorLed) return "Instructor-led";
  return "Unknown";
};

const normalizeLoaded = (raw: unknown): CertificateRegistryItem[] => {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item): CertificateRegistryItem | null => {
      if (!item || typeof item !== "object") return null;
      const record = item as Record<string, unknown>;
      return {
        certificateId: String(record.certificateId ?? record.CertificateId ?? ""),
        learnerId: String(record.learnerId ?? record.LearnerId ?? ""),
        courseId: String(record.courseId ?? record.CourseId ?? ""),
        issueDate: String(record.issueDate ?? record.IssueDate ?? ""),
        certificateUrl: String(record.certificateUrl ?? record.CertificateUrl ?? ""),
        verificationCode: String(record.verificationCode ?? record.VerificationCode ?? ""),
        courseTitle: String(record.courseTitle ?? record.CourseTitle ?? ""),
        courseMode: Number(record.courseMode ?? record.CourseMode ?? 0) as ModeValue | null,
        courseCategory: String(record.courseCategory ?? record.CourseCategory ?? ""),
        learnerName: String(record.learnerName ?? record.LearnerName ?? ""),
        loadedAt: String(record.loadedAt ?? record.LoadedAt ?? new Date().toISOString()),
      } as CertificateRegistryItem;
    })
    .filter((item): item is CertificateRegistryItem => item !== null && item.certificateId.length > 0);
};

const getStoredRegistry = () => {
  if (typeof window === "undefined") return [] as CertificateRegistryItem[];
  try {
    return normalizeLoaded(JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]"));
  } catch {
    return [] as CertificateRegistryItem[];
  }
};

const persistRegistry = (records: CertificateRegistryItem[]) => {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
};

const uniqueByCertificateId = (records: CertificateRegistryItem[]) => {
  const map = new Map<string, CertificateRegistryItem>();
  for (const record of records) {
    map.set(record.certificateId, record);
  }
  return Array.from(map.values()).sort((left, right) => {
    const leftTime = new Date(left.issueDate || left.loadedAt).getTime();
    const rightTime = new Date(right.issueDate || right.loadedAt).getTime();
    return rightTime - leftTime;
  });
};

const withCourseDetails = async (record: CertificateRecord): Promise<CertificateRegistryItem> => {
  let courseTitle = "";
  let courseMode: ModeValue | null = null;
  let courseCategory = "";

  try {
    const course = await getCourseById(record.courseId);
    courseTitle = course.title;
    courseMode = course.mode;
    courseCategory = course.category;
  } catch {
    courseTitle = "";
  }

  return {
    ...record,
    courseTitle,
    courseMode,
    courseCategory,
    loadedAt: new Date().toISOString(),
  };
};

export default function CertificateRegistry({ title, description }: CertificateRegistryProps) {
  const [registry, setRegistry] = useState<CertificateRegistryItem[]>([]);
  const [loadingId, setLoadingId] = useState(false);
  const [generateForm, setGenerateForm] = useState({ courseId: "", learnerId: "", courseTitle: "" });
  const [filters, setFilters] = useState({
    query: "",
    courseName: "",
    learnerName: "",
    mode: "all" as "all" | "0" | "1",
    dateFrom: "",
    dateTo: "",
  });

  useEffect(() => {
    const stored = getStoredRegistry();
    setRegistry(stored);
  }, []);

  useEffect(() => {
    persistRegistry(registry);
  }, [registry]);

  const upsertRecord = (record: CertificateRegistryItem) => {
    setRegistry((current) => uniqueByCertificateId([record, ...current]));
  };

  const addGeneratedCertificate = async (record: CertificateRecord) => {
    const enriched = await withCourseDetails(record);
    upsertRecord(enriched);
    return enriched;
  };

  const handleGenerate = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoadingId(true);
    try {
      const generated = await generateCertificate(
        generateForm.courseId,
        generateForm.learnerId,
        generateForm.courseTitle || undefined
      );
      await addGeneratedCertificate(generated);
      toast.success("Certificate added to registry");
      setGenerateForm({ courseId: "", learnerId: "", courseTitle: "" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to generate certificate");
    } finally {
      setLoadingId(false);
    }
  };

  const filteredRegistry = useMemo(() => {
    const query = filters.query.trim().toLowerCase();
    const courseName = filters.courseName.trim().toLowerCase();
    const learnerName = filters.learnerName.trim().toLowerCase();
    const from = filters.dateFrom ? new Date(filters.dateFrom).getTime() : null;
    const to = filters.dateTo ? new Date(filters.dateTo).getTime() : null;

    return registry.filter((item) => {
      const issueTime = item.issueDate ? new Date(item.issueDate).getTime() : null;
      const textMatch =
        !query ||
        [
          item.courseTitle,
          item.learnerName,
          item.courseCategory,
        ]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(query));

      const courseMatch = !courseName || (item.courseTitle ?? "").toLowerCase().includes(courseName);
      const learnerMatch = !learnerName || (item.learnerName ?? "").toLowerCase().includes(learnerName);
      const modeMatch =
        filters.mode === "all" || String(item.courseMode ?? "") === filters.mode;
      const fromMatch = from == null || (issueTime != null && issueTime >= from);
      const toMatch = to == null || (issueTime != null && issueTime <= to);

      return textMatch && courseMatch && learnerMatch && modeMatch && fromMatch && toMatch;
    });
  }, [filters, registry]);

  return (
    <div className="space-y-6">
      <div className="soft-panel p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold">{title}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{description}</p>
          </div>
          <div className="rounded-lg border border-border bg-muted/30 px-4 py-3 text-sm">
            <p className="font-medium">Registry count</p>
            <p className="text-muted-foreground">{registry.length} loaded certificates</p>
          </div>
        </div>
        <div className="mt-4 rounded-2xl border border-amber-500/20 bg-amber-500/5 px-4 py-3 text-sm text-muted-foreground">
          Automatic certificate issuance is handled by learner completion and eligibility flows. This panel is for manual issuance, backfill,
          and registry lookup when you need to create or import a certificate record explicitly.
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr,0.8fr]">
        <div className="space-y-6">
          <div className="soft-panel p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">Filter registry</h2>
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  setFilters({ query: "", courseName: "", learnerName: "", mode: "all", dateFrom: "", dateTo: "" })
                }
              >
                Reset filters
              </Button>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              <div className="space-y-2">
                <Label>Search</Label>
                <Input
                  value={filters.query}
                  onChange={(e) => setFilters((prev) => ({ ...prev, query: e.target.value }))}
                  placeholder="Learner name, course title, category..."
                />
              </div>
              <div className="space-y-2">
                <Label>Course name</Label>
                <Input
                  value={filters.courseName}
                  onChange={(e) => setFilters((prev) => ({ ...prev, courseName: e.target.value }))}
                  placeholder="Filter by course title"
                />
              </div>
              <div className="space-y-2">
                <Label>Learner name</Label>
                <Input
                  value={filters.learnerName}
                  onChange={(e) => setFilters((prev) => ({ ...prev, learnerName: e.target.value }))}
                  placeholder="Filter by learner name"
                />
              </div>
              <div className="space-y-2">
                <Label>Mode</Label>
                <Select value={filters.mode} onValueChange={(value) => setFilters((prev) => ({ ...prev, mode: value as typeof filters.mode }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="All modes" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All modes</SelectItem>
                    <SelectItem value={String(Mode.InstructorLed)}>{MODE_LABELS[Mode.InstructorLed]}</SelectItem>
                    <SelectItem value={String(Mode.SelfPaced)}>{MODE_LABELS[Mode.SelfPaced]}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Issue date from</Label>
                <Input
                  type="date"
                  value={filters.dateFrom}
                  onChange={(e) => setFilters((prev) => ({ ...prev, dateFrom: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label>Issue date to</Label>
                <Input
                  type="date"
                  value={filters.dateTo}
                  onChange={(e) => setFilters((prev) => ({ ...prev, dateTo: e.target.value }))}
                />
              </div>
            </div>
          </div>

          <div className="soft-panel overflow-hidden">
            <div className="flex items-center justify-between border-b border-border px-6 py-4">
              <div>
                <h2 className="text-lg font-semibold">Certificate registry</h2>
                <p className="text-sm text-muted-foreground">Loaded certificates matched by your filters.</p>
              </div>
              <span className="text-sm text-muted-foreground">{filteredRegistry.length} shown</span>
            </div>

            {filteredRegistry.length === 0 ? (
              <p className="px-6 py-10 text-center text-sm text-muted-foreground">
                No certificates match the current filters yet. Generate a certificate to seed the registry.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b border-border bg-muted/50">
                    <tr>
                      <th className="px-4 py-3 text-left">Certificate</th>
                      <th className="px-4 py-3 text-left">Course</th>
                      <th className="px-4 py-3 text-left">Learner</th>
                      <th className="px-4 py-3 text-left">Issued</th>
                      <th className="px-4 py-3 text-left">Mode</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRegistry.map((item, index) => (
                      <tr key={item.certificateId} className="border-b border-border align-top">
                        <td className="px-4 py-3">
                          <p className="font-medium">Certificate #{index + 1}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium">{item.courseTitle || "Unknown Course"}</p>
                          {item.courseCategory && (
                            <p className="text-xs text-muted-foreground">{item.courseCategory}</p>
                          )}
                        </td>
                        <td className="px-4 py-3 text-sm">{item.learnerName || "Unknown Learner"}</td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          {item.issueDate ? new Date(item.issueDate).toLocaleString() : "—"}
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          {modeValueToLabel(item.courseMode)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <form onSubmit={handleGenerate} className="soft-panel space-y-4 p-6">
            <h2 className="text-base font-semibold">Manual issuance / backfill</h2>
            <p className="text-sm text-muted-foreground">
              Use this only when you need to create a certificate record on behalf of a learner or import a missing historical record.
            </p>
            <div className="space-y-2">
              <Label>
                Course ID{" "}
                <span className="font-normal text-muted-foreground">(required for backend — ask your admin)</span>
              </Label>
              <Input
                value={generateForm.courseId}
                onChange={(e) => setGenerateForm((prev) => ({ ...prev, courseId: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>
                Learner ID{" "}
                <span className="font-normal text-muted-foreground">(required for backend)</span>
              </Label>
              <Input
                value={generateForm.learnerId}
                onChange={(e) => setGenerateForm((prev) => ({ ...prev, learnerId: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Course title (optional)</Label>
              <Input
                value={generateForm.courseTitle}
                onChange={(e) => setGenerateForm((prev) => ({ ...prev, courseTitle: e.target.value }))}
              />
            </div>
            <Button type="submit" disabled={loadingId}>
              {loadingId ? "Issuing..." : "Issue certificate"}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
