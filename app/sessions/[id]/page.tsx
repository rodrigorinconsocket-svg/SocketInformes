import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import {
  sessions as sessionsTable,
  sessionClubs as sessionClubsTable,
  shots as shotsTable,
  students as studentsTable,
} from "@/db/schema";
import { fmtClub, fmtDate, fmtNum } from "@/lib/format";
import { DispersionChart } from "./DispersionChart";
import { EditableText } from "./EditableText";
import { DriveCard } from "./DriveCard";
import { ImportUrlCard } from "./ImportUrlCard";
import { ImagesCard } from "./ImagesCard";
import { PdfChooser } from "./PdfChooser";
import { EmailCard } from "./EmailCard";
import { PdfHistoryCard } from "./PdfHistoryCard";
import {
  RecommendationCard,
  type Recommendation,
} from "./RecommendationCard";
import {
  TrackmanInsightsCard,
  type InsightClub,
} from "./TrackmanInsightsCard";
import { ShareCard } from "./ShareCard";
import { EngagementCard } from "./EngagementCard";
import { VideoCard } from "./VideoCard";
import { DeleteSessionButton } from "./DeleteSessionButton";
import type { OptimizerByClub } from "@/lib/trackman";
import { readDriveRecord } from "@/lib/drive/oauth";
import { sessionImages, sessionRecommendations } from "@/db/schema";
import { asc as ascOrder, desc as descOrder } from "drizzle-orm";
import { listTemplates, recommendFromFocus } from "@/lib/pdf/registry";
import { ComparisonCard } from "./ComparisonCard";

export const dynamic = "force-dynamic";

async function getSession(id: string) {
  const [row] = await db
    .select({
      session: sessionsTable,
      student: studentsTable,
    })
    .from(sessionsTable)
    .innerJoin(studentsTable, eq(sessionsTable.studentId, studentsTable.id))
    .where(eq(sessionsTable.id, id))
    .limit(1);
  return row;
}

async function getClubs(sessionId: string) {
  return db
    .select()
    .from(sessionClubsTable)
    .where(eq(sessionClubsTable.sessionId, sessionId))
    .orderBy(asc(sessionClubsTable.club));
}

async function getShotsByClub(sessionId: string, club: string) {
  return db
    .select()
    .from(shotsTable)
    .where(
      and(eq(shotsTable.sessionId, sessionId), eq(shotsTable.club, club))
    )
    .orderBy(asc(shotsTable.shotIndex));
}

export default async function SessionPage({ params }: PageProps<"/sessions/[id]">) {
  const { id } = await params;
  const row = await getSession(id);
  if (!row) notFound();

  const { session, student } = row;
  const [clubs_, driveRec, imagesRows, recsRows] = await Promise.all([
    getClubs(row.session.id),
    readDriveRecord(),
    db
      .select({
        id: sessionImages.id,
        driveFileId: sessionImages.driveFileId,
        driveUrl: sessionImages.driveUrl,
        thumbnailUrl: sessionImages.thumbnailUrl,
        caption: sessionImages.caption,
      })
      .from(sessionImages)
      .where(eq(sessionImages.sessionId, row.session.id))
      .orderBy(ascOrder(sessionImages.position)),
    db
      .select({
        id: sessionRecommendations.id,
        goal: sessionRecommendations.goal,
        summary: sessionRecommendations.summary,
        diagnosis: sessionRecommendations.diagnosis,
        exercises: sessionRecommendations.exercises,
        metricTargets: sessionRecommendations.metricTargets,
        coachScript: sessionRecommendations.coachScript,
        model: sessionRecommendations.model,
        createdAt: sessionRecommendations.createdAt,
      })
      .from(sessionRecommendations)
      .where(eq(sessionRecommendations.sessionId, row.session.id))
      .orderBy(descOrder(sessionRecommendations.createdAt)),
  ]);
  const clubs = clubs_;
  const optimizer = (session.optimizer ?? null) as OptimizerByClub | null;
  const allShotsForInsights = await db
    .select({
      club: shotsTable.club,
      curve: shotsTable.curve,
    })
    .from(shotsTable)
    .where(eq(shotsTable.sessionId, session.id));
  const insightClubs: InsightClub[] = clubs.map((c) => ({
    club: c.club,
    shotCount: c.shotCount,
    avgCurve: c.avgCurve,
    avgFaceToPath: c.avgFaceToPath,
    shots: allShotsForInsights
      .filter((s) => s.club === c.club)
      .map((s) => ({ curve: s.curve })),
  }));

  const recommendations: Recommendation[] = recsRows.map((r) => ({
    id: r.id,
    goal: r.goal,
    summary: r.summary,
    diagnosis: r.diagnosis,
    exercises: r.exercises as Recommendation["exercises"],
    metricTargets: r.metricTargets as Recommendation["metricTargets"],
    coachScript: r.coachScript,
    model: r.model,
    createdAt: r.createdAt,
  }));

  const shotsByClub: Record<
    string,
    Awaited<ReturnType<typeof getShotsByClub>>
  > = {};
  for (const c of clubs) {
    shotsByClub[c.club] = await getShotsByClub(session.id, c.club);
  }

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm uppercase tracking-wider text-[color:var(--muted)]">
            Sesión #{session.sessionNumber} · {fmtDate(session.sessionDate)}
          </p>
          <span
            className={`text-xs rounded-full px-2 py-1 border ${
              session.status === "delivered"
                ? "border-emerald-700 text-emerald-300"
                : session.status === "ready"
                ? "border-yellow-700 text-yellow-300"
                : "border-[color:var(--border)] text-[color:var(--muted)]"
            }`}
          >
            {session.status}
          </span>
        </div>
        <Link
          href={`/students/${student.id}`}
          className="text-3xl md:text-4xl font-semibold hover:text-[color:var(--accent)] transition w-fit"
        >
          {student.firstName}{" "}
          {student.lastName !== "—" ? student.lastName : ""}
        </Link>
        <div className="mt-3 flex items-center gap-3 flex-wrap">
          <PdfChooser
            sessionId={session.id}
            templates={buildTemplateOptions(session.focus)}
          />
          {session.trackmanUrl && (
            <a
              href={session.trackmanUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-[color:var(--accent)] hover:underline"
            >
              Ver en Trackman ↗
            </a>
          )}
          <div className="ml-auto">
            <DeleteSessionButton
              sessionId={session.id}
              sessionNumber={session.sessionNumber}
              studentFirstName={student.firstName}
            />
          </div>
        </div>
      </header>

      <section className="grid gap-4 md:grid-cols-2">
        <EditableText
          sessionId={session.id}
          field="focus"
          label="Foco de la sesión"
          initial={session.focus}
          placeholder="Ej. Trabajar club path con el driver; bajar slice."
          rows={3}
          accent
        />
        <EditableText
          sessionId={session.id}
          field="notes"
          label="Notas"
          initial={session.notes}
          placeholder="Observaciones de la sesión, mental, próximos pasos…"
          rows={3}
        />
      </section>

      {!session.trackmanReportId && (
        <section>
          <ImportUrlCard sessionId={session.id} />
        </section>
      )}

      <section>
        <ShareCard
          sessionId={session.id}
          initialToken={session.publicToken}
          baseUrl={process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3001"}
        />
      </section>

      <section>
        <VideoCard
          sessionId={session.id}
          initialVideoPath={session.videoPath}
          initialRenderedAt={session.videoRenderedAt}
        />
      </section>

      <section>
        <EngagementCard
          sessionId={session.id}
          hasPublicLink={!!session.publicToken}
        />
      </section>

      <section>
        <DriveCard
          sessionId={session.id}
          driveConnected={!!driveRec}
          pdfDriveUrl={session.pdfDriveUrl}
          sessionFolderId={session.imagesDriveFolderId}
        />
      </section>

      <section>
        <EmailCard
          sessionId={session.id}
          studentEmail={student.email}
          studentId={student.id}
          gmailConnected={!!driveRec}
          templates={buildTemplateOptions(session.focus)}
        />
      </section>

      <section>
        <ImagesCard
          sessionId={session.id}
          driveConnected={!!driveRec}
          images={imagesRows}
        />
      </section>

      {clubs.length > 0 && (
        <section>
          <TrackmanInsightsCard clubs={insightClubs} optimizer={optimizer} />
        </section>
      )}

      {clubs.length > 0 && (
        <section>
          <RecommendationCard
            sessionId={session.id}
            recommendations={recommendations}
          />
        </section>
      )}

      <section>
        <PdfHistoryCard sessionId={session.id} />
      </section>

      {clubs.length > 0 && (
        <section>
          <ComparisonCard
            sessionId={session.id}
            currentClubs={clubs.map((c) => ({
              club: c.club,
              shotCount: c.shotCount,
              avgCarry: c.avgCarry,
              avgTotal: c.avgTotal,
              avgBallSpeed: c.avgBallSpeed,
              avgClubSpeed: c.avgClubSpeed,
              avgSmash: c.avgSmash,
              avgSpin: c.avgSpin,
              avgLaunchAngle: c.avgLaunchAngle,
              avgAttackAngle: c.avgAttackAngle,
              avgClubPath: c.avgClubPath,
              avgFaceToPath: c.avgFaceToPath,
            }))}
          />
        </section>
      )}

      {clubs.length > 0 && (
        <section className="grid gap-4 md:grid-cols-3">
          <StatTile label="Palos trabajados" value={String(clubs.length)} />
          <StatTile
            label="Tiros totales"
            value={String(clubs.reduce((a, c) => a + c.shotCount, 0))}
          />
          <StatTile
            label="Mejor carry"
            value={`${fmtNum(
              Math.max(
                ...clubs.flatMap((c) =>
                  c.avgCarry != null ? [c.avgCarry] : []
                )
              )
            )} m`}
          />
        </section>
      )}

      {clubs.map((c) => (
        <section
          key={c.id}
          className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-5 md:p-6"
        >
          <div className="flex items-baseline justify-between gap-4 mb-5">
            <h2 className="text-2xl font-semibold">{fmtClub(c.club)}</h2>
            <span className="text-sm text-[color:var(--muted)]">
              {c.shotCount} tiros
            </span>
          </div>

          <div className="grid gap-3 grid-cols-2 md:grid-cols-4">
            <MiniStat
              label="Carry"
              value={`${fmtNum(c.avgCarry)} m`}
              hint={`σ ${fmtNum(c.stdevCarry)}`}
            />
            <MiniStat
              label="Total"
              value={`${fmtNum(c.avgTotal)} m`}
              hint={`σ ${fmtNum(c.stdevTotal)}`}
            />
            <MiniStat
              label="Ball Speed"
              value={`${fmtNum(c.avgBallSpeed)} mph`}
            />
            <MiniStat
              label="Club Speed"
              value={`${fmtNum(c.avgClubSpeed)} mph`}
            />
            <MiniStat label="Smash" value={fmtNum(c.avgSmash, 2)} />
            <MiniStat label="Spin" value={`${fmtNum(c.avgSpin, 0)} rpm`} />
            <MiniStat
              label="Launch"
              value={`${fmtNum(c.avgLaunchAngle)}°`}
            />
            <MiniStat
              label="Attack Ang."
              value={`${fmtNum(c.avgAttackAngle)}°`}
            />
            <MiniStat
              label="Club Path"
              value={`${fmtNum(c.avgClubPath)}°`}
            />
            <MiniStat
              label="Face→Path"
              value={`${fmtNum(c.avgFaceToPath)}°`}
            />
          </div>

          <div className="mt-6">
            <h3 className="text-sm uppercase tracking-wider text-[color:var(--muted)] mb-2">
              Dispersión
            </h3>
            <DispersionChart
              shots={shotsByClub[c.club].map((s) => ({
                index: s.shotIndex,
                carry: s.carry,
                carrySide: s.carrySide,
              }))}
            />
          </div>
        </section>
      ))}

      <div className="pt-4">
        <Link
          href="/"
          className="text-sm text-[color:var(--muted)] hover:text-[color:var(--foreground)]"
        >
          ← Volver al panel
        </Link>
      </div>
    </div>
  );
}

function buildTemplateOptions(focus: string | null) {
  const matches = new Set(recommendFromFocus(focus));
  return listTemplates().map((t) => ({
    key: t.key,
    label: t.label,
    description: t.description,
    recommended: t.recommended,
    focusMatch: matches.has(t.key) && !t.recommended,
  }));
}

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-5">
      <p className="text-xs uppercase tracking-wider text-[color:var(--muted)]">
        {label}
      </p>
      <p className="text-3xl font-semibold mt-2">{value}</p>
    </div>
  );
}

function MiniStat({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-xl border border-[color:var(--border)] bg-[color:var(--surface-2)] p-3">
      <p className="text-[11px] uppercase tracking-wider text-[color:var(--muted)]">
        {label}
      </p>
      <p className="text-lg font-semibold mt-1">{value}</p>
      {hint && <p className="text-[11px] text-[color:var(--muted)] mt-0.5">{hint}</p>}
    </div>
  );
}
