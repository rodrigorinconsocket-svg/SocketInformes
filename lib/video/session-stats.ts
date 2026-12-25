import { asc, eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import {
  sessions as sessionsTable,
  sessionClubs as sessionClubsTable,
  shots as shotsTable,
  students as studentsTable,
} from "@/db/schema";

export type SessionClubStat = {
  club: string;
  shotCount: number;
  avgCarry: number | null;
  avgTotal: number | null;
  avgClubSpeed: number | null;
  avgBallSpeed: number | null;
  avgSmash: number | null;
  avgSpin: number | null;
  avgLaunchAngle: number | null;
  avgAttackAngle: number | null;
  avgClubPath: number | null;
  avgFaceAngle: number | null;
  avgFaceToPath: number | null;
  avgCurve: number | null;
  avgMaxHeight: number | null;
  avgHangTime: number | null;
  avgLandingAngle: number | null;
  stdevCarry: number | null;
  bestCarry: number | null;
};

export type SessionVideoStats = {
  firstName: string;
  sessionNumber: number;
  sessionDate: string; // 'YYYY-MM-DD'
  focus: string | null;
  totalShots: number;
  clubsCount: number;
  // Hasta 3 palos más trabajados
  topClubs: SessionClubStat[];
  // Tiro más largo global
  longestShot: {
    club: string;
    carry: number;
  } | null;
  fastestBall: {
    club: string;
    mph: number;
  } | null;
  bestSmash: {
    club: string;
    value: number;
  } | null;
  coachName: string;
};

export async function computeSessionVideoStats(
  sessionId: string
): Promise<SessionVideoStats | null> {
  const [row] = await db
    .select({
      session: sessionsTable,
      student: studentsTable,
    })
    .from(sessionsTable)
    .innerJoin(studentsTable, eq(sessionsTable.studentId, studentsTable.id))
    .where(eq(sessionsTable.id, sessionId))
    .limit(1);
  if (!row) return null;

  const clubs = await db
    .select()
    .from(sessionClubsTable)
    .where(eq(sessionClubsTable.sessionId, sessionId))
    .orderBy(asc(sessionClubsTable.club));

  // Métricas extra por palo que no están en session_clubs: face angle,
  // vuelo (max height, hang time, landing angle), best carry
  const extraRows = await db
    .select({
      club: shotsTable.club,
      bestCarry: sql<number | null>`max(${shotsTable.carry})::float8`,
      avgFaceAngle: sql<number | null>`avg(${shotsTable.faceAngle})::float8`,
      avgMaxHeight: sql<number | null>`avg(${shotsTable.maxHeight})::float8`,
      avgHangTime: sql<number | null>`avg(${shotsTable.hangTime})::float8`,
      avgLandingAngle: sql<number | null>`avg(${shotsTable.landingAngle})::float8`,
    })
    .from(shotsTable)
    .where(eq(shotsTable.sessionId, sessionId))
    .groupBy(shotsTable.club);
  const extras = new Map(
    extraRows.map((r) => [
      r.club,
      {
        bestCarry: r.bestCarry !== null ? Number(r.bestCarry) : null,
        avgFaceAngle:
          r.avgFaceAngle !== null ? Number(r.avgFaceAngle) : null,
        avgMaxHeight:
          r.avgMaxHeight !== null ? Number(r.avgMaxHeight) : null,
        avgHangTime: r.avgHangTime !== null ? Number(r.avgHangTime) : null,
        avgLandingAngle:
          r.avgLandingAngle !== null ? Number(r.avgLandingAngle) : null,
      },
    ])
  );

  const clubsStats: SessionClubStat[] = clubs.map((c) => {
    const ex = extras.get(c.club);
    return {
      club: c.club,
      shotCount: c.shotCount,
      avgCarry: c.avgCarry,
      avgTotal: c.avgTotal,
      avgClubSpeed: c.avgClubSpeed,
      avgBallSpeed: c.avgBallSpeed,
      avgSmash: c.avgSmash,
      avgSpin: c.avgSpin,
      avgLaunchAngle: c.avgLaunchAngle,
      avgAttackAngle: c.avgAttackAngle,
      avgClubPath: c.avgClubPath,
      avgFaceAngle: ex?.avgFaceAngle ?? null,
      avgFaceToPath: c.avgFaceToPath,
      avgCurve: c.avgCurve,
      avgMaxHeight: ex?.avgMaxHeight ?? null,
      avgHangTime: ex?.avgHangTime ?? null,
      avgLandingAngle: ex?.avgLandingAngle ?? null,
      stdevCarry: c.stdevCarry,
      bestCarry: ex?.bestCarry ?? null,
    };
  });

  const sortedByShots = [...clubsStats].sort(
    (a, b) => b.shotCount - a.shotCount
  );
  // Devolvemos todos; la composición decide cuántos usa.
  const topClubs = sortedByShots;

  const totalShots = clubsStats.reduce((a, c) => a + c.shotCount, 0);

  // Tiro más largo global
  const [longRow] = await db
    .select({
      club: shotsTable.club,
      carry: shotsTable.carry,
    })
    .from(shotsTable)
    .where(eq(shotsTable.sessionId, sessionId))
    .orderBy(sql`${shotsTable.carry} desc nulls last`)
    .limit(1);
  const longestShot =
    longRow && longRow.carry !== null
      ? { club: longRow.club, carry: longRow.carry }
      : null;

  // Bola más rápida
  const [fastRow] = await db
    .select({
      club: shotsTable.club,
      ballSpeed: shotsTable.ballSpeed,
    })
    .from(shotsTable)
    .where(eq(shotsTable.sessionId, sessionId))
    .orderBy(sql`${shotsTable.ballSpeed} desc nulls last`)
    .limit(1);
  const fastestBall =
    fastRow && fastRow.ballSpeed !== null
      ? { club: fastRow.club, mph: fastRow.ballSpeed }
      : null;

  // Mejor smash (filtrando ruido)
  const [smashRow] = await db
    .select({
      club: shotsTable.club,
      smash: shotsTable.smash,
    })
    .from(shotsTable)
    .where(
      sql`${shotsTable.sessionId} = ${sessionId} and ${shotsTable.smash} between 0.5 and 1.9`
    )
    .orderBy(sql`${shotsTable.smash} desc nulls last`)
    .limit(1);
  const bestSmash =
    smashRow && smashRow.smash !== null
      ? { club: smashRow.club, value: smashRow.smash }
      : null;

  return {
    firstName: row.student.firstName,
    sessionNumber: row.session.sessionNumber,
    sessionDate: row.session.sessionDate,
    focus: row.session.focus,
    totalShots,
    clubsCount: clubsStats.length,
    topClubs,
    longestShot,
    fastestBall,
    bestSmash,
    coachName: process.env.COACH_NAME || "Rodrigo",
  };
}
