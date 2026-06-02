export default function CircleStat({
  label,
  value,
  accent = "from-sky-500 via-cyan-500 to-emerald-400",
  description,
}: {
  label: string;
  value: string | number;
  accent?: string;
  description?: string;
}) {
  return (
    <div className="rounded-3xl border border-border/70 bg-card/80 p-5 shadow-sm">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-sm font-medium text-muted-foreground">{label}</div>
          {description ? <div className="text-xs text-muted-foreground">{description}</div> : null}
        </div>
        <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
          <div className={`absolute inset-0 rounded-full bg-gradient-to-br ${accent} opacity-90`} />
          <div className="absolute inset-2 rounded-full border border-white/40 bg-background/80 backdrop-blur-sm" />
          <div className="absolute inset-4 rounded-full border border-border/60 bg-background shadow-inner" />
          <div className="relative z-10 text-center">
            <div className="text-2xl font-semibold tracking-tight text-foreground">{value}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
