"use client";

import type { LucideIcon } from "lucide-react";

import AnimatedNumber from "@/components/dashboard/AnimatedNumber";

type KpiCardProps = {
  icon: LucideIcon;
  label: string;
  context: string;
  loading?: boolean;
  value?: number;
  format?: "number" | "percent";
  statusIcon?: React.ReactNode;
};

export default function KpiCard({
  icon: Icon,
  label,
  value,
  context,
  loading,
  format = "number",
}: KpiCardProps) {
  if (loading) {
    return (
      <div className="min-h-[140px] w-full animate-pulse rounded-[18px] border border-[#E2E8F0] bg-white p-5" />
    );
  }

  return (
    <article className="flex min-h-[140px] w-full flex-col justify-between gap-4 rounded-[18px] border border-[#E2E8F0] bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <div className="flex items-start justify-between gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EAF4FA] text-[#5798BF]">
          <Icon className="h-6 w-6" />
        </div>
      </div>
      <div>
        <p className="text-[34px] font-bold leading-tight tracking-tight text-[#0F172A]">
          {format === "percent" ? (
            <>
              <AnimatedNumber value={value} />%
            </>
          ) : (
            <AnimatedNumber value={value} />
          )}
        </p>
        <p className="mt-1 text-sm font-medium text-[#475569]">{label}</p>
        <div className="mt-2">
          <p className="text-sm text-[#64748B] leading-snug">{context}</p>
        </div>
      </div>
    </article>
  );
}
