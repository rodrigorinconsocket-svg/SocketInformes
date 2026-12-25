import { randomBytes } from "node:crypto";
import { and, asc, eq, gte, inArray, lte, sql } from "drizzle-orm";
import { db } from "@/db/client";
import {
  sessions as sessionsTable,
  sessionClubs as sessionClubsTable,
  shots as shotsTable,
  students as studentsTable,
} from "@/db/schema";

export type WrappedStats = {
  student: {
    firstName: string;
    lastName: string;
  };
  periodLabel: string;
  sessionCount: number;
  shotCount: number;
  clubCount: number;
  daysActive: number;
  activeDays: string[]; // ISO yyyy-mm-dd
  mostActiveWeekday: string; // 'lunes', 'martes'…
  topClub: { club: string; shots: number } | null;
  longestShot: {
    club: string;
    carry: number;
    sessionId: string;
    sessionDate: string;
  } | null;
  fastestClubSpeed: {
    club: string;
    value: number;
    sessionId: string;
    sessionDate: string;
  } | null;
  fastestBallSpeed: {
    club: string;
    value: number;
    sessionId: string;
    sessionDate: string;
  } | null;
  bestSmash: {
    club: string;
    value: number;
    sessionId: string;
    sessionDate: string;
  } | null;
  clubsBreakdown: Array<{
    club: string;
    shots: number;
    avgCarry: number | null;
    sessions: number;
  }>;
  improvement: {
    club: string;
    firstAvg: number;
    lastAvg: number;
    delta: number;
  } | null;
  focusHighlights: string[];
  firstSessionDate: string | null;
  lastSessionDate: string | null;
};

const WEEKDAYS = [
  "domingo",
  "lunes",
  "martes",
  "miércoles",
  "jueves",
  "viernes",
  "sábado",
];

export function monthRange(periodKey: string): {
  periodStart: string;
  periodEnd: string;
  label: string;
} {
  const [yearStr, monthStr] = periodKey.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr); // 1-12
  const start = new Date(Date.UTC(year, month - 1, 1));
  const end = new Date(Date.UTC(year, month, 0)); // last day of month
  const label = start.toLocaleDateString("es-ES", {
    month: "long",
    year: "numeric",
  });
  return {
    periodStart: iso(start),
    periodEnd: iso(end),
    label,
  };
}

export function yearRange(periodKey: string): {
  periodStart: string;
  periodEnd: string;
  label: string;
} {
  const year = Number(periodKey);
  return {
    periodStart: `${year}-01-01`,
    periodEnd: `${year}-12-31`,
    label: String(year),
  };
}

function iso(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function newPublicToken(): string {
  return randomBytes(18).toString("base64url");
}

export async function computeWrappedStats(
  studentId: string,
  periodStart: string,
  periodEnd: string,
  periodLabel: string
): Promise<WrappedStats> {
  const [student] = await db
    .select({
      firstName: studentsTable.firstName,
      lastName: studentsTable.lastName,
    })
    .from(studentsTable)
    .where(eq(studentsTable.id, studentId));

  const sessionRows = await db
    .select({
      id: sessionsTable.id,
      date: sessionsTable.sessionDate,
      focus: sessionsTable.focus,
    })
    .from(sessionsTable)
    .where(
      and(
        eq(sessionsTable.studentId, studentId),
        gte(sessionsTable.sessionDate, periodStart),
        lte(sessionsTable.sessionDate, periodEnd)
      )
    )
    .orderBy(asc(sessionsTable.sessionDate));

  const sessionIds = sessionRows.map((s) => s.id);
  const sessionCount = sessionRows.length;
  const firstSessionDate = sessionRows[0]?.date ?? null;
  const lastSessionDate = sessionRows[sessionRows.length - 1]?.date ?? null;

  // Días activos
  const activeDays = Array.from(new Set(sessionRows.map((s) => s.date))).sort();
  const daysActive = activeDays.length;
  const weekdayCount = new Array(7).fill(0);
  for (const s of sessionRows) {
    const d = new Date(s.date + "T12:00:00Z");
    weekdayCount[d.getUTCDay()]++;
  }
  let maxWk = 0,
    maxWkIdx = 0;
  weekdayCount.forEach((v, i) => {
    if (v > maxWk) {
      maxWk = v;
      maxWkIdx = i;
    }
  });
  const mostActiveWeekday = sessionCount > 0 ? WEEKDAYS[maxWkIdx] : "—";

  if (sessionIds.length === 0) {
    return {
      student: {
        firstName: student?.firstName ?? "",
        lastName: student?.lastName ?? "",
      },
      periodLabel,
      sessionCount: 0,
      shotCount: 0,
      clubCount: 0,
      daysActive: 0,
      activeDays: [],
      mostActiveWeekday: "—",
      topClub: null,
      longestShot: null,
      fastestClubSpeed: null,
      fastestBallSpeed: null,
      bestSmash: null,
      clubsBreakdown: [],
      improvement: null,
      focusHighlights: [],
      firstSessionDate: null,
      lastSessionDate: null,
    };
  }

  // Shot counts + totals by club
  const clubAgg = await db
    .select({
      club: shotsTable.club,
      shots: sql<number>`count(*)::int`,
      avgCarry: sql<number | null>`avg(${shotsTable.carry})::float8`,
      sessions: sql<number>`count(distinct ${shotsTable.sessionId})::int`,
    })
    .from(shotsTable)
    .where(inArray(shotsTable.sessionId, sessionIds))
    .groupBy(shotsTable.club);

  const clubsBreakdown = [...clubAgg]
    .map((r) => ({
      club: r.club,
      shots: r.shots,
      avgCarry: r.avgCarry !== null ? Number(r.avgCarry) : null,
      sessions: r.sessions,
    }))
    .sort((a, b) => b.shots - a.shots);

  const shotCount = clubsBreakdown.reduce((a, c) => a + c.shots, 0);
  const clubCount = clubsBreakdown.length;
  const topClub = clubsBreakdown[0]
    ? { club: clubsBreakdown[0].club, shots: clubsBreakdown[0].shots }
    : null;

  // Longest shot (max carry)
  const [longestRow] = await db
    .select({
      club: shotsTable.club,
      carry: shotsTable.carry,
      sessionId: shotsTable.sessionId,
      sessionDate: sessionsTable.sessionDate,
    })
    .from(shotsTable)
    .innerJoin(sessionsTable, eq(sessionsTable.id, shotsTable.sessionId))
    .where(inArray(shotsTable.sessionId, sessionIds))
    .orderBy(sql`${shotsTable.carry} desc nulls last`)
    .limit(1);
  const longestShot =
    longestRow && longestRow.carry !== null
      ? {
          club: longestRow.club,
          carry: longestRow.carry,
          sessionId: longestRow.sessionId,
          sessionDate: longestRow.sessionDate,
        }
      : null;

  // Fastest club speed
  const [fastestClubRow] = await db
    .select({
      club: shotsTable.club,
      value: shotsTable.clubSpeed,
      sessionId: shotsTable.sessionId,
      sessionDate: sessionsTable.sessionDate,
    })
    .from(shotsTable)
    .innerJoin(sessionsTable, eq(sessionsTable.id, shotsTable.sessionId))
    .where(inArray(shotsTable.sessionId, sessionIds))
    .orderBy(sql`${shotsTable.clubSpeed} desc nulls last`)
    .limit(1);
  const fastestClubSpeed =
    fastestClubRow && fastestClubRow.value !== null
      ? {
          club: fastestClubRow.club,
          value: fastestClubRow.value,
          sessionId: fastestClubRow.sessionId,
          sessionDate: fastestClubRow.sessionDate,
        }
      : null;

  // Fastest ball speed
  const [fastestBallRow] = await db
    .select({
      club: shotsTable.club,
      value: shotsTable.ballSpeed,
      sessionId: shotsTable.sessionId,
      sessionDate: sessionsTable.sessionDate,
    })
    .from(shotsTable)
    .innerJoin(sessionsTable, eq(sessionsTable.id, shotsTable.sessionId))
    .where(inArray(shotsTable.sessionId, sessionIds))
    .orderBy(sql`${shotsTable.ballSpeed} desc nulls last`)
    .limit(1);
  const fastestBallSpeed =
    fastestBallRow && fastestBallRow.value !== null
      ? {
          club: fastestBallRow.club,
          value: fastestBallRow.value,
          sessionId: fastestBallRow.sessionId,
          sessionDate: fastestBallRow.sessionDate,
        }
      : null;

  // Best smash (highest)
  const [smashRow] = await db
    .select({
      club: shotsTable.club,
      value: shotsTable.smash,
      sessionId: shotsTable.sessionId,
      sessionDate: sessionsTable.sessionDate,
    })
    .from(shotsTable)
    .innerJoin(sessionsTable, eq(sessionsTable.id, shotsTable.sessionId))
    .where(
      and(
        inArray(shotsTable.sessionId, sessionIds),
        sql`${shotsTable.smash} is not null and ${shotsTable.smash} between 0.5 and 1.9`
      )
    )
    .orderBy(sql`${shotsTable.smash} desc nulls last`)
    .limit(1);
  const bestSmash =
    smashRow && smashRow.value !== null
      ? {
          club: smashRow.club,
          value: smashRow.value,
          sessionId: smashRow.sessionId,
          sessionDate: smashRow.sessionDate,
        }
      : null;

  // Improvement: para el palo más trabajado, comparar primera vs última session
  let improvement: WrappedStats["improvement"] = null;
  if (topClub && sessionIds.length >= 2) {
    const perSession = await db
      .select({
        sessionId: sessionClubsTable.sessionId,
        date: sessionsTable.sessionDate,
        avgCarry: sessionClubsTable.avgCarry,
      })
      .from(sessionClubsTable)
      .innerJoin(
        sessionsTable,
        eq(sessionsTable.id, sessionClubsTable.sessionId)
      )
      .where(
        and(
          inArray(sessionClubsTable.sessionId, sessionIds),
          eq(sessionClubsTable.club, topClub.club)
        )
      )
      .orderBy(asc(sessionsTable.sessionDate));
    const withCarry = perSession.filter((p) => p.avgCarry !== null);
    if (withCarry.length >= 2) {
      const first = withCarry[0].avgCarry as number;
      const last = withCarry[withCarry.length - 1].avgCarry as number;
      improvement = {
        club: topClub.club,
        firstAvg: first,
        lastAvg: last,
        delta: last - first,
      };
    }
  }

  // Focos — hasta 3 highlights (los más largos con texto)
  const focusHighlights = sessionRows
    .map((s) => s.focus?.trim() ?? "")
    .filter((f) => f.length > 10)
    .sort((a, b) => b.length - a.length)
    .slice(0, 3);

  return {
    student: {
      firstName: student?.firstName ?? "",
      lastName: student?.lastName ?? "",
    },
    periodLabel,
    sessionCount,
    shotCount,
    clubCount,
    daysActive,
    activeDays,
    mostActiveWeekday,
    topClub,
    longestShot,
    fastestClubSpeed,
    fastestBallSpeed,
    bestSmash,
    clubsBreakdown,
    improvement,
    focusHighlights,
    firstSessionDate,
    lastSessionDate,
  };
}
