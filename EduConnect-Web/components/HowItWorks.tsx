import { Award, BookOpenCheck, Search, UserPlus } from "lucide-react";

import { steps } from "../lib/constants";
import Reveal from "./Reveal";
import SectionHeading from "./SectionHeading";

const icons = [UserPlus, Search, BookOpenCheck, Award];

export default function HowItWorks() {
  return (
    <section className="section-padding bg-white">
      <div className="page-shell">
        <SectionHeading
          eyebrow="How it works"
          title="A clear path from onboarding to verified learning"
          description="Each role follows a guided flow from registration through certification."
          align="center"
        />

        <div className="mt-12 grid gap-5 lg:grid-cols-4">
          {steps.map((step, index) => {
            const Icon = icons[index];

            return (
              <Reveal key={step.title} delay={index * 100}>
                <div className="soft-panel h-full p-6">
                  <div className="flex h-12 w-12 items-center justify-center rounded-md bg-blue-50 text-brand-blue">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-6 text-xl font-semibold text-slate-950">{step.title}</h3>
                  <p className="mt-4 text-sm leading-7 text-slate-600">{step.description}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
