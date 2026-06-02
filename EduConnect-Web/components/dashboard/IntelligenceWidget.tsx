import type { LucideIcon } from "lucide-react";

export default function IntelligenceWidget({
  icon: Icon,
  title,
  value,
  hint,
  tone = "brand",
}: {
  icon: LucideIcon;
  title: string;
  value: string | number;
  hint: string;
  tone?: "brand" | "success" | "warning" | "danger";
}) {
  const toneClass =
    tone === "success"
      ? "text-[#10B981] bg-emerald-50"
      : tone === "warning"
        ? "text-[#F59E0B] bg-amber-50"
        : tone === "danger"
          ? "text-[#EF4444] bg-red-50"
          : "text-[#5798BF] bg-[#EAF4FA]";

  return (
    <div className="rounded-[18px] border border-[#E2E8F0] bg-white p-4">
      <div className="flex items-start gap-3">
        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${toneClass}`}>
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-[#475569]">{title}</p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-[#0F172A]">{value}</p>
          <p className="mt-1 text-xs leading-5 text-[#64748B]">{hint}</p>
        </div>
      </div>
    </div>
  );
}
