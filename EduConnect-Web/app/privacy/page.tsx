import Reveal from "../../components/Reveal";
import PageHero from "../../components/PageHero";
import { privacySummary } from "../../lib/constants";

export const metadata = {
  title: "Privacy Policy | EduConnect",
  description: "How EduConnect handles account data, learning activity, and user privacy requests.",
};

export default function PrivacyPage() {
  return (
    <>
      <PageHero
        eyebrow="Privacy"
        title="Privacy Policy"
        description="EduConnect is designed to collect only the information needed to deliver learning, assessments, and certificates with confidence."
      />

      <section className="section-padding bg-white">
        <div className="page-shell">
          <Reveal className="max-w-4xl">
            <div className="soft-panel p-8 sm:p-10">
              <p className="text-lg leading-8 text-slate-700">{privacySummary.intro}</p>
              <div className="mt-8 space-y-5">
                {privacySummary.points.map((point) => (
                  <div key={point} className="rounded-md border border-slate-200 bg-slate-50/70 p-5">
                    <p className="text-sm leading-7 text-slate-600">{point}</p>
                  </div>
                ))}
              </div>

              <div id="cookies" className="mt-10 rounded-md border border-slate-200 p-6">
                <h2 className="text-2xl font-semibold text-slate-950">Cookie policy summary</h2>
                <p className="mt-4 text-sm leading-7 text-slate-600">
                  EduConnect may use essential cookies and session technologies to keep sign-in secure,
                  maintain preferences, and understand baseline usage patterns. No personal data is sold,
                  and users can contact support for more information about retention or deletion requests.
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
