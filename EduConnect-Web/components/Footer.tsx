import Link from "next/link";
import { Mail, MapPinned } from "lucide-react";

import { footerGroups, site } from "../lib/constants";
import SocialLinks from "./SocialLinks";

export default function Footer() {
  return (
    <footer className="bg-slate-950 text-slate-200">
      <div className="page-shell py-14">
        <div className="grid gap-10 lg:grid-cols-[1.1fr,2.3fr] lg:items-start">
          <div className="max-w-sm">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-md border border-slate-700 bg-slate-900">
                <span className="grid h-5 w-5 grid-cols-2 gap-1">
                  <span className="rounded-sm bg-brand-sky" />
                  <span className="rounded-sm bg-brand-blue" />
                  <span className="rounded-sm bg-brand-ink" />
                  <span className="rounded-sm bg-brand-amber" />
                </span>
              </span>
              <div>
                <p className="text-base font-semibold">{site.name}</p>
                <p className="text-sm text-slate-400">
                  Empowering Ethiopian learners through trusted digital education.
                </p>
              </div>
            </div>
            <p className="mt-6 text-sm leading-7 text-slate-400">
              A trusted home for institutions, instructors, and learners to deliver credible education.
            </p>
            <div className="mt-6">
              <SocialLinks compact />
            </div>
          </div>

          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {footerGroups.map((group) => (
              <div key={group.title}>
                <h3 className="text-sm font-semibold uppercase tracking-[0.16em] text-slate-400">
                  {group.title}
                </h3>
                <ul className="mt-5 space-y-3 text-sm">
                  {group.links.map((link) => (
                    <li key={link.label}>
                      <Link href={link.href} className="text-slate-300 hover:text-white">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            <div>
              <h3 className="text-sm font-semibold uppercase tracking-[0.16em] text-slate-400">
                Contact
              </h3>
              <div className="mt-5 space-y-4 text-sm text-slate-300">
                <a
                  href="mailto:support@educonnect.et"
                  className="flex items-start gap-3 hover:text-white"
                >
                  <Mail className="mt-0.5 h-4 w-4 text-brand-sky" />
                  <span>support@educonnect.et</span>
                </a>
                <div className="flex items-start gap-3 text-slate-300">
                  <MapPinned className="mt-0.5 h-4 w-4 text-brand-amber" />
                  <span>Addis Ababa, Ethiopia</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 border-t border-slate-800 pt-6 text-sm">
          <p className="text-slate-300">
            Built for trusted learning, verified assessment, and confident progression.
          </p>
          <p className="mt-2 text-slate-500">Copyright EduConnect. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
