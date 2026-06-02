import { Award, ShieldCheck, ShieldX } from "lucide-react";

import { verifyCertificate } from "@/lib/api/certificate";

export default async function VerifyCertificatePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  let data = null;
  try {
    data = await verifyCertificate(code);
  } catch {
    data = null;
  }

  const valid = data?.isValid;

  return (
    <div className="min-h-[70vh] bg-background">
      <div className="page-shell py-16">
        <div className="mx-auto max-w-2xl text-center">
          <div
            className={`mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full ${
              valid ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
            }`}
          >
            {valid ? <ShieldCheck className="h-8 w-8" /> : <ShieldX className="h-8 w-8" />}
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">
            Certificate verification
          </h1>
          <p className="mt-2 text-muted-foreground">
            EduConnect — Verified online learning in Ethiopia
          </p>
          {valid && data ? (
            <div className="soft-panel mt-10 p-8 text-left">
              <div className="flex items-start gap-4">
                <Award className="h-10 w-10 shrink-0 text-primary" />
                <div className="space-y-3 text-sm">
                  <p>
                    <span className="text-muted-foreground">Learner:</span>{" "}
                    <strong>{data.learnerName}</strong>
                  </p>
                  <p>
                    <span className="text-muted-foreground">Course:</span>{" "}
                    <strong>{data.courseTitle}</strong>
                  </p>
                  {data.institutionName ? (
                    <p>
                      <span className="text-muted-foreground">Institution:</span>{" "}
                      <strong>{data.institutionName}</strong>
                    </p>
                  ) : null}
                  <p>
                    <span className="text-muted-foreground">Issued:</span>{" "}
                    {data.issueDate ? new Date(data.issueDate).toLocaleDateString() : "—"}
                  </p>
                  <p className="font-mono text-xs text-muted-foreground">Code: {code}</p>
                </div>
              </div>
              <p className="mt-6 rounded-lg bg-emerald-50 px-4 py-3 text-center text-sm font-medium text-emerald-800">
                This certificate is valid and was issued by EduConnect.
              </p>
            </div>
          ) : (
            <div className="soft-panel mt-10 p-8">
              <p className="text-center text-muted-foreground">
                This verification code is invalid or the certificate was revoked.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
