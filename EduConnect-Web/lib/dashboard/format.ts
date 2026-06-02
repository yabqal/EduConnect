const numberFormatter = new Intl.NumberFormat("en-US");
const compactFormatter = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});

export const formatMetric = (value: number) => numberFormatter.format(value);
export const formatCompact = (value: number) => compactFormatter.format(value);
export const formatPercent = (value: number) => `${value}%`;
export const formatDate = (value?: string | null) =>
  value ? new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—";
