import { BadgeCheck, BookOpen, GraduationCap } from "lucide-react";

import { pillars } from "../lib/constants";
import Reveal from "./Reveal";
import SectionHeading from "./SectionHeading";

const icons = [BookOpen, GraduationCap, BadgeCheck];

export default function Pillars() {
  return (
    <section id="courses" className="section-padding bg-brand-gray/70">
      <div className="page-shell">
        <SectionHeading
          eyebrow="What we do"
          title="Focused pillars that make EduConnect trustworthy and useful"
          description="Built for learners, institutions, and instructors who need clarity, verification, and structure."
          align="center"
        />

        <div className="mt-12 grid gap-5 lg:grid-cols-3">
          {pillars.map((pillar, index) => {
            const Icon = icons[index];

            return (
              <Reveal key={pillar.title} delay={index * 100}>
                <div className="soft-panel h-full p-7">
                  <div className="flex h-12 w-12 items-center justify-center rounded-md bg-blue-50 text-brand-blue">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="mt-6 text-xl font-semibold text-slate-950">{pillar.title}</h3>
                  <p className="mt-4 text-sm leading-7 text-slate-600">{pillar.description}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
