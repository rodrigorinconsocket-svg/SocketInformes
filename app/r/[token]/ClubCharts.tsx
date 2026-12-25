"use client";

import { useEffect, useMemo, useState } from "react";
import { faceDimensionsFor } from "@/lib/pdf/club-reference";

export interface LandingShot {
  index: number;
  carry: number | null;
  total: number | null;
  carrySide: number | null;
  curve: number | null;
  clubSpeed: number | null;
  ballSpeed: number | null;
  smash: number | null;
  spin: number | null;
  launchAngle: number | null;
  attackAngle: number | null;
  clubPath: number | null;
  faceAngle: number | null;
  faceToPath: number | null;
  dynamicLoft: number | null;
  impactOffset: number | null;
  impactHeight: number | null;
  trajectory: Array<{ X: number; Y: number; Z: number }> | null;
}

export function ClubCharts({
  club,
  shots,
}: {
  club: string;
  shots: LandingShot[];
}) {
  const [selected, setSelected] = useState<number | null>(null);

  return (
    <>
      <div className="charts-row">
        <GolfDispersion
          shots={shots}
          selected={selected}
          onSelect={setSelected}
        />
        <div className="impact-card">
          <p
            style={{
              fontSize: 11,
              textTransform: "uppercase",
              letterSpacing: "0.18em",
              color: "var(--l-muted)",
              fontWeight: 600,
              marginBottom: 12,
            }}
          >
            Impacto en la cara
          </p>
          <ImpactFace
            club={club}
            shots={shots}
            selected={selected}
            onSelect={setSelected}
          />
        </div>
      </div>
      <TrajectorySide shots={shots} selected={selected} onSelect={setSelected} />
    </>
  );
}

// ---------------------------------------------------------------------------
// GolfDispersion — nube en estilo campo + hover tooltip + click para fijar
// ---------------------------------------------------------------------------

function GolfDispersion({
  shots,
  selected,
  onSelect,
}: {
  shots: LandingShot[];
  selected: number | null;
  onSelect: (idx: number | null) => void;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const valid = shots.filter(
    (s): s is LandingShot & { carry: number; carrySide: number } =>
      s.carry !== null && s.carrySide !== null
  );

  const dims = useMemo(() => {
    const W = 760;
    const H = 420;
    if (valid.length === 0) return null;
    const maxCarry = Math.max(...valid.map((s) => s.carry));
    const yTop = Math.ceil((maxCarry * 1.08) / 50) * 50;
    const sideMax =
      Math.max(10, ...valid.map((s) => Math.abs(s.carrySide))) * 1.3;
    const padY = 20;
    const roughW = 40;
    const fairX1 = roughW;
    const fairX2 = W - roughW;
    const mapX = (side: number) =>
      fairX1 + ((side + sideMax) / (2 * sideMax)) * (fairX2 - fairX1);
    const mapY = (carry: number) =>
      H - padY - (carry / yTop) * (H - 2 * padY);
    const lines: number[] = [];
    for (let d = 50; d <= yTop; d += 50) lines.push(d);
    return { W, H, yTop, mapX, mapY, lines, roughW, fairX1, fairX2, padY };
  }, [valid]);

  const active = hover ?? selected;
  const activeShot = active !== null ? valid.find((s) => s.index === active) : null;

  return (
    <div className="chart-wrap" style={{ padding: 0, position: "relative" }}>
      <div
        style={{
          padding: "20px 20px 0",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
        }}
      >
        <p
          style={{
            fontSize: 11,
            textTransform: "uppercase",
            letterSpacing: "0.18em",
            color: "var(--l-muted)",
            fontWeight: 600,
            margin: 0,
          }}
        >
          Dispersión
        </p>
        <span style={{ fontSize: 11, color: "var(--l-muted)" }}>
          Pasa el cursor sobre un tiro
        </span>
      </div>

      {dims ? (
        <>
          <svg
            viewBox={`0 0 ${dims.W} ${dims.H}`}
            style={{ width: "100%", height: "auto", display: "block" }}
          >
            {/* Rough */}
            <rect x={0} y={0} width={dims.roughW} height={dims.H} fill="#c4a46b" />
            <rect
              x={dims.W - dims.roughW}
              y={0}
              width={dims.roughW}
              height={dims.H}
              fill="#c4a46b"
            />
            {/* Fairway */}
            <rect
              x={dims.fairX1}
              y={0}
              width={dims.fairX2 - dims.fairX1}
              height={dims.H}
              fill="#8fb16a"
            />
            {/* bandas sutiles */}
            {Array.from({ length: 24 }).map((_, i) => (
              <rect
                key={i}
                x={dims.fairX1}
                y={(i * dims.H) / 24}
                width={dims.fairX2 - dims.fairX1}
                height={dims.H / 48}
                fill="#5f8544"
                opacity={0.1}
              />
            ))}
            {/* Líneas distancia */}
            {dims.lines.map((d) => (
              <g key={d}>
                <line
                  x1={dims.fairX1}
                  x2={dims.fairX2}
                  y1={dims.mapY(d)}
                  y2={dims.mapY(d)}
                  stroke="#ffffff"
                  strokeOpacity={0.55}
                  strokeWidth={0.5}
                />
                <text
                  x={dims.fairX1 + 6}
                  y={dims.mapY(d) - 4}
                  fontSize={10}
                  fill="#ffffff"
                  fontWeight={700}
                >
                  {d}m
                </text>
                <text
                  x={dims.fairX2 - 6}
                  y={dims.mapY(d) - 4}
                  fontSize={10}
                  fill="#ffffff"
                  textAnchor="end"
                  fontWeight={700}
                >
                  {d}m
                </text>
              </g>
            ))}
            {/* Línea objetivo */}
            <line
              x1={dims.mapX(0)}
              x2={dims.mapX(0)}
              y1={dims.padY}
              y2={dims.H - dims.padY}
              stroke="#ffffff"
              strokeDasharray="5 5"
              strokeWidth={1}
            />
            {/* Tee */}
            <polygon
              points={`${dims.mapX(0) - 5},${dims.H - dims.padY} ${dims.mapX(0) + 5},${dims.H - dims.padY} ${dims.mapX(0)},${dims.H - dims.padY + 8}`}
              fill="#3a2a1a"
            />
            {/* Puntos */}
            {valid.map((s) => {
              const isActive = s.index === active;
              const r = isActive ? 15 : 11;
              return (
                <g
                  key={s.index}
                  style={{ cursor: "pointer" }}
                  onMouseEnter={() => setHover(s.index)}
                  onMouseLeave={() => setHover(null)}
                  onClick={() =>
                    onSelect(selected === s.index ? null : s.index)
                  }
                >
                  <circle
                    cx={dims.mapX(s.carrySide)}
                    cy={dims.mapY(s.carry)}
                    r={r + 3}
                    fill="#ffffff"
                    fillOpacity={isActive ? 0.9 : 0}
                  />
                  <circle
                    cx={dims.mapX(s.carrySide)}
                    cy={dims.mapY(s.carry)}
                    r={r}
                    fill="#ffffff"
                    stroke={isActive ? "#10b981" : "#0d6b3a"}
                    strokeWidth={isActive ? 3 : 1.5}
                  />
                  <text
                    x={dims.mapX(s.carrySide)}
                    y={dims.mapY(s.carry) + 4}
                    textAnchor="middle"
                    fontSize={isActive ? 13 : 11}
                    fontWeight={700}
                    fill="#053d20"
                    style={{ pointerEvents: "none" }}
                  >
                    {s.index}
                  </text>
                </g>
              );
            })}
          </svg>
          {activeShot && <ShotTooltip shot={activeShot} />}
        </>
      ) : (
        <div style={{ padding: 60, textAlign: "center", color: "var(--l-muted)" }}>
          Sin datos de dispersión para este palo.
        </div>
      )}
    </div>
  );
}

function ShotTooltip({ shot }: { shot: LandingShot }) {
  return (
    <div
      style={{
        position: "absolute",
        top: 20,
        right: 20,
        background: "rgba(5, 61, 32, 0.95)",
        color: "#ecfdf5",
        padding: "12px 16px",
        borderRadius: 14,
        fontSize: 12,
        minWidth: 190,
        boxShadow: "0 10px 30px rgba(0,0,0,0.2)",
      }}
    >
      <div
        style={{
          fontFamily: "var(--font-serif), Georgia, serif",
          fontSize: 22,
          color: "#d9f99d",
          marginBottom: 6,
        }}
      >
        Tiro #{shot.index}
      </div>
      <TooltipRow
        label="Carry"
        value={shot.carry !== null ? `${shot.carry.toFixed(1)} m` : "—"}
      />
      <TooltipRow
        label="Total"
        value={shot.total !== null ? `${shot.total.toFixed(1)} m` : "—"}
      />
      <TooltipRow
        label="Curva"
        value={shot.curve !== null ? `${shot.curve.toFixed(1)} m` : "—"}
      />
      <TooltipRow
        label="Club Speed"
        value={
          shot.clubSpeed !== null ? `${shot.clubSpeed.toFixed(1)} mph` : "—"
        }
      />
      <TooltipRow
        label="Smash"
        value={shot.smash !== null ? shot.smash.toFixed(2) : "—"}
      />
      <TooltipRow
        label="Face→Path"
        value={
          shot.faceToPath !== null ? `${shot.faceToPath.toFixed(1)}°` : "—"
        }
      />
    </div>
  );
}

function TooltipRow({ label, value }: { label: string; value: string }) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        padding: "2px 0",
      }}
    >
      <span style={{ opacity: 0.7 }}>{label}</span>
      <span style={{ fontWeight: 700 }}>{value}</span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// ImpactFace — pequeña, interactiva
// ---------------------------------------------------------------------------

function ImpactFace({
  club,
  shots,
  selected,
  onSelect,
}: {
  club: string;
  shots: LandingShot[];
  selected: number | null;
  onSelect: (i: number | null) => void;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const dims = faceDimensionsFor(club);
  const W = 260;
  const H = 180;
  const padX = 30;
  const padY = 24;
  const faceW = W - 2 * padX;
  const faceH = H - 2 * padY;

  const valid = shots.filter(
    (s) =>
      typeof s.impactOffset === "number" &&
      typeof s.impactHeight === "number"
  );
  if (valid.length === 0) {
    return (
      <div
        style={{
          height: H,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "var(--l-muted)",
          fontSize: 12,
        }}
      >
        Sin datos de impacto
      </div>
    );
  }

  const active = hover ?? selected;
  const mapX = (offsetM: number) =>
    padX + ((offsetM * 1000 + dims.widthMm / 2) / dims.widthMm) * faceW;
  const mapY = (heightM: number) =>
    H - padY - ((heightM * 1000 + dims.heightMm / 2) / dims.heightMm) * faceH;

  const centered = valid.filter(
    (s) =>
      Math.abs(s.impactOffset ?? 0) * 1000 < 8 &&
      Math.abs(s.impactHeight ?? 0) * 1000 < 8
  ).length;
  const pct = Math.round((centered / valid.length) * 100);

  return (
    <>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        style={{ width: "100%", height: "auto", display: "block" }}
      >
        <rect
          x={padX}
          y={padY}
          width={faceW}
          height={faceH}
          fill="#eef2f6"
          stroke="#9ca3af"
          rx={8}
        />
        {[0.2, 0.4, 0.6, 0.8].map((t) => (
          <line
            key={t}
            x1={padX}
            x2={padX + faceW}
            y1={padY + t * faceH}
            y2={padY + t * faceH}
            stroke="#9ca3af"
            strokeWidth={0.3}
          />
        ))}
        <line
          x1={padX + faceW / 2 - 8}
          x2={padX + faceW / 2 + 8}
          y1={padY + faceH / 2}
          y2={padY + faceH / 2}
          stroke="#6b7280"
          strokeWidth={0.8}
        />
        <line
          x1={padX + faceW / 2}
          x2={padX + faceW / 2}
          y1={padY + faceH / 2 - 8}
          y2={padY + faceH / 2 + 8}
          stroke="#6b7280"
          strokeWidth={0.8}
        />
        {valid.map((s) => {
          const off = s.impactOffset ?? 0;
          const hgt = s.impactHeight ?? 0;
          const dist = Math.sqrt(off * off + hgt * hgt) * 1000;
          const color =
            dist < 8 ? "#10b981" : dist < 15 ? "#f59e0b" : "#ef4444";
          const r = active === s.index ? 7 : 4;
          return (
            <circle
              key={s.index}
              cx={mapX(off)}
              cy={mapY(hgt)}
              r={r}
              fill={color}
              fillOpacity={active === s.index ? 1 : 0.8}
              stroke={active === s.index ? "#052e1a" : "none"}
              strokeWidth={1.5}
              style={{ cursor: "pointer" }}
              onMouseEnter={() => setHover(s.index)}
              onMouseLeave={() => setHover(null)}
              onClick={() => onSelect(selected === s.index ? null : s.index)}
            />
          );
        })}
        <text x={padX + faceW / 2} y={14} fontSize={9} textAnchor="middle" fill="#6b7280">
          TALÓN ← cara del palo → PUNTA
        </text>
      </svg>
      <p
        style={{
          marginTop: 10,
          fontSize: 13,
          color: "var(--l-fg)",
        }}
      >
        Impactos centrados:{" "}
        <strong>
          {centered}/{valid.length} ({pct}%)
        </strong>
      </p>
      <p style={{ marginTop: 4, fontSize: 11, color: "var(--l-muted)" }}>
        Verde &lt;8 mm · Ámbar &lt;15 mm · Rojo &gt;15 mm
      </p>
    </>
  );
}

// ---------------------------------------------------------------------------
// TrajectorySide — vista lateral con animación
// ---------------------------------------------------------------------------

function TrajectorySide({
  shots,
  selected,
  onSelect,
}: {
  shots: LandingShot[];
  selected: number | null;
  onSelect: (i: number | null) => void;
}) {
  const [autoShot, setAutoShot] = useState<number | null>(null);
  const [animKey, setAnimKey] = useState(0);
  const withTraj = shots.filter(
    (s) => s.trajectory && s.trajectory.length > 2
  );
  const picked = selected ?? autoShot ?? withTraj[0]?.index ?? null;

  useEffect(() => {
    if (!autoShot && withTraj.length > 0) setAutoShot(withTraj[0].index);
  }, [autoShot, withTraj]);

  // retrigger animation when picked changes
  useEffect(() => {
    setAnimKey((k) => k + 1);
  }, [picked]);

  if (withTraj.length === 0) return null;

  const maxX = Math.max(
    ...withTraj.flatMap((s) => s.trajectory!.map((p) => p.X))
  );
  const maxY = Math.max(
    10,
    ...withTraj.flatMap((s) => s.trajectory!.map((p) => p.Y))
  ) * 1.1;

  const W = 760;
  const H = 280;
  const padL = 40;
  const padR = 20;
  const padT = 20;
  const padB = 40;
  const mapX = (x: number) =>
    padL + (x / maxX) * (W - padL - padR);
  const mapY = (y: number) =>
    H - padB - (y / maxY) * (H - padT - padB);

  function pathFor(points: Array<{ X: number; Y: number }>) {
    return points
      .map(
        (p, i) => `${i === 0 ? "M" : "L"}${mapX(p.X).toFixed(1)},${mapY(p.Y).toFixed(1)}`
      )
      .join(" ");
  }

  const activeShot = withTraj.find((s) => s.index === picked);
  const activePath = activeShot ? pathFor(activeShot.trajectory!) : "";

  return (
    <div className="chart-wrap" style={{ marginTop: 16, padding: 0 }}>
      <div
        style={{
          padding: "20px 20px 10px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
          flexWrap: "wrap",
          gap: 8,
        }}
      >
        <p
          style={{
            fontSize: 11,
            textTransform: "uppercase",
            letterSpacing: "0.18em",
            color: "var(--l-muted)",
            fontWeight: 600,
            margin: 0,
          }}
        >
          Trayectoria lateral
        </p>
        <div
          style={{
            display: "flex",
            gap: 4,
            flexWrap: "wrap",
            fontSize: 11,
          }}
        >
          {withTraj.map((s) => (
            <button
              key={s.index}
              type="button"
              onClick={() => onSelect(s.index)}
              style={{
                padding: "4px 10px",
                borderRadius: 999,
                border: "1px solid var(--l-border)",
                background: picked === s.index ? "var(--l-emerald)" : "transparent",
                color: picked === s.index ? "#052e1a" : "var(--l-muted)",
                cursor: "pointer",
                fontWeight: 600,
              }}
            >
              #{s.index}
            </button>
          ))}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        style={{ width: "100%", height: "auto", display: "block" }}
      >
        {/* suelo */}
        <line
          x1={padL}
          x2={W - padR}
          y1={mapY(0)}
          y2={mapY(0)}
          stroke="#86b16a"
          strokeWidth={2}
        />
        <rect
          x={padL}
          y={mapY(0)}
          width={W - padL - padR}
          height={H - mapY(0)}
          fill="#8fb16a"
          fillOpacity={0.35}
        />
        {/* marcas de distancia cada 50m */}
        {Array.from({ length: Math.floor(maxX / 50) + 1 }).map((_, i) => {
          const d = i * 50;
          if (d === 0) return null;
          return (
            <g key={d}>
              <line
                x1={mapX(d)}
                x2={mapX(d)}
                y1={padT}
                y2={mapY(0)}
                stroke="#0d6b3a"
                strokeOpacity={0.08}
              />
              <text
                x={mapX(d)}
                y={H - 14}
                fontSize={10}
                textAnchor="middle"
                fill="#5b6b63"
              >
                {d}m
              </text>
            </g>
          );
        })}
        {/* altura eje */}
        {[5, 10, 15, 20, 25].map((h) =>
          h <= maxY ? (
            <g key={h}>
              <line
                x1={padL}
                x2={W - padR}
                y1={mapY(h)}
                y2={mapY(h)}
                stroke="#0d6b3a"
                strokeOpacity={0.06}
                strokeDasharray="3 4"
              />
              <text
                x={padL - 6}
                y={mapY(h) + 3}
                fontSize={9}
                textAnchor="end"
                fill="#5b6b63"
              >
                {h}m
              </text>
            </g>
          ) : null
        )}
        {/* trayectorias secundarias */}
        {withTraj
          .filter((s) => s.index !== picked)
          .map((s) => (
            <path
              key={s.index}
              d={pathFor(s.trajectory!)}
              fill="none"
              stroke="#0d6b3a"
              strokeOpacity={0.12}
              strokeWidth={2}
            />
          ))}
        {/* trayectoria activa animada */}
        {activeShot && (
          <TrajectoryAnimated key={animKey} path={activePath} />
        )}
      </svg>

      {activeShot && (
        <div
          style={{
            padding: "0 20px 20px",
            display: "grid",
            gap: 10,
            gridTemplateColumns: "repeat(4, 1fr)",
            fontSize: 12,
          }}
        >
          <MiniKV label="Apogeo" value={
            activeShot.trajectory
              ? `${Math.max(...activeShot.trajectory.map((p) => p.Y)).toFixed(1)} m`
              : "—"
          } />
          <MiniKV label="Carry" value={activeShot.carry !== null ? `${activeShot.carry.toFixed(1)} m` : "—"} />
          <MiniKV label="Launch" value={activeShot.launchAngle !== null ? `${activeShot.launchAngle.toFixed(1)}°` : "—"} />
          <MiniKV label="AoA" value={activeShot.attackAngle !== null ? `${activeShot.attackAngle.toFixed(1)}°` : "—"} />
        </div>
      )}
    </div>
  );
}

function TrajectoryAnimated({ path }: { path: string }) {
  // Usamos stroke-dasharray trick: la línea se dibuja progresivamente
  // y una bola pequeña viaja por la ruta con animation-delay escalonado.
  return (
    <g>
      <path
        d={path}
        fill="none"
        stroke="#10b981"
        strokeWidth={3}
        strokeLinecap="round"
        strokeDasharray="2000"
        strokeDashoffset="2000"
      >
        <animate
          attributeName="stroke-dashoffset"
          from="2000"
          to="0"
          dur="1.4s"
          fill="freeze"
          calcMode="spline"
          keySplines="0.2 0.8 0.2 1"
        />
      </path>
      <circle r={6} fill="#ffffff" stroke="#10b981" strokeWidth={2}>
        <animateMotion dur="1.4s" fill="freeze" path={path} />
      </circle>
    </g>
  );
}

function MiniKV({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div
        style={{
          fontSize: 10,
          textTransform: "uppercase",
          letterSpacing: "0.12em",
          color: "var(--l-muted)",
          fontWeight: 600,
        }}
      >
        {label}
      </div>
      <div
        style={{
          fontFamily: "var(--font-serif), Georgia, serif",
          fontSize: 22,
          color: "var(--l-green-deep)",
        }}
      >
        {value}
      </div>
    </div>
  );
}
