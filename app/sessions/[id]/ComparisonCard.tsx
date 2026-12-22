import { fmtClub, fmtDate, fmtNum } from "@/lib/format";
import {
  getPreviousSessionForSameStudent,
  clubDeltaRows,
  type ClubMetrics,
} from "@/lib/comparison";

export async function ComparisonCard({
  sessionId,
  currentClubs,
}: {
  sessionId: string;
  currentClubs: ClubMetrics[];
}) {
  const previous = await getPreviousSessionForSameStudent(sessionId);
  if (!previous) {
    return (
      <div className="rounded-2xl border border-dashed border-[color:var(--border)] bg-[color:var(--surface)] p-5 text-sm text-[color:var(--muted)]">
        Esta es la primera sesión del alumno, aún no hay comparativa.
      </div>
    );
  }

  const prevByClub = new Map(previous.clubs.map((c) => [c.club, c]));
  const clubsInBoth = currentClubs.filter((c) => prevByClub.has(c.club));

  if (clubsInBoth.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-[color:var(--border)] bg-[color:var(--surface)] p-5 text-sm text-[color:var(--muted)]">
        La sesión anterior (#{previous.sessionNumber} ·{" "}
        {fmtDate(previous.sessionDate)}) no trabajó ninguno de los palos de
        hoy. No hay comparativa posible aún.
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-5">
      <div className="flex items-baseline justify-between mb-3 gap-3 flex-wrap">
        <p className="text-xs uppercase tracking-wider text-[color:var(--muted)]">
          Comparativa con sesión #{previous.sessionNumber}
        </p>
        <p className="text-xs text-[color:var(--muted)]">
          {fmtDate(previous.sessionDate)}
        </p>
      </div>

      <div className="flex flex-col gap-4">
        {clubsInBoth.map((cur) => {
          const prev = prevByClub.get(cur.club)!;
          const rows = clubDeltaRows(cur, prev);
          return (
            <div key={cur.club}>
              <p className="text-sm font-semibold mb-2">
                {fmtClub(cur.club)}
              </p>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {rows.map((r) => (
                  <DeltaCell key={r.label} row={r} />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function DeltaCell({
  row,
}: {
  row: {
    label: string;
    current: number | null;
    previous: number | null;
    delta: number | null;
    directionGood: "up" | "down" | null;
    unit?: string;
    digits?: number;
  };
}) {
  const unit = row.unit ? ` ${row.unit}` : "";
  const digits = row.digits ?? 1;
  const deltaColor =
    row.delta === null || row.directionGood === null
      ? "text-[color:var(--muted)]"
      : row.directionGood === "up"
      ? row.delta > 0
        ? "text-emerald-400"
        : row.delta < 0
        ? "text-red-400"
        : "text-[color:var(--muted)]"
      : row.delta < 0
      ? "text-emerald-400"
      : row.delta > 0
      ? "text-red-400"
      : "text-[color:var(--muted)]";
  const arrow =
    row.delta === null
      ? ""
      : row.delta > 0
      ? "↑ "
      : row.delta < 0
      ? "↓ "
      : "→ ";
  return (
    <div className="rounded-lg border border-[color:var(--border)] bg-[color:var(--surface-2)] p-2">
      <p className="text-[10px] uppercase tracking-wider text-[color:var(--muted)]">
        {row.label}
      </p>
      <p className="text-sm font-semibold mt-0.5">
        {fmtNum(row.current, digits)}
        {unit}
      </p>
      <p className={`text-xs mt-0.5 ${deltaColor}`}>
        {row.delta === null
          ? "—"
          : `${arrow}${Math.abs(row.delta).toFixed(digits)}${unit} vs anterior`}
      </p>
    </div>
  );
}
