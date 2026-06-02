import { ExternalLink, Mail, MapPinned, Send, Video } from "lucide-react";

import PageHero from "../../components/PageHero";
import Reveal from "../../components/Reveal";
import SocialLinks from "../../components/SocialLinks";
import { site } from "../../lib/constants";

export const metadata = {
  title: "Contact | EduConnect",
  description: "Reach EduConnect for support, onboarding, institutional partnership, or launch coordination.",
};

const contactCards = [
  {
    title: "Support",
    text: "Questions about accounts, enrolment, verification, or certificates.",
    href: "mailto:support@educonnect.et",
    label: "support@educonnect.et",
    icon: Mail,
  },
  {
    title: "Institution onboarding",
    text: "Talk with the team about verification and program delivery on EduConnect.",
    href: site.auth.institution,
    label: "Start onboarding",
    icon: ExternalLink,
  },
  {
    title: "Community channels",
    text: "Follow launch updates, educational content, and product news.",
    href: "https://t.me/educonnect_et",
    label: "Open Telegram",
    icon: Send,
  },
];

export default function ContactPage() {
  return (
    <>
      <PageHero
        eyebrow="Contact"
        title="Talk with the EduConnect team"
        description="Whether you need learner support, want to onboard an institution, or are preparing the platform launch, this page gives you the clearest routes in."
      />

      <section className="section-padding bg-white">
        <div className="page-shell">
          <div className="grid gap-5 lg:grid-cols-3">
            {contactCards.map((card, index) => {
              const Icon = card.icon;

              return (
                <Reveal key={card.title} delay={index * 90}>
                  <a
                    href={card.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="soft-panel block h-full p-7 hover:border-blue-200"
                  >
                    <div className="flex h-12 w-12 items-center justify-center rounded-md bg-blue-50 text-brand-blue">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h2 className="mt-6 text-xl font-semibold text-slate-950">{card.title}</h2>
                    <p className="mt-4 text-sm leading-7 text-slate-600">{card.text}</p>
                    <p className="mt-6 text-sm font-semibold text-brand-blue">{card.label}</p>
                  </a>
                </Reveal>
              );
            })}
          </div>

          <div className="mt-10 grid gap-8 rounded-lg border border-slate-200 bg-slate-50/70 p-6 lg:grid-cols-[1fr,0.95fr] lg:p-8">
            <Reveal>
              <h2 className="text-3xl font-semibold tracking-tight text-slate-950">
                Launch contact details
              </h2>
              <div className="mt-6 space-y-4 text-sm text-slate-600">
                <div className="flex items-start gap-3">
                  <Mail className="mt-0.5 h-5 w-5 text-brand-blue" />
                  <a href="mailto:support@educonnect.et" className="hover:text-brand-blue">
                    support@educonnect.et
                  </a>
                </div>
                <div className="flex items-start gap-3">
                  <MapPinned className="mt-0.5 h-5 w-5 text-brand-green" />
                  <span>Addis Ababa, Ethiopia</span>
                </div>
                <div className="flex items-start gap-3">
                  <Video className="mt-0.5 h-5 w-5 text-brand-amber" />
                  <a
                    href="https://www.youtube.com/@EduConnectEthiopia"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-brand-blue"
                  >
                    /EduConnectEthiopia
                  </a>
                </div>
              </div>
            </Reveal>

            <Reveal delay={120}>
              <div>
                <h2 className="text-3xl font-semibold tracking-tight text-slate-950">
                  Follow EduConnect
                </h2>
                <p className="mt-4 text-base leading-7 text-slate-600">
                  Stay close to launch updates, course announcements, and partnership news through our
                  public channels.
                </p>
                <div className="mt-6">
                  <SocialLinks />
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>
    </>
  );
}
