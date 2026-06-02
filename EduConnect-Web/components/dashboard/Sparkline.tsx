"use client";

type SparklineProps = {
  values: number[];
  color?: string;
  height?: number;
};

export default function Sparkline({
  values,
  color = "#5798BF",
  height = 36,
}: SparklineProps) {
  const width = 96;
  const max = Math.max(...values, 1);
  const points = values.map((value, index) => {
    const x = values.length <= 1 ? width / 2 : (index / (values.length - 1)) * width;
    const y = height - (value / max) * (height - 6) - 3;
    return `${x},${y}`;
  });

  const line = points.join(" ");
  const area = `${line} ${width},${height} 0,${height}`;

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="overflow-visible">
      <polygon points={area} fill={`${color}22`} />
      <polyline
        points={line}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
