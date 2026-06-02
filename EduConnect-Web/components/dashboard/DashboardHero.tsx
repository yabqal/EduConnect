"use client";

import { RefreshCw, Download } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type DateRange = "7d" | "30d" | "90d" | "all";

type DashboardHeroProps = {
  title: string;
  subtitle: string;
  dateRange: DateRange;
  onDateRangeChange: (range: DateRange) => void;
  onRefresh: () => void;
  onExport?: () => void;
  refreshing?: boolean;
};

const ranges: { id: DateRange; label: string }[] = [
  { id: "7d", label: "7 days" },
  { id: "30d", label: "30 days" },
  { id: "90d", label: "90 days" },
  { id: "all", label: "All time" },
];

export default function DashboardHero({
  title,
  subtitle,
  dateRange,
  onDateRangeChange,
  onRefresh,
  onExport,
  refreshing,
}: DashboardHeroProps) {
  return (
    <section className="flex flex-col gap-6 border-b border-[#E2E8F0] pb-8 lg:flex-row lg:items-end lg:justify-between">
      <div className="max-w-3xl">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#5798BF]">EduConnect</p>
        <h1 className="mt-2 text-[36px] font-bold leading-tight tracking-tight text-[#0F172A]">{title}</h1>
        <p className="mt-3 text-sm leading-7 text-[#475569]">{subtitle}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-xl border border-[#E2E8F0] bg-white p-1">
          {ranges.map((range) => (
            <button
              key={range.id}
              type="button"
              onClick={() => onDateRangeChange(range.id)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-medium transition-all duration-200",
                dateRange === range.id
                  ? "bg-[#5798BF] text-white"
                  : "text-[#64748B] hover:bg-[#F4F9FC] hover:text-[#0F172A]"
              )}
            >
              {range.label}
            </button>
          ))}
        </div>
        <Button
          type="button"
          variant="outline"
          className="h-10 rounded-xl border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-[#F4F9FC]"
          onClick={onRefresh}
          disabled={refreshing}
        >
          <RefreshCw className={cn("mr-2 h-4 w-4", refreshing && "animate-spin")} />
          Refresh
        </Button>
        {onExport ? (
          <Button
            type="button"
            className="h-10 rounded-xl bg-[#5798BF] text-white hover:bg-[#4B89AF]"
            onClick={onExport}
          >
            <Download className="mr-2 h-4 w-4" />
            Export
          </Button>
        ) : null}
      </div>
    </section>
  );
}
