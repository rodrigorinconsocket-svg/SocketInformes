import { and, desc, eq, lt } from "drizzle-orm";
import { db } from "@/db/client";
import {
  sessions as sessionsTable,
  sessionClubs as sessionClubsTable,
} from "@/db/schema";

export interface ClubMetrics {
  club: string;
  shotCount: number;
  avgCarry: number | null;
  avgTotal: number | null;
  avgBallSpeed: number | null;
  avgClubSpeed: number | null;
  avgSmash: number | null;
  avgSpin: number | null;
  avgLaunchAngle: number | null;
  avgAttackAngle: number | null;
  avgClubPath: number | null;
  avgFaceToPath: number | null;
}

export interface SessionSummary {
  id: string;
  sessionNumber: number;
  sessionDate: string;
  focus: string | null;
  clubs: ClubMetrics[];
}

export async function getPreviousSessionForSameStudent(
  sessionId: string
): Promise<SessionSummary | null> {
  const [current] = await db
    .select({
      id: sessionsTable.id,
      studentId: sessionsTable.studentId,
      sessionDate: sessionsTable.sessionDate,
    })
    .from(sessionsTable)
    .where(eq(sessionsTable.id, sessionId))
    .limit(1);
  if (!current) return null;

  const [prev] = await db
    .select({
      id: sessionsTable.id,
      sessionNumber: sessionsTable.sessionNumber,
      sessionDate: sessionsTable.sessionDate,
      focus: sessionsTable.focus,
    })
    .from(sessionsTable)
    .where(
      and(
        eq(sessionsTable.studentId, current.studentId),
        lt(sessionsTable.sessionDate, current.sessionDate)
      )
    )
    .orderBy(desc(sessionsTable.sessionDate), desc(sessionsTable.createdAt))
    .limit(1);
  if (!prev) return null;

  const clubs = await db
    .select()
    .from(sessionClubsTable)
    .where(eq(sessionClubsTable.sessionId, prev.id));

  return {
    id: prev.id,
    sessionNumber: prev.sessionNumber,
    sessionDate: prev.sessionDate,
    focus: prev.focus,
    clubs: clubs.map((c) => ({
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
    })),
  };
}

export interface DeltaRow {
  label: string;
  current: number | null;
  previous: number | null;
  delta: number | null;
  /**
   * Para interpretación de color: para carry/clubspeed un delta positivo es "mejor",
   * para spin medio depende, para dispersion absoluta "mejor" es delta negativo.
   */
  directionGood?: "up" | "down" | null;
  unit?: string;
  digits?: number;
}

export function clubDeltaRows(
  current: ClubMetrics | null | undefined,
  previous: ClubMetrics | null | undefined
): DeltaRow[] {
  const rows: Array<{
    label: string;
    current: number | null | undefined;
    previous: number | null | undefined;
    directionGood?: "up" | "down" | null;
    unit?: string;
    digits?: number;
  }> = [
    { label: "Carry", current: current?.avgCarry, previous: previous?.avgCarry, directionGood: "up", unit: "m", digits: 1 },
    { label: "Club Speed", current: current?.avgClubSpeed, previous: previous?.avgClubSpeed, directionGood: "up", unit: "mph", digits: 1 },
    { label: "Smash", current: current?.avgSmash, previous: previous?.avgSmash, directionGood: "up", unit: "", digits: 2 },
    { label: "Club Path", current: current?.avgClubPath, previous: previous?.avgClubPath, directionGood: null, unit: "°", digits: 1 },
    { label: "Face→Path", current: current?.avgFaceToPath, previous: previous?.avgFaceToPath, directionGood: null, unit: "°", digits: 1 },
    { label: "Spin", current: current?.avgSpin, previous: previous?.avgSpin, directionGood: null, unit: "rpm", digits: 0 },
  ];
  return rows.map((r) => ({
    label: r.label,
    current: r.current ?? null,
    previous: r.previous ?? null,
    delta:
      r.current !== null && r.current !== undefined &&
      r.previous !== null && r.previous !== undefined
        ? r.current - r.previous
        : null,
    directionGood: r.directionGood ?? null,
    unit: r.unit,
    digits: r.digits,
  }));
}
