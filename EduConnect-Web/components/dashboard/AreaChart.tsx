"use client";

import { useMemo, useState } from "react";

export type AreaSeries = {
  id: string;
  label: string;
  color: string;
  values: number[];
};

type AreaChartProps = {
  labels: string[];
  series: AreaSeries[];
  height?: number;
};

export default function AreaChart({ labels, series, height = 280 }: AreaChartProps) {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const width = 720;
  const padding = { top: 16, right: 16, bottom: 32, left: 40 };
  const innerW = width - padding.left - padding.right;
  const innerH = height - padding.top - padding.bottom;

  const max = useMemo(() => {
    const all = series.flatMap((s) => s.values);
    return Math.max(...all, 1);
  }, [series]);

  const xAt = (index: number) =>
    labels.length <= 1 ? padding.left + innerW / 2 : padding.left + (index / (labels.length - 1)) * innerW;

  const yAt = (value: number) => padding.top + innerH - (value / max) * innerH;

  const pathFor = (values: number[]) =>
    values
      .map((value, index) => `${index === 0 ? "M" : "L"} ${xAt(index)} ${yAt(value)}`)
      .join(" ");

  const areaFor = (values: number[], color: string) => {
    const line = values.map((value, index) => `${xAt(index)},${yAt(value)}`).join(" ");
    const base = `${padding.left + innerW},${padding.top + innerH} ${padding.left},${padding.top + innerH}`;
    return (
      <path d={`M ${line.split(" ").join(" L ")} L ${base} Z`} fill={`${color}22`} stroke="none" />
    );
  };

  return (
    <div className="relative w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full min-w-[520px]"
        onMouseLeave={() => setHoverIndex(null)}
      >
        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = padding.top + innerH * (1 - ratio);
          return (
            <line
              key={ratio}
              x1={padding.left}
              x2={padding.left + innerW}
              y1={y}
              y2={y}
              stroke="#E2E8F0"
              strokeWidth="1"
            />
          );
        })}
        {series.map((s) => (
          <g key={s.id}>
            <path d={pathFor(s.values).replace(/L/g, "L")} fill="none" />
            {areaFor(s.values, s.color)}
            <path
              d={pathFor(s.values)}
              fill="none"
              stroke={s.color}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        ))}
        {labels.map((label, index) => (
          <g key={label}>
            <rect
              x={xAt(index) - innerW / labels.length / 2}
              y={padding.top}
              width={innerW / labels.length}
              height={innerH}
              fill="transparent"
              onMouseEnter={() => setHoverIndex(index)}
            />
            <text
              x={xAt(index)}
              y={height - 8}
              textAnchor="middle"
              className="fill-[#64748B] text-[11px]"
            >
              {label}
            </text>
          </g>
        ))}
        {hoverIndex !== null ? (
          <line
            x1={xAt(hoverIndex)}
            x2={xAt(hoverIndex)}
            y1={padding.top}
            y2={padding.top + innerH}
            stroke="#5798BF"
            strokeDasharray="4 4"
            opacity={0.5}
          />
        ) : null}
      </svg>
      {hoverIndex !== null ? (
        <div className="absolute right-4 top-4 rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs shadow-sm">
          <p className="font-semibold text-[#0F172A]">{labels[hoverIndex]}</p>
          {series.map((s) => (
            <p key={s.id} className="mt-1 text-[#475569]">
              <span className="mr-2 inline-block h-2 w-2 rounded-full" style={{ background: s.color }} />
              {s.label}: {s.values[hoverIndex] ?? 0}
            </p>
          ))}
        </div>
      ) : null}
      <div className="mt-3 flex flex-wrap gap-4 text-xs text-[#475569]">
        {series.map((s) => (
          <span key={s.id} className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
      </div>
    </div>
  );
}
