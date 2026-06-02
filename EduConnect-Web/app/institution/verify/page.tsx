"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CheckCircle2, FileText, ShieldAlert, ShieldCheck, UploadCloud, XCircle } from "lucide-react";

import PageHeader from "@/components/shared/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  fetchMyInstitution,
  getDocumentFullUrl,
  submitInstitutionVerification,
  uploadInstitutionVerification,
  type InstitutionProfile,
} from "@/lib/api/institution";
import { INSTITUTION_STATUS_LABELS, InstitutionStatus } from "@/lib/api/enums";
import { clearInstitutionCache, setCachedInstitutionProfile } from "@/lib/institution-context";

export default function InstitutionVerifyPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<InstitutionProfile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [org, setOrg] = useState("");
  const [desc, setDesc] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [documentUrl, setDocumentUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchMyInstitution()
      .then((p) => {
        setProfile(p);
        setCachedInstitutionProfile(p);
        setOrg(p.organizationName || "");
        setDesc(p.description || "");
      })
      .catch(() => setProfile(null))
      .finally(() => setLoadingProfile(false));
  }, []);

  if (loadingProfile) {
    return (
      <div className="soft-panel p-6 text-sm text-muted-foreground">Loading verification status...</div>
    );
  }

  if (profile?.status === InstitutionStatus.Verified) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <PageHeader title="Verification status" description="Your institution is approved on EduConnect." />
        <Card className="border-emerald-200 bg-emerald-50/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-emerald-800">
              <CheckCircle2 className="h-5 w-5" />
              Verified
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-emerald-900">
            <p>
              <strong>{profile.organizationName}</strong> is verified. You can manage instructors, create
              courses, and use the full institution portal.
            </p>
            {profile.documentUrl ? (
              <a
                href={getDocumentFullUrl(profile.documentUrl)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 font-medium text-primary hover:underline"
              >
                <FileText className="h-4 w-4" />
                View submitted document
              </a>
            ) : null}
            <div className="flex flex-wrap gap-3 pt-2">
              <Button asChild>
                <Link href="/institution/dashboard">Go to dashboard</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href="/institution/instructors">Manage instructors</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (profile?.status === InstitutionStatus.Rejected) {
    return (
      <div className="mx-auto max-w-5xl space-y-6">
        <PageHeader
          title="Verification declined"
          description="Admin rejected the previous submission. You may submit updated documents."
        />
        <Card className="border-red-200 bg-red-50/40">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-800">
              <XCircle className="h-5 w-5" />
              Rejected
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-red-900">
            <p>
              Your application for <strong>{profile.organizationName}</strong> was not approved. Please
              upload clearer accreditation or contact your admin, then submit again.
            </p>
          </CardContent>
        </Card>
        <VerificationForm
          org={org}
          setOrg={setOrg}
          desc={desc}
          setDesc={setDesc}
          file={file}
          setFile={setFile}
          documentUrl={documentUrl}
          setDocumentUrl={setDocumentUrl}
          loading={submitting}
          onCancel={() => router.push("/institution/dashboard")}
          onSubmit={async (e) => {
            e.preventDefault();
            await handleSubmit(org, desc, file, documentUrl, setSubmitting, router);
          }}
        />
      </div>
    );
  }

  const isPending = profile?.status === InstitutionStatus.Pending;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title={isPending ? "Verification pending" : "Submit verification"}
        description={
          isPending
            ? "Your documents are with the admin team. You can update your submission if needed."
            : "Upload accreditation documents for admin review."
        }
      />
      {isPending ? (
        <Card className="border-amber-200 bg-amber-50/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-amber-900">
              <ShieldAlert className="h-5 w-5" />
              Pending review
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-amber-950">
            <p>
              <strong>{profile.organizationName}</strong> is waiting for admin approval. Course publishing
              stays limited until verification completes.
            </p>
            <Badge variant="warning">{INSTITUTION_STATUS_LABELS[InstitutionStatus.Pending]}</Badge>
            {profile.documentUrl ? (
              <a
                href={getDocumentFullUrl(profile.documentUrl)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 font-medium text-primary hover:underline"
              >
                <FileText className="h-4 w-4" />
                View current document
              </a>
            ) : null}
          </CardContent>
        </Card>
      ) : (
        <VerificationForm
          org={org}
          setOrg={setOrg}
          desc={desc}
          setDesc={setDesc}
          file={file}
          setFile={setFile}
          documentUrl={documentUrl}
          setDocumentUrl={setDocumentUrl}
          loading={submitting}
          onCancel={() => router.push("/institution/dashboard")}
          onSubmit={async (e) => {
            e.preventDefault();
            await handleSubmit(org, desc, file, documentUrl, setSubmitting, router);
          }}
        />
      )}
    </div>
  );
}

async function handleSubmit(
  org: string,
  desc: string,
  file: File | null,
  documentUrl: string,
  setLoading: (v: boolean) => void,
  router: { push: (href: string) => void }
) {
  setLoading(true);
  try {
    clearInstitutionCache();
    if (file) {
      const fd = new FormData();
      fd.append("organizationName", org);
      fd.append("description", desc);
      fd.append("document", file);
      const profile = await uploadInstitutionVerification(fd);
      setCachedInstitutionProfile(profile);
    } else if (documentUrl) {
      const profile = await submitInstitutionVerification({
        organizationName: org,
        description: desc,
        documentUrl,
      });
      setCachedInstitutionProfile(profile);
    } else {
      toast.error("Upload a file or provide a document URL.");
      setLoading(false);
      return;
    }
    toast.success("Submitted for admin review");
    router.push("/institution/dashboard");
  } catch (err) {
    toast.error(err instanceof Error ? err.message : "Upload failed");
  } finally {
    setLoading(false);
  }
}

function VerificationForm({
  org,
  setOrg,
  desc,
  setDesc,
  file,
  setFile,
  documentUrl,
  setDocumentUrl,
  loading,
  onSubmit,
  onCancel,
}: {
  org: string;
  setOrg: (v: string) => void;
  desc: string;
  setDesc: (v: string) => void;
  file: File | null;
  setFile: (v: File) => void;
  documentUrl: string;
  setDocumentUrl: (v: string) => void;
  loading: boolean;
  onSubmit: (e: React.FormEvent) => void;
  onCancel: () => void;
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
      <form className="soft-panel space-y-5 p-6" onSubmit={onSubmit}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <Label>Organization name</Label>
            <Input value={org} onChange={(e) => setOrg(e.target.value)} required />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label>Short description</Label>
            <Textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={4} />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label>Accreditation document</Label>
            <Input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.webp"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label>Or document URL</Label>
            <Input value={documentUrl} onChange={(e) => setDocumentUrl(e.target.value)} placeholder="https://..." />
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={loading}>
            <UploadCloud className="mr-2 h-4 w-4" />
            {loading ? "Submitting..." : "Submit for review"}
          </Button>
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        </div>
      </form>
      <Card className="border-border/70 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldCheck className="h-4 w-4 text-primary" />
            Checklist
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-muted-foreground">
          <p>PDF, JPEG, PNG, or WEBP up to 10MB.</p>
          <p>Admin updates status to Verified or Rejected.</p>
        </CardContent>
      </Card>
    </div>
  );
}
