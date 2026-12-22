"use client";

import { useMemo } from "react";

export interface DispersionShot {
  index: number;
  carry: number | null;
  carrySide: number | null;
}

/**
 * Nube de dispersión 2D: eje X = desviación lateral (carrySide, metros),
 * eje Y = carry (metros). Pintada con SVG inline, sin librerías.
 * Mobile-first: scale-fits al contenedor manteniendo aspecto 4:3.
 */
export function DispersionChart({ shots }: { shots: DispersionShot[] }) {
  const valid = shots.filter(
    (s) => s.carry !== null && s.carrySide !== null
  ) as Array<{ index: number; carry: number; carrySide: number }>;

  const { viewBox, points, axes } = useMemo(() => {
    const W = 400;
    const H = 300;
    const padX = 30;
    const padY = 20;

    if (valid.length === 0) {
      return { viewBox: `0 0 ${W} ${H}`, points: [], axes: null as null | { x: number } };
    }

    const minCarry = Math.min(...valid.map((s) => s.carry));
    const maxCarry = Math.max(...valid.map((s) => s.carry));
    const sideMax = Math.max(
      5,
      ...valid.map((s) => Math.abs(s.carrySide))
    ) * 1.25;

    const carrySpan = Math.max(10, maxCarry - minCarry);
    const yMin = minCarry - carrySpan * 0.1;
    const yMax = maxCarry + carrySpan * 0.1;

    const mapX = (side: number) =>
      padX + ((side + sideMax) / (2 * sideMax)) * (W - 2 * padX);
    const mapY = (carry: number) =>
      H - padY - ((carry - yMin) / (yMax - yMin)) * (H - 2 * padY);

    const points = valid.map((s) => ({
      x: mapX(s.carrySide),
      y: mapY(s.carry),
      index: s.index,
      carry: s.carry,
      side: s.carrySide,
    }));

    return {
      viewBox: `0 0 ${W} ${H}`,
      points,
      axes: { x: mapX(0) },
    };
  }, [valid]);

  if (valid.length === 0) {
    return (
      <div className="h-40 flex items-center justify-center text-sm text-[color:var(--muted)] rounded-lg border border-dashed border-[color:var(--border)]">
        Sin datos de dispersión para este palo.
      </div>
    );
  }

  return (
    <div className="w-full">
      <svg
        viewBox={viewBox}
        className="w-full h-auto rounded-lg border border-[color:var(--border)] bg-[color:var(--surface-2)]"
        preserveAspectRatio="xMidYMid meet"
      >
        {/* Línea central (objetivo) */}
        {axes && (
          <line
            x1={axes.x}
            x2={axes.x}
            y1={10}
            y2={290}
            stroke="var(--border)"
            strokeDasharray="4 4"
          />
        )}
        {/* Puntos */}
        {points.map((p) => (
          <g key={p.index}>
            <circle
              cx={p.x}
              cy={p.y}
              r={6}
              fill="var(--accent)"
              fillOpacity={0.35}
              stroke="var(--accent)"
              strokeWidth={1.5}
            />
            <text
              x={p.x}
              y={p.y + 3}
              textAnchor="middle"
              fontSize={9}
              fill="var(--foreground)"
              fontWeight="600"
            >
              {p.index}
            </text>
          </g>
        ))}
      </svg>
      <div className="flex justify-between text-[11px] text-[color:var(--muted)] mt-1 px-1">
        <span>← Izquierda</span>
        <span>Objetivo</span>
        <span>Derecha →</span>
      </div>
    </div>
  );
}
