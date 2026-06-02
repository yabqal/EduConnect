import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

type PageHeroProps = {
  eyebrow?: ReactNode;
  title: string;
  description: string;
  cta?: {
    label: string;
    href: string;
  };
};

export default function PageHero({ eyebrow, title, description, cta }: PageHeroProps) {
  return (
    <section className="section-grid border-b border-slate-200 bg-brand-gray/70 py-16 sm:py-20">
      <div className="page-shell">
        <div className="max-w-3xl">
          {eyebrow ? <span className="eyebrow">{eyebrow}</span> : null}
          <h1 className="mt-5 text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl sm:leading-tight">
            {title}
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600">{description}</p>
          {cta ? (
            <div className="mt-8">
              <Link href={cta.href} className="cta-primary">
                {cta.label}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
