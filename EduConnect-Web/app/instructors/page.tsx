import { BarChart3, ClipboardCheck, NotebookPen, Users } from "lucide-react";

import PageHero from "../../components/PageHero";
import Reveal from "../../components/Reveal";

export const metadata = {
  title: "For Instructors | EduConnect",
  description: "Create, teach, assess, and improve learning experiences with EduConnect instructor tools.",
};

const instructorBenefits = [
  {
    title: "Course authoring tools",
    text: "Build modules, lessons, quizzes, and assignments without fighting the interface.",
    icon: NotebookPen,
  },
  {
    title: "Assessment support",
    text: "Combine auto-graded quizzes with manual feedback for richer assignments.",
    icon: ClipboardCheck,
  },
  {
    title: "Engagement visibility",
    text: "Track completions, learner participation, and lesson performance with useful analytics.",
    icon: BarChart3,
  },
];

export default function InstructorsPage() {
  return (
    <>
      <PageHero
        eyebrow="For instructors"
        title="Teach with tools that respect your time and craft"
        description="EduConnect gives instructors practical ways to publish richer courses, support learners clearly, and grow their reach through a verified network."
        cta={{ label: "Get started", href: "/" }}
      />

      <section className="section-padding bg-white">
        <div className="page-shell">
          <div className="grid gap-5 lg:grid-cols-3">
            {instructorBenefits.map((item, index) => {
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

          <div className="mt-10 grid gap-8 rounded-lg border border-slate-200 bg-brand-gray/70 p-6 lg:grid-cols-[1fr,0.95fr] lg:p-8">
            <Reveal>
              <div className="flex h-12 w-12 items-center justify-center rounded-md bg-green-50 text-brand-green">
                <Users className="h-5 w-5" />
              </div>
              <h2 className="mt-6 text-3xl font-semibold tracking-tight text-slate-950">
                A better flow for teaching teams
              </h2>
              <p className="mt-4 text-base leading-7 text-slate-600">
                From lesson planning to grading and learner monitoring, the platform is shaped to keep
                educators focused on teaching quality rather than repetitive administration.
              </p>
            </Reveal>

            <Reveal delay={120}>
              <div className="space-y-4">
                {[
                  "Verified profile presence before publishing",
                  "Structured delivery for self-paced and live formats",
                  "Assessment tools for quizzes, assignments, and feedback",
                  "Analytics that help identify drop-off and momentum",
                ].map((point) => (
                  <div key={point} className="rounded-md border border-slate-200 bg-white p-4">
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
