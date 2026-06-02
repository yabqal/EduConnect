import Reveal from "../../components/Reveal";
import PageHero from "../../components/PageHero";
import { termsSummary } from "../../lib/constants";

export const metadata = {
  title: "Terms of Use | EduConnect",
  description: "Summary terms covering fair use, account responsibility, assessments, and certificate integrity.",
};

export default function TermsPage() {
  return (
    <>
      <PageHero
        eyebrow="Terms"
        title="Terms of Use"
        description="The platform works best when learners, instructors, institutions, and administrators all share the same trust expectations."
      />

      <section className="section-padding bg-brand-gray/70">
        <div className="page-shell">
          <Reveal className="max-w-4xl">
            <div className="soft-panel p-8 sm:p-10">
              <p className="text-lg leading-8 text-slate-700">{termsSummary.intro}</p>
              <div className="mt-8 grid gap-4">
                {termsSummary.points.map((point) => (
                  <div key={point} className="rounded-md border border-slate-200 bg-white p-5">
                    <p className="text-sm leading-7 text-slate-600">{point}</p>
                  </div>
                ))}
              </div>

              <div className="mt-10 rounded-md border border-amber-200 bg-amber-50 p-6">
                <h2 className="text-2xl font-semibold text-slate-950">Certificate responsibility</h2>
                <p className="mt-4 text-sm leading-7 text-slate-700">
                  Verifiable certificates are a trust feature. They must not be misrepresented, altered, or
                  used to imply completion where requirements were not actually met.
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
