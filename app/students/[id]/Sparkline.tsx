"use client";

import { useMemo } from "react";

export interface SparkPoint {
  x: number; // index 0..n-1 (sesion order)
  y: number | null;
  date?: string;
}

/**
 * Sparkline minimalista en SVG inline. Ignora puntos null.
 * Width/height fluidos, 160x40 por defecto.
 */
export function Sparkline({
  points,
  width = 160,
  height = 40,
  color = "var(--accent)",
  showDots = true,
}: {
  points: SparkPoint[];
  width?: number;
  height?: number;
  color?: string;
  showDots?: boolean;
}) {
  const { path, dots, min, max } = useMemo(() => {
    const valid = points.filter((p): p is SparkPoint & { y: number } => p.y !== null);
    if (valid.length === 0) {
      return { path: "", dots: [] as Array<{ cx: number; cy: number }>, min: 0, max: 0 };
    }
    const ys = valid.map((p) => p.y);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const padX = 2;
    const padY = 4;
    const spanX = Math.max(1, (points.length - 1) || 1);
    const spanY = Math.max(0.001, maxY - minY);

    const toX = (i: number) => padX + (i / spanX) * (width - 2 * padX);
    const toY = (y: number) =>
      height - padY - ((y - minY) / spanY) * (height - 2 * padY);

    const dots = valid.map((p) => ({ cx: toX(p.x), cy: toY(p.y) }));
    const path = dots
      .map((d, i) => `${i === 0 ? "M" : "L"}${d.cx.toFixed(1)},${d.cy.toFixed(1)}`)
      .join(" ");

    return { path, dots, min: minY, max: maxY };
  }, [points, width, height]);

  if (!path) {
    return (
      <div
        className="flex items-center justify-center text-[10px] text-[color:var(--muted)]"
        style={{ width, height }}
      >
        —
      </div>
    );
  }

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width="100%"
      height={height}
      preserveAspectRatio="none"
      className="block"
    >
      <path d={path} stroke={color} strokeWidth={1.5} fill="none" />
      {showDots &&
        dots.map((d, i) => (
          <circle
            key={i}
            cx={d.cx}
            cy={d.cy}
            r={1.8}
            fill={color}
          />
        ))}
      {dots.length > 0 && (
        <circle
          cx={dots[dots.length - 1].cx}
          cy={dots[dots.length - 1].cy}
          r={2.6}
          fill={color}
        />
      )}
      <title>
        min {min.toFixed(1)} · max {max.toFixed(1)}
      </title>
    </svg>
  );
}
