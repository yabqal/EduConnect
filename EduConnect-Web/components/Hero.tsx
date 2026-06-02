import Link from "next/link";
import { ArrowRight, Building2, NotebookPen, ShieldCheck } from "lucide-react";

import { heroHighlights, site } from "@/lib/constants";
import Reveal from "@/components/Reveal";

const roleCards = [
  {
    title: "Admin verification",
    description: "Approve institutions, review courses, and keep oversight consistent.",
    icon: ShieldCheck,
  },
  {
    title: "Institution operations",
    description: "Own instructor rosters and manage course publishing workflows.",
    icon: Building2,
  },
  {
    title: "Instructor studio",
    description: "Build modules, assessments, and live sessions in one workspace.",
    icon: NotebookPen,
  },
];

export default function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-border bg-background">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-32 right-0 h-64 w-64 rounded-full bg-brand-sky/30 blur-3xl" />
        <div className="absolute -bottom-40 left-0 h-72 w-72 rounded-full bg-brand-amber/20 blur-3xl" />
      </div>
      <div className="page-shell section-padding relative">
        <Reveal className="mx-auto max-w-4xl text-center">
          <span className="eyebrow">
            <ShieldCheck className="h-4 w-4" />
            Verified learning operations
          </span>
          <h1 className="mt-6 text-4xl font-semibold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
            Governance-first infrastructure for trusted education
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
            Admins verify institutions and oversee publishing. Institutions and instructors run teaching workflows
            here while learners stay on mobile.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href={site.auth.institution} className="cta-primary">
              Register institution
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href={site.auth.instructor} className="cta-secondary">
              Register instructor
            </Link>
            <Link href={site.auth.login} className="cta-secondary">
              Staff sign in
            </Link>
          </div>
          <p className="mt-6 text-sm text-muted-foreground">
            Learners use the EduConnect mobile app. This portal supports teams and governance.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {heroHighlights.map((item) => (
              <span key={item} className="rounded-full border border-border bg-card px-3 py-1 text-xs text-muted-foreground">
                {item}
              </span>
            ))}
          </div>
        </Reveal>

        <Reveal delay={120}>
          <div className="relative left-1/2 right-1/2 -mx-[50vw] mt-12 w-screen border-y border-slate-200 bg-white/90">
            <div className="page-shell py-10 text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-blue">Portal focus</p>
              <h3 className="mt-3 text-2xl font-semibold text-slate-950">
                Purpose-built workspaces for every role.
              </h3>
              <p className="mx-auto mt-3 max-w-2xl text-sm leading-7 text-slate-600">
                Keep verification, instruction, and oversight clear without mixing responsibilities.
              </p>
              <div className="mt-6 grid gap-4 md:grid-cols-3">
                {roleCards.map((card) => {
                  const Icon = card.icon;

                  return (
                    <div
                      key={card.title}
                      className="rounded-lg border border-slate-200 bg-white p-4 text-center shadow-sm"
                    >
                      <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-md bg-blue-50 text-brand-blue">
                        <Icon className="h-5 w-5" />
                      </div>
                      <p className="mt-4 text-sm font-semibold text-slate-950">{card.title}</p>
                      <p className="mt-2 text-sm leading-6 text-slate-600">{card.description}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
