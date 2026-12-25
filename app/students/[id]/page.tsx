import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, desc, eq, max, sql } from "drizzle-orm";
import { db } from "@/db/client";
import {
  students as studentsTable,
  sessions as sessionsTable,
  sessionClubs as sessionClubsTable,
  shots as shotsTable,
  sessionPdfs as sessionPdfsTable,
  sessionViews as sessionViewsTable,
  wrappedReports as wrappedReportsTable,
} from "@/db/schema";
import { fmtClub, fmtDate, fmtNum } from "@/lib/format";
import { Sparkline } from "./Sparkline";
import { WrappedSection } from "./WrappedSection";

export const dynamic = "force-dynamic";

async function getStudent(id: string) {
  const [row] = await db
    .select()
    .from(studentsTable)
    .where(eq(studentsTable.id, id))
    .limit(1);
  return row ?? null;
}

async function getTotals(studentId: string) {
  const [row] = await db
    .select({
      sessionCount: sql<number>`count(distinct ${sessionsTable.id})::int`,
      shotCount: sql<number>`count(${shotsTable.id})::int`,
      firstDate: sql<string | null>`min(${sessionsTable.sessionDate})`,
      lastDate: sql<string | null>`max(${sessionsTable.sessionDate})`,
    })
    .from(sessionsTable)
    .leftJoin(shotsTable, eq(shotsTable.sessionId, sessionsTable.id))
    .where(eq(sessionsTable.studentId, studentId));
  return row;
}

async function getPRs(studentId: string) {
  return db
    .select({
      club: shotsTable.club,
      bestCarry: max(shotsTable.carry),
      bestTotal: max(shotsTable.total),
      bestSmash: max(shotsTable.smash),
      bestBallSpeed: max(shotsTable.ballSpeed),
      bestClubSpeed: max(shotsTable.clubSpeed),
    })
    .from(shotsTable)
    .innerJoin(sessionsTable, eq(sessionsTable.id, shotsTable.sessionId))
    .where(eq(sessionsTable.studentId, studentId))
    .groupBy(shotsTable.club);
}

async function getDistribution(studentId: string) {
  return db
    .select({
      club: shotsTable.club,
      count: sql<number>`count(${shotsTable.id})::int`,
    })
    .from(shotsTable)
    .innerJoin(sessionsTable, eq(sessionsTable.id, shotsTable.sessionId))
    .where(eq(sessionsTable.studentId, studentId))
    .groupBy(shotsTable.club)
    .orderBy(desc(sql`count(${shotsTable.id})`));
}

async function getEvolution(studentId: string) {
  return db
    .select({
      club: sessionClubsTable.club,
      sessionDate: sessionsTable.sessionDate,
      avgCarry: sessionClubsTable.avgCarry,
      avgSmash: sessionClubsTable.avgSmash,
    })
    .from(sessionClubsTable)
    .innerJoin(
      sessionsTable,
      eq(sessionsTable.id, sessionClubsTable.sessionId)
    )
    .where(eq(sessionsTable.studentId, studentId))
    .orderBy(asc(sessionsTable.sessionDate));
}

async function getPdfTotals(studentId: string) {
  const rows = await db
    .select({
      action: sessionPdfsTable.action,
      count: sql<number>`count(${sessionPdfsTable.id})::int`,
    })
    .from(sessionPdfsTable)
    .where(eq(sessionPdfsTable.studentId, studentId))
    .groupBy(sessionPdfsTable.action);
  const totals = { email: 0, drive: 0, download: 0, total: 0 };
  for (const r of rows) {
    const k = r.action as "email" | "drive" | "download";
    totals[k] = r.count;
    totals.total += r.count;
  }
  return totals;
}

async function getEngagement(studentId: string) {
  const [row] = await db
    .select({
      landingViews: sql<number>`count(*) filter (where ${sessionViewsTable.source} = 'landing')::int`,
      lastView: sql<string | null>`max(${sessionViewsTable.viewedAt})`,
    })
    .from(sessionViewsTable)
    .where(eq(sessionViewsTable.studentId, studentId));
  return {
    landingViews: row?.landingViews ?? 0,
    lastView: row?.lastView ?? null,
  };
}

async function getWrappeds(studentId: string) {
  return db
    .select({
      id: wrappedReportsTable.id,
      periodType: wrappedReportsTable.periodType,
      periodKey: wrappedReportsTable.periodKey,
      title: wrappedReportsTable.title,
      publicToken: wrappedReportsTable.publicToken,
      periodStart: wrappedReportsTable.periodStart,
      periodEnd: wrappedReportsTable.periodEnd,
      status: wrappedReportsTable.status,
      publishedAt: wrappedReportsTable.publishedAt,
      videoPath: wrappedReportsTable.videoPath,
      videoRenderedAt: wrappedReportsTable.videoRenderedAt,
      updatedAt: wrappedReportsTable.updatedAt,
    })
    .from(wrappedReportsTable)
    .where(eq(wrappedReportsTable.studentId, studentId))
    .orderBy(desc(wrappedReportsTable.periodStart));
}

async function getHistory(studentId: string) {
  return db
    .select({
      id: sessionsTable.id,
      number: sessionsTable.sessionNumber,
      date: sessionsTable.sessionDate,
      focus: sessionsTable.focus,
      status: sessionsTable.status,
    })
    .from(sessionsTable)
    .where(eq(sessionsTable.studentId, studentId))
    .orderBy(desc(sessionsTable.sessionDate), desc(sessionsTable.createdAt));
}

export default async function StudentProfilePage({
  params,
}: PageProps<"/students/[id]">) {
  const { id } = await params;
  const student = await getStudent(id);
  if (!student) notFound();

  const [totals, pdfTotals, engagement, prs, distribution, evolution, wrappeds, history] =
    await Promise.all([
      getTotals(id),
      getPdfTotals(id),
      getEngagement(id),
      getPRs(id),
      getDistribution(id),
      getEvolution(id),
      getWrappeds(id),
      getHistory(id),
    ]);

  const totalShots = distribution.reduce((a, d) => a + d.count, 0);

  // evolución por palo: {club -> [{x, y, date}, ...]}
  const evolutionByClub = evolution.reduce<
    Record<string, Array<{ x: number; y: number | null; date: string }>>
  >((acc, row) => {
    const arr = acc[row.club] ?? (acc[row.club] = []);
    arr.push({
      x: arr.length,
      y: row.avgCarry,
      date: row.sessionDate,
    });
    return acc;
  }, {});

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-4">
        <div className="flex items-start gap-4">
          <div className="h-16 w-16 rounded-full bg-[color:var(--surface-2)] border border-[color:var(--border)] flex items-center justify-center text-lg font-semibold text-[color:var(--muted)] shrink-0">
            {initials(student.firstName, student.lastName)}
          </div>
          <div className="flex-1">
            <h1 className="text-3xl md:text-4xl font-semibold">
              {student.firstName}{" "}
              {student.lastName !== "—" ? student.lastName : ""}
            </h1>
            <p className="text-sm text-[color:var(--muted)] mt-1">
              {student.hcp !== null && student.hcp !== undefined
                ? `HCP ${student.hcp}`
                : "Sin HCP"}
              {student.level ? ` · ${student.level}` : ""}
              {student.email ? ` · ${student.email}` : ""}
              {student.phone ? ` · ${student.phone}` : ""}
            </p>
            {student.objective && (
              <p className="text-sm mt-2 max-w-2xl">
                <span className="text-[color:var(--muted)]">Objetivo: </span>
                {student.objective}
              </p>
            )}
          </div>
          <Link
            href={`/students/${id}/edit`}
            className="rounded-full border border-[color:var(--border)] px-4 py-2 text-sm hover:border-[color:var(--accent)] hover:text-[color:var(--accent)] transition"
          >
            Editar
          </Link>
        </div>
      </header>

      <section className="grid gap-3 grid-cols-2 md:grid-cols-4">
        <StatTile label="Sesiones" value={String(totals?.sessionCount ?? 0)} />
        <StatTile label="Tiros totales" value={String(totals?.shotCount ?? 0)} />
        <StatTile
          label="Primera sesión"
          value={fmtDate(totals?.firstDate ?? null)}
        />
        <StatTile
          label="Última sesión"
          value={fmtDate(totals?.lastDate ?? null)}
        />
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-3">Informes generados</h2>
        <div className="grid gap-3 grid-cols-3">
          <StatTile
            label="Total"
            value={String(pdfTotals.total)}
          />
          <StatTile
            label="Por email"
            value={String(pdfTotals.email)}
          />
          <StatTile
            label="En Drive"
            value={String(pdfTotals.drive)}
          />
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-3">Wrapped del alumno</h2>
        <WrappedSection
          studentId={id}
          studentEmail={student.email ?? null}
          wrappeds={wrappeds}
        />
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-3">Engagement</h2>
        <div className="grid gap-3 grid-cols-2">
          <StatTile
            label="Vistas de landings"
            value={String(engagement.landingViews)}
          />
          <StatTile
            label="Última vez que la abrió"
            value={fmtDate(engagement.lastView)}
          />
        </div>
      </section>

      {prs.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold mb-3">Récords personales</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {prs.map((pr) => (
              <div
                key={pr.club}
                className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-5"
              >
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold">{fmtClub(pr.club)}</h3>
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <PrItem label="Mejor carry" value={`${fmtNum(pr.bestCarry)} m`} />
                  <PrItem label="Mejor total" value={`${fmtNum(pr.bestTotal)} m`} />
                  <PrItem label="Mejor smash" value={fmtNum(pr.bestSmash, 2)} />
                  <PrItem
                    label="Ball speed máx"
                    value={`${fmtNum(pr.bestBallSpeed)} mph`}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {Object.keys(evolutionByClub).length > 0 && (
        <section>
          <h2 className="text-lg font-semibold mb-3">
            Evolución del carry medio
          </h2>
          <div className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-5 flex flex-col gap-4">
            {Object.entries(evolutionByClub).map(([club, pts]) => {
              const firstVal = pts.find((p) => p.y !== null)?.y ?? null;
              const lastVal = [...pts].reverse().find((p) => p.y !== null)?.y ?? null;
              const delta =
                firstVal !== null && lastVal !== null ? lastVal - firstVal : null;
              return (
                <div
                  key={club}
                  className="flex items-center gap-4"
                >
                  <div className="w-20 shrink-0">
                    <p className="text-sm font-medium">{fmtClub(club)}</p>
                    <p className="text-xs text-[color:var(--muted)]">
                      {pts.length} {pts.length === 1 ? "sesión" : "ses."}
                    </p>
                  </div>
                  <div className="flex-1 min-w-0">
                    <Sparkline points={pts} height={36} />
                  </div>
                  <div className="w-24 text-right shrink-0">
                    <p className="text-sm font-semibold">
                      {fmtNum(lastVal)} m
                    </p>
                    {delta !== null && (
                      <p
                        className={`text-xs ${
                          delta > 0
                            ? "text-emerald-400"
                            : delta < 0
                            ? "text-red-400"
                            : "text-[color:var(--muted)]"
                        }`}
                      >
                        {delta > 0 ? "+" : ""}
                        {fmtNum(delta)} m
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {distribution.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold mb-3">Palos trabajados</h2>
          <div className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-5 flex flex-col gap-3">
            {distribution.map((d) => {
              const pct =
                totalShots > 0 ? Math.round((d.count / totalShots) * 100) : 0;
              return (
                <div key={d.club} className="flex items-center gap-3">
                  <span className="w-24 text-sm shrink-0">
                    {fmtClub(d.club)}
                  </span>
                  <div className="flex-1 h-2 rounded-full bg-[color:var(--surface-2)] overflow-hidden">
                    <div
                      className="h-full bg-[color:var(--accent)]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-20 text-right text-sm text-[color:var(--muted)]">
                    {d.count} · {pct}%
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {student.privateNotes && (
        <section>
          <h2 className="text-lg font-semibold mb-3">Notas privadas</h2>
          <div className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-5 text-sm whitespace-pre-wrap">
            {student.privateNotes}
          </div>
        </section>
      )}

      <section>
        <h2 className="text-lg font-semibold mb-3">Historial de sesiones</h2>
        {history.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[color:var(--border)] bg-[color:var(--surface)] p-8 text-center text-[color:var(--muted)]">
            Aún no hay sesiones registradas para este alumno.
          </div>
        ) : (
          <ul className="flex flex-col gap-2">
            {history.map((s) => (
              <li key={s.id}>
                <Link
                  href={`/sessions/${s.id}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[color:var(--border)] bg-[color:var(--surface)] px-4 py-3 hover:border-[color:var(--accent)] transition"
                >
                  <div className="flex items-baseline gap-3">
                    <span className="text-sm font-semibold">
                      Sesión #{s.number}
                    </span>
                    <span className="text-xs text-[color:var(--muted)]">
                      {fmtDate(s.date)}
                    </span>
                  </div>
                  <span className="text-sm text-[color:var(--muted)] truncate max-w-[55%] text-right">
                    {s.focus || "Sin foco"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-4">
      <p className="text-[11px] uppercase tracking-wider text-[color:var(--muted)]">
        {label}
      </p>
      <p className="text-xl md:text-2xl font-semibold mt-1 truncate">{value}</p>
    </div>
  );
}

function PrItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-wider text-[color:var(--muted)]">
        {label}
      </p>
      <p className="text-base font-semibold mt-0.5">{value}</p>
    </div>
  );
}

function initials(first: string, last: string): string {
  const a = first?.[0] ?? "";
  const b = last && last !== "—" ? last[0] : "";
  return (a + b).toUpperCase() || "?";
}

