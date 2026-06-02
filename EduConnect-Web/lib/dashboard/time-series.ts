export type TimeSeriesPoint = { label: string; value: number; ts: number };

export const bucketByMonth = (
  dates: (string | undefined | null)[],
  months = 6
): TimeSeriesPoint[] => {
  const now = new Date();
  const buckets: TimeSeriesPoint[] = [];
  for (let i = months - 1; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const label = d.toLocaleDateString("en-US", { month: "short" });
    buckets.push({ label, value: 0, ts: d.getTime() });
  }

  dates.forEach((raw) => {
    if (!raw) return;
    const date = new Date(raw);
    if (Number.isNaN(date.getTime())) return;
    const key = new Date(date.getFullYear(), date.getMonth(), 1).getTime();
    const bucket = buckets.find((b) => b.ts === key);
    if (bucket) bucket.value += 1;
  });

  return buckets;
};

export const sparklineFromBuckets = (buckets: TimeSeriesPoint[]) => buckets.map((b) => b.value);

export const trendPercent = (buckets: TimeSeriesPoint[]): number => {
  if (buckets.length < 2) return 0;
  const recent = buckets.slice(-2);
  const prev = recent[0]?.value ?? 0;
  const curr = recent[1]?.value ?? 0;
  if (prev === 0) return curr > 0 ? 100 : 0;
  return Math.round(((curr - prev) / prev) * 100);
};

export const filterByDateRange = <T>(
  items: T[],
  getDate: (item: T) => string | undefined | null,
  range: "7d" | "30d" | "90d" | "all"
): T[] => {
  if (range === "all") return items;
  const days = range === "7d" ? 7 : range === "30d" ? 30 : 90;
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
  return items.filter((item) => {
    const raw = getDate(item);
    if (!raw) return false;
    const ts = new Date(raw).getTime();
    return !Number.isNaN(ts) && ts >= cutoff;
  });
};
