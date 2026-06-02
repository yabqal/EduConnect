import Reveal from "./Reveal";
import SectionHeading from "./SectionHeading";
import StoreBadges from "./StoreBadges";

export default function DownloadApp() {
  return (
    <section id="download-app" className="section-padding bg-white">
      <div className="page-shell">
        <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-6 lg:p-10">
          <Reveal>
            <div className="mx-auto max-w-2xl text-center">
              <SectionHeading
                eyebrow="Download the app"
                title="Take EduConnect with you"
                description="Learn on the go with Android and iOS access. Study courses, take assessments, and manage certificates from your phone or tablet."
                align="center"
              />
              <div className="mt-8 flex justify-center">
                <StoreBadges center />
              </div>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                {[
                  "Offline content downloads",
                  "Assessment access on mobile",
                  "Certificate retrieval from your device",
                ].map((item) => (
                  <span key={item} className="tag-pill">
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
