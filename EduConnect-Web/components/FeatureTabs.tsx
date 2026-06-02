"use client";

import { useMemo, useState } from "react";
import {
  Activity,
  BarChart3,
  Building2,
  ClipboardCheck,
  NotebookPen,
  ShieldCheck,
  Users,
} from "lucide-react";

import { audienceFeatures } from "../lib/constants";
import SectionHeading from "./SectionHeading";

const iconSets: Record<string, typeof Building2[]> = {
  institutions: [Building2, ShieldCheck, Users],
  instructors: [NotebookPen, ClipboardCheck, BarChart3],
  admins: [ShieldCheck, Users, Activity],
};

export default function FeatureTabs() {
  const [activeId, setActiveId] = useState(audienceFeatures[0].id);
  const active = useMemo(
    () => audienceFeatures.find((item) => item.id === activeId) || audienceFeatures[0],
    [activeId]
  );

  return (
    <section className="section-padding bg-white">
      <div className="page-shell">
        <SectionHeading
          eyebrow="Key features"
          title="Purpose-built experiences for learners, educators, and administrators"
          description="EduConnect keeps each role focused on what matters most, while still sharing one trusted platform."
          align="center"
        />

        <div className="mt-10 flex justify-center">
          <div className="inline-flex flex-wrap gap-2 rounded-full border border-slate-200 bg-slate-50 p-1">
            {audienceFeatures.map((audience) => {
              const activeTab = audience.id === activeId;

              return (
                <button
                  key={audience.id}
                  type="button"
                  onClick={() => setActiveId(audience.id)}
                  className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                    activeTab ? "bg-brand-blue text-white" : "text-slate-600 hover:text-brand-blue"
                  }`}
                >
                  {audience.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-8 grid gap-8 rounded-lg border border-slate-200 bg-slate-50/70 p-6 lg:grid-cols-[0.75fr,1.25fr] lg:p-8">
          <div className="max-w-md">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-blue">
              {active.kicker}
            </p>
            <h3 className="mt-4 text-3xl font-semibold tracking-tight text-slate-950">{active.label}</h3>
            <p className="mt-4 text-base leading-7 text-slate-600">{active.summary}</p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {active.features.map((feature, index) => {
              const Icon = (iconSets[active.id] ?? iconSets.admins)[index];

              return (
                <div key={feature.title} className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex h-11 w-11 items-center justify-center rounded-md bg-blue-50 text-brand-blue">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h4 className="mt-5 text-lg font-semibold text-slate-950">{feature.title}</h4>
                  <p className="mt-3 text-sm leading-7 text-slate-600">{feature.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
