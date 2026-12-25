"use server";

import { db } from "@/db/client";
import {
  sessions,
  students,
  sessionClubs,
  shots as shotsTable,
  sessionRecommendations,
} from "@/db/schema";
import { and, asc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import {
  generateRecommendation,
  type ShotRow,
} from "@/lib/ai/recommendations";
import { getPreviousSessionForSameStudent } from "@/lib/comparison";
import { fmtNum } from "@/lib/format";
import type { OptimizerByClub } from "@/lib/trackman";

export type GenerateRecState =
  | { ok: true; recommendationId: string }
  | { error: string };

export async function generateRecommendationAction(input: {
  sessionId: string;
  goal: string;
  presetKey?: string | null;
}): Promise<GenerateRecState> {
  const goal = input.goal.trim();
  if (!goal) return { error: "Escribe un objetivo para la recomendación." };

  const [row] = await db
    .select({ session: sessions, student: students })
    .from(sessions)
    .innerJoin(students, eq(sessions.studentId, students.id))
    .where(eq(sessions.id, input.sessionId))
    .limit(1);
  if (!row) return { error: "Sesión no encontrada." };

  const clubs = await db
    .select()
    .from(sessionClubs)
    .where(eq(sessionClubs.sessionId, input.sessionId))
    .orderBy(asc(sessionClubs.club));

  if (clubs.length === 0) {
    return {
      error:
        "Esta sesión aún no tiene datos. Importa el reporte de Trackman primero.",
    };
  }

  // compute per-club dynamic loft + centered%
  const allShots = await db
    .select()
    .from(shotsTable)
    .where(eq(shotsTable.sessionId, input.sessionId));
  const byClub = new Map<string, typeof allShots>();
  for (const s of allShots) {
    const arr = byClub.get(s.club) ?? [];
    arr.push(s);
    byClub.set(s.club, arr);
  }
  const enrichedClubs = clubs.map((c) => {
    const shots = byClub.get(c.club) ?? [];
    const lofts = shots.map((s) => s.dynamicLoft).filter((v): v is number => typeof v === "number");
    const avgDynamicLoft =
      lofts.length > 0 ? lofts.reduce((a, b) => a + b, 0) / lofts.length : null;
    const impacts = shots.filter(
      (s) =>
        typeof s.impactOffset === "number" &&
        typeof s.impactHeight === "number"
    );
    const centered = impacts.filter(
      (s) =>
        Math.abs(s.impactOffset ?? 0) * 1000 < 8 &&
        Math.abs(s.impactHeight ?? 0) * 1000 < 8
    );
    const impactCenteredPct =
      impacts.length > 0
        ? Math.round((centered.length / impacts.length) * 100)
        : null;
    return {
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
      avgDynamicLoft,
      impactCenteredPct,
    };
  });

  // contexto breve de sesión anterior (si existe)
  const prev = await getPreviousSessionForSameStudent(input.sessionId);
  let previousSummary: string | null = null;
  if (prev) {
    const bits = prev.clubs
      .map(
        (c) =>
          `${c.club} carry ${fmtNum(c.avgCarry)}m smash ${fmtNum(
            c.avgSmash,
            2
          )}`
      )
      .join(" · ");
    previousSummary = `#${prev.sessionNumber} del ${prev.sessionDate}: ${bits}`;
  }

  const studentFull =
    `${row.student.firstName}${
      row.student.lastName && row.student.lastName !== "—"
        ? " " + row.student.lastName
        : ""
    }`.trim();

  const shotsByClub: Record<string, ShotRow[]> = {};
  for (const [club, arr] of byClub.entries()) {
    shotsByClub[club] = arr
      .slice()
      .sort((a, b) => a.shotIndex - b.shotIndex)
      .map(
        (s): ShotRow => ({
          index: s.shotIndex,
          carry: s.carry,
          total: s.total,
          curve: s.curve,
          clubSpeed: s.clubSpeed,
          ballSpeed: s.ballSpeed,
          smash: s.smash,
          spin: s.spin,
          launchAngle: s.launchAngle,
          attackAngle: s.attackAngle,
          clubPath: s.clubPath,
          faceAngle: s.faceAngle,
          faceToPath: s.faceToPath,
          dynamicLoft: s.dynamicLoft,
          impactOffset: s.impactOffset,
          impactHeight: s.impactHeight,
        })
      );
  }

  const optimizer = (row.session.optimizer ?? null) as
    | OptimizerByClub
    | null;

  let result;
  try {
    result = await generateRecommendation({
      goal,
      studentName: studentFull,
      studentHcp: row.student.hcp,
      studentLevel: row.student.level,
      sessionDate: row.session.sessionDate,
      focus: row.session.focus,
      notes: row.session.notes,
      clubs: enrichedClubs,
      shotsByClub,
      optimizer,
      previousSummary,
    });
  } catch (e) {
    return { error: (e as Error).message };
  }

  const [inserted] = await db
    .insert(sessionRecommendations)
    .values({
      sessionId: input.sessionId,
      studentId: row.student.id,
      goal,
      presetKey: input.presetKey ?? null,
      summary: result.payload.summary,
      diagnosis: result.payload.diagnosis,
      exercises: result.payload.exercises,
      metricTargets: result.payload.metric_targets,
      coachScript: result.payload.coach_script,
      model: result.model,
      rawResponse: result.rawResponse as object,
    })
    .returning({ id: sessionRecommendations.id });

  revalidatePath(`/sessions/${input.sessionId}`);
  return { ok: true, recommendationId: inserted.id };
}

export async function deleteRecommendationAction(
  recommendationId: string,
  sessionId: string
): Promise<{ ok: true } | { error: string }> {
  try {
    await db
      .delete(sessionRecommendations)
      .where(
        and(
          eq(sessionRecommendations.id, recommendationId),
          eq(sessionRecommendations.sessionId, sessionId)
        )
      );
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath(`/sessions/${sessionId}`);
  return { ok: true };
}
