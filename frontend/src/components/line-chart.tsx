'use client';

import { useId } from 'react';

export interface LinePoint {
  label: string;
  value: number;
}

/**
 * Lightweight dependency-free SVG area/line chart used on the admin dashboard,
 * matching the green "Daily orders" trend line in the design.
 */
export function LineChart({
  data,
  height = 180,
  className,
}: {
  data: LinePoint[];
  height?: number;
  className?: string;
}) {
  const gradientId = useId();
  const width = 600;
  const pad = 12;

  if (data.length === 0) {
    return (
      <div
        className="flex items-center justify-center text-sm text-muted-foreground"
        style={{ height }}
      >
        No order data yet.
      </div>
    );
  }

  const max = Math.max(1, ...data.map((d) => d.value));
  const stepX = data.length > 1 ? (width - pad * 2) / (data.length - 1) : 0;
  const scaleY = (v: number) => height - pad - (v / max) * (height - pad * 2);

  const points = data.map((d, i) => ({
    x: pad + i * stepX,
    y: scaleY(d.value),
  }));

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${height - pad} ` +
    `L ${points[0].x.toFixed(1)} ${height - pad} Z`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className={className}
      style={{ width: '100%', height }}
      role="img"
      aria-label="Daily orders trend"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="hsl(142 71% 45%)" stopOpacity="0.35" />
          <stop offset="100%" stopColor="hsl(142 71% 45%)" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* horizontal gridlines */}
      {[0.25, 0.5, 0.75].map((g) => (
        <line
          key={g}
          x1={pad}
          x2={width - pad}
          y1={pad + g * (height - pad * 2)}
          y2={pad + g * (height - pad * 2)}
          stroke="currentColor"
          strokeOpacity={0.08}
          strokeWidth={1}
        />
      ))}

      <path d={areaPath} fill={`url(#${gradientId})`} />
      <path
        d={linePath}
        fill="none"
        stroke="hsl(142 71% 38%)"
        strokeWidth={2.5}
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
      {points.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={2.5} fill="hsl(142 71% 38%)" />
      ))}
    </svg>
  );
}
