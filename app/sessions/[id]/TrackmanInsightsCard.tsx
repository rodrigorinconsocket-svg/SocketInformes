import { fmtClub, fmtNum } from "@/lib/format";
import { curveInterpretation } from "@/lib/pdf/club-reference";
import type { OptimizerByClub, OptimizerResult } from "@/lib/trackman";

export interface InsightClub {
  club: string;
  shotCount: number;
  avgCurve: number | null;
  avgFaceToPath: number | null;
  shots: Array<{ curve: number | null }>;
}

export function TrackmanInsightsCard({
  clubs,
  optimizer,
}: {
  clubs: InsightClub[];
  optimizer: OptimizerByClub | null;
}) {
  return (
    <div className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-5 flex flex-col gap-5">
      <div>
        <p className="text-xs uppercase tracking-wider text-[color:var(--muted)]">
          Insights Trackman
        </p>
        <p className="text-sm text-[color:var(--muted)] mt-1">
          Patrón real de la sesión + valores ideales que calcula el Optimizer de
          Trackman (cuando el palo lo soporta).
        </p>
      </div>

      {clubs.map((c) => {
        const curves = c.shots
          .map((s) => s.curve)
          .filter((v): v is number => typeof v === "number");
        const left = curves.filter((v) => v < -1).length;
        const right = curves.filter((v) => v > 1).length;
        const straight = curves.length - left - right;
        const clubOpt = optimizer?.[c.club];
        return (
          <section key={c.club}>
            <h3 className="text-sm font-semibold mb-2">{fmtClub(c.club)}</h3>

            <div className="grid gap-2 md:grid-cols-3 mb-3">
              <PatternPill
                label="Curva media"
                value={`${fmtNum(c.avgCurve)} m`}
                sub={curveInterpretation(c.avgCurve)}
              />
              <PatternPill
                label="Dispersión"
                value={`${left}← · ${straight}↑ · ${right}→`}
                sub={`${curves.length} tiros con medida`}
              />
              <PatternPill
                label="Face→Path medio"
                value={`${fmtNum(c.avgFaceToPath)}°`}
                sub={
                  c.avgFaceToPath === null
                    ? "—"
                    : Math.abs(c.avgFaceToPath) < 1
                    ? "Neutro"
                    : c.avgFaceToPath > 0
                    ? "Cara abierta al path"
                    : "Cara cerrada al path"
                }
              />
            </div>

            {clubOpt && Object.keys(clubOpt).length > 0 ? (
              <div className="rounded-xl border border-[color:var(--border)] bg-[color:var(--surface-2)] overflow-hidden">
                <div className="px-3 py-2 border-b border-[color:var(--border)]">
                  <p className="text-[10px] uppercase tracking-wider text-[color:var(--muted)]">
                    Optimizer Trackman · valores ideales por trayectoria
                  </p>
                </div>
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-[color:var(--muted)] uppercase tracking-wider text-[10px]">
                      <th className="text-left px-3 py-2">Trayectoria</th>
                      <th className="text-right px-3 py-2">Carry</th>
                      <th className="text-right px-3 py-2">AoA</th>
                      <th className="text-right px-3 py-2">Launch</th>
                      <th className="text-right px-3 py-2">Spin</th>
                      <th className="text-right px-3 py-2">Spin Loft</th>
                      <th className="text-right px-3 py-2">Altura</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(["low", "medium", "high"] as const).map((t) =>
                      clubOpt[t] ? (
                        <OptimizerRow key={t} type={t} opt={clubOpt[t]!} />
                      ) : null
                    )}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs text-[color:var(--muted)]">
                Trackman no proporciona optimizer para este palo.
              </p>
            )}
          </section>
        );
      })}
    </div>
  );
}

function OptimizerRow({
  type,
  opt,
}: {
  type: "low" | "medium" | "high";
  opt: OptimizerResult;
}) {
  const label =
    type === "low" ? "Baja" : type === "medium" ? "Media" : "Alta";
  return (
    <tr className="border-t border-[color:var(--border)]">
      <td className="px-3 py-2 font-semibold">{label}</td>
      <td className="px-3 py-2 text-right">
        {opt.Carry.Value.toFixed(0)} m
        <span className="text-[color:var(--muted)] text-[10px] block">
          {opt.Carry.Lower.toFixed(0)}–{opt.Carry.Upper.toFixed(0)}
        </span>
      </td>
      <td className="px-3 py-2 text-right">
        {opt.AttackAngle.Value.toFixed(1)}°
        <span className="text-[color:var(--muted)] text-[10px] block">
          {opt.AttackAngle.Lower.toFixed(1)}–{opt.AttackAngle.Upper.toFixed(1)}
        </span>
      </td>
      <td className="px-3 py-2 text-right">
        {opt.LaunchAngle.Value.toFixed(1)}°
        <span className="text-[color:var(--muted)] text-[10px] block">
          {opt.LaunchAngle.Lower.toFixed(1)}–{opt.LaunchAngle.Upper.toFixed(1)}
        </span>
      </td>
      <td className="px-3 py-2 text-right">
        {opt.SpinRate.Value.toFixed(0)}
        <span className="text-[color:var(--muted)] text-[10px] block">
          {opt.SpinRate.Lower.toFixed(0)}–{opt.SpinRate.Upper.toFixed(0)}
        </span>
      </td>
      <td className="px-3 py-2 text-right">
        {opt.SpinLoft.Value.toFixed(1)}°
      </td>
      <td className="px-3 py-2 text-right">
        {opt.Height.Value.toFixed(0)} m
      </td>
    </tr>
  );
}

function PatternPill({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub: string;
}) {
  return (
    <div className="rounded-xl border border-[color:var(--border)] bg-[color:var(--surface-2)] p-3">
      <p className="text-[10px] uppercase tracking-wider text-[color:var(--muted)]">
        {label}
      </p>
      <p className="text-base font-semibold mt-0.5">{value}</p>
      <p className="text-[10px] text-[color:var(--muted)] mt-0.5">{sub}</p>
    </div>
  );
}
