import { Globe, School, ShieldCheck } from "lucide-react";

import { courseTracks } from "../lib/constants";
import Reveal from "./Reveal";

export default function EthiopiaNeed() {
  return (
    <section className="section-padding bg-slate-950 text-white">
      <div className="page-shell">
        <Reveal>
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-200">
              Why Ethiopia needs EduConnect
            </p>
            <h3 className="mt-5 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Trusted access to exam prep and skills training is still uneven.
            </h3>
            <p className="mt-4 text-base leading-7 text-slate-300">
              A verified pathway helps institutions and instructors reach learners with consistent standards and
              trusted certification.
            </p>
          </div>
        </Reveal>

        <Reveal delay={120}>
          <div className="mx-auto mt-10 max-w-3xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-amber">
              Access with trust
            </p>
            <p className="mt-3 text-sm leading-7 text-slate-300">
              Curriculum-aligned support and practical skills training, guided by verified educators.
            </p>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {courseTracks.map((track, index) => {
              const icons = [School, ShieldCheck, Globe, School];
              const Icon = icons[index];

              return (
                <div key={track} className="rounded-lg border border-slate-800 bg-slate-900 p-5 text-center">
                  <Icon className="mx-auto h-5 w-5 text-brand-amber" />
                  <p className="mt-4 text-sm leading-7 text-slate-300">{track}</p>
                </div>
              );
            })}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
