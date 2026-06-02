import { BarChart3, Globe, School, ShieldCheck } from "lucide-react";

import PageHero from "../../components/PageHero";
import Reveal from "../../components/Reveal";

export const metadata = {
  title: "For Institutions | EduConnect",
  description: "Bring verified institutional programs online with reach, reporting, and certificate trust.",
};

const institutionBenefits = [
  {
    title: "Verified institutional presence",
    text: "Credential checks help institutions publish with clear trust from the start.",
    icon: ShieldCheck,
  },
  {
    title: "Reach learners nationwide",
    text: "Extend programs across Ethiopia with self-paced and live delivery options.",
    icon: Globe,
  },
  {
    title: "Program analytics",
    text: "Track enrolment, completion, and engagement from a single operational view.",
    icon: BarChart3,
  },
];

export default function InstitutionsPage() {
  return (
    <>
      <PageHero
        eyebrow="For institutions"
        title="Expand trusted programs beyond the classroom"
        description="EduConnect gives institutions a structured way to reach more learners, manage verified delivery, and monitor outcomes with less friction."
        cta={{ label: "Contact the team", href: "/contact" }}
      />

      <section className="section-padding bg-brand-gray/70">
        <div className="page-shell">
          <div className="grid gap-5 lg:grid-cols-3">
            {institutionBenefits.map((item, index) => {
              const Icon = item.icon;

              return (
                <Reveal key={item.title} delay={index * 90}>
                  <div className="soft-panel h-full p-7">
                    <div className="flex h-12 w-12 items-center justify-center rounded-md bg-blue-50 text-brand-blue">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h2 className="mt-6 text-xl font-semibold text-slate-950">{item.title}</h2>
                    <p className="mt-4 text-sm leading-7 text-slate-600">{item.text}</p>
                  </div>
                </Reveal>
              );
            })}
          </div>

          <div className="mt-10 grid gap-8 rounded-lg border border-slate-200 bg-white p-6 lg:grid-cols-[1fr,0.95fr] lg:p-8">
            <Reveal>
              <div className="flex h-12 w-12 items-center justify-center rounded-md bg-green-50 text-brand-green">
                <School className="h-5 w-5" />
              </div>
              <h2 className="mt-6 text-3xl font-semibold tracking-tight text-slate-950">
                Built for institutional delivery
              </h2>
              <p className="mt-4 text-base leading-7 text-slate-600">
                Use EduConnect to publish verified catalogs, support cohort-based learning, extend exam
                preparation, and strengthen trust around institutional credentials and outcomes.
              </p>
            </Reveal>

            <Reveal delay={120}>
              <div className="space-y-4">
                {[
                  "Verification workflows before activation",
                  "Instructor and cohort management from one platform",
                  "Course health and performance reporting",
                  "Certificate trust backed by QR verification",
                ].map((point) => (
                  <div key={point} className="rounded-md border border-slate-200 bg-slate-50/70 p-4">
                    <p className="text-sm leading-7 text-slate-600">{point}</p>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </div>
      </section>
    </>
  );
}
