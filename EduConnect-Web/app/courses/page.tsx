import { ArrowRight, BadgeCheck, BookOpen, BrainCircuit, GraduationCap } from "lucide-react";

import PageHero from "../../components/PageHero";
import Reveal from "../../components/Reveal";
import StoreBadges from "../../components/StoreBadges";
import { courseTracks, site } from "../../lib/constants";

export const metadata = {
  title: "Courses | EduConnect",
  description: "Explore verified courses, flexible learning modes, and QR-backed certification on EduConnect.",
};

const courseCards = [
  {
    title: "Verified course catalog",
    text: "Browse learning from accredited institutions and verified experts with clear trust signals.",
    icon: BookOpen,
  },
  {
    title: "Flexible learning modes",
    text: "Move between self-paced study and live instructor-led classes depending on the course and your schedule.",
    icon: GraduationCap,
  },
  {
    title: "Smart certification",
    text: "Complete course requirements and earn digital certificates backed by QR verification.",
    icon: BadgeCheck,
  },
];

export default function CoursesPage() {
  return (
    <>
      <PageHero
        eyebrow="Courses"
        title="Verified learning paths designed for real progress"
        description="EduConnect helps learners discover credible courses, stay focused through assessments, and earn certificates that can be shared with confidence."
        cta={{ label: "Back to home", href: "/" }}
      />

      <section className="section-padding bg-white">
        <div className="page-shell">
          <div className="grid gap-5 lg:grid-cols-3">
            {courseCards.map((card, index) => {
              const Icon = card.icon;

              return (
                <Reveal key={card.title} delay={index * 90}>
                  <div className="soft-panel h-full p-7">
                    <div className="flex h-12 w-12 items-center justify-center rounded-md bg-blue-50 text-brand-blue">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h2 className="mt-6 text-xl font-semibold text-slate-950">{card.title}</h2>
                    <p className="mt-4 text-sm leading-7 text-slate-600">{card.text}</p>
                  </div>
                </Reveal>
              );
            })}
          </div>

          <div className="mt-10 grid gap-8 rounded-lg border border-slate-200 bg-brand-gray/70 p-6 lg:grid-cols-[1fr,0.95fr] lg:p-8">
            <Reveal>
              <h2 className="text-3xl font-semibold tracking-tight text-slate-950">
                What learners can expect
              </h2>
              <div className="mt-6 space-y-4">
                {courseTracks.map((track) => (
                  <div key={track} className="rounded-md border border-slate-200 bg-white p-4">
                    <p className="text-sm leading-7 text-slate-600">{track}</p>
                  </div>
                ))}
              </div>
            </Reveal>

            <Reveal delay={120}>
              <div className="soft-panel h-full p-7">
                <div className="flex h-12 w-12 items-center justify-center rounded-md bg-green-50 text-brand-green">
                  <BrainCircuit className="h-5 w-5" />
                </div>
                <h2 className="mt-6 text-2xl font-semibold text-slate-950">Recommendations that help</h2>
                <p className="mt-4 text-sm leading-7 text-slate-600">
                  EduConnect uses learning behaviour and assessment data to suggest what should come next,
                  whether that means remedial support, a stronger challenge, or a better-fit instructor-led
                  class.
                </p>
                <div className="mt-8">
                  <StoreBadges />
                </div>
                <a
                  href="/use-mobile-app"
                  className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-primary"
                >
                  Get the mobile app
                  <ArrowRight className="h-4 w-4" />
                </a>
              </div>
            </Reveal>
          </div>
        </div>
      </section>
    </>
  );
}
