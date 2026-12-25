"use server";

import { db } from "@/db/client";
import {
  sessions as sessionsTable,
  students as studentsTable,
  sessionClubs as sessionClubsTable,
  shots as shotsTable,
} from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import {
  extractReportId,
  fetchTrackmanReport,
  parseTrackmanReport,
  fetchOptimizerForAllClubs,
  type ParsedReport,
  TrackmanError,
} from "@/lib/trackman";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { generateRecommendationAction } from "@/app/sessions/[id]/recommendations/actions";

export type NewSessionState =
  | { error: string }
  | { ok: true; sessionId: string }
  | null;

async function persistParsedPayload(
  sessionId: string,
  parsed: ParsedReport
): Promise<void> {
  // limpia por si se re-importa
  await db
    .delete(sessionClubsTable)
    .where(eq(sessionClubsTable.sessionId, sessionId));
  await db.delete(shotsTable).where(eq(shotsTable.sessionId, sessionId));

  if (parsed.clubs.length) {
    await db.insert(sessionClubsTable).values(
      parsed.clubs.map((c) => ({
        sessionId,
        club: c.club,
        shotCount: c.shotCount,
        avgCarry: c.avgCarry,
        avgTotal: c.avgTotal,
        avgCurve: c.avgCurve,
        avgBallSpeed: c.avgBallSpeed,
        avgClubSpeed: c.avgClubSpeed,
        avgSmash: c.avgSmash,
        avgSpin: c.avgSpin,
        avgLaunchAngle: c.avgLaunchAngle,
        avgAttackAngle: c.avgAttackAngle,
        avgClubPath: c.avgClubPath,
        avgFaceToPath: c.avgFaceToPath,
        stdevCarry: c.stdevCarry,
        stdevTotal: c.stdevTotal,
        stdevSmash: c.stdevSmash,
        stdevSpin: c.stdevSpin,
      }))
    );
  }
  if (parsed.shots.length) {
    await db.insert(shotsTable).values(
      parsed.shots.map((s) => ({
        sessionId,
        club: s.club,
        shotIndex: s.shotIndex,
        time: s.time,
        carry: s.carry,
        total: s.total,
        curve: s.curve,
        ballSpeed: s.ballSpeed,
        clubSpeed: s.clubSpeed,
        smash: s.smash,
        spin: s.spin,
        launchAngle: s.launchAngle,
        launchDirection: s.launchDirection,
        attackAngle: s.attackAngle,
        clubPath: s.clubPath,
        faceToPath: s.faceToPath,
        faceAngle: s.faceAngle,
        dynamicLoft: s.dynamicLoft,
        spinAxis: s.spinAxis,
        landingAngle: s.landingAngle,
        maxHeight: s.maxHeight,
        hangTime: s.hangTime,
        carrySide: s.carrySide,
        totalSide: s.totalSide,
        impactOffset: s.impactOffset,
        impactHeight: s.impactHeight,
        trajectory: s.trajectory,
      }))
    );
  }
}

async function nextSessionNumber(studentId: string): Promise<number> {
  const countRow = await db
    .select({ n: sql<number>`count(*)` })
    .from(sessionsTable)
    .where(eq(sessionsTable.studentId, studentId));
  return Number(countRow[0]?.n ?? 0) + 1;
}

async function fetchAndStoreOptimizer(
  sessionId: string,
  reportId: string,
  measurementIdsByClub: Record<string, string[]>
): Promise<void> {
  try {
    const optimizer = await fetchOptimizerForAllClubs(
      reportId,
      measurementIdsByClub
    );
    if (Object.keys(optimizer).length > 0) {
      await db
        .update(sessionsTable)
        .set({ optimizer })
        .where(eq(sessionsTable.id, sessionId));
    }
  } catch {
    // no bloqueamos el import si el optimizer falla
  }
}

function scheduleAutoRecommendation(
  sessionId: string,
  focus: string | null
): void {
  if (!focus) return;
  try {
    after(async () => {
      try {
        await generateRecommendationAction({
          sessionId,
          goal: focus,
          presetKey: null,
        });
      } catch (e) {
        console.error("[auto-reco] failed", e);
      }
    });
  } catch {
    // Si `after` no está disponible, fire-and-forget
    void generateRecommendationAction({
      sessionId,
      goal: focus,
      presetKey: null,
    }).catch((e) => console.error("[auto-reco] fallback failed", e));
  }
}

// ---------------------------------------------------------------------------
// Importar desde URL (crea alumno si no existe)
// ---------------------------------------------------------------------------
export async function createSessionFromUrl(
  _prev: NewSessionState,
  formData: FormData
): Promise<NewSessionState> {
  const rawInput = String(formData.get("url") ?? "").trim();
  const focus = String(formData.get("focus") ?? "").trim() || null;
  const notes = String(formData.get("notes") ?? "").trim() || null;

  if (!rawInput) return { error: "Pega una URL de Trackman o un reportId." };

  let reportId: string;
  try {
    reportId = extractReportId(rawInput);
  } catch (e) {
    return { error: (e as Error).message };
  }

  const existing = await db
    .select({ id: sessionsTable.id })
    .from(sessionsTable)
    .where(eq(sessionsTable.trackmanReportId, reportId))
    .limit(1);
  if (existing[0]) redirect(`/sessions/${existing[0].id}`);

  let parsed: ParsedReport;
  try {
    const raw = await fetchTrackmanReport(reportId);
    parsed = parseTrackmanReport(raw);
  } catch (e) {
    const msg =
      e instanceof TrackmanError
        ? e.message
        : `No se pudo obtener el reporte: ${(e as Error).message}`;
    return { error: msg };
  }

  let [student] = await db
    .select()
    .from(studentsTable)
    .where(eq(studentsTable.trackmanPlayerId, parsed.player.Id))
    .limit(1);

  if (!student) {
    const parts = (parsed.player.Name || "").trim().split(/\s+/);
    const firstName = parts[0] || "Jugador";
    const lastName = parts.slice(1).join(" ") || "—";
    const inserted = await db
      .insert(studentsTable)
      .values({
        firstName,
        lastName,
        trackmanPlayerId: parsed.player.Id,
        hcp: Number.isFinite(parsed.player.Hcp) ? parsed.player.Hcp : null,
      })
      .returning();
    student = inserted[0];
  }

  const sessionNumber = await nextSessionNumber(student.id);
  const trackmanUrl = rawInput.startsWith("http") ? rawInput : null;

  const [session] = await db
    .insert(sessionsTable)
    .values({
      studentId: student.id,
      sessionNumber,
      sessionDate: parsed.sessionDate,
      trackmanReportId: reportId,
      trackmanUrl,
      focus,
      notes,
      rawJson: parsed.raw,
      status: "draft",
    })
    .returning();

  await persistParsedPayload(session.id, parsed);
  await fetchAndStoreOptimizer(
    session.id,
    reportId,
    parsed.measurementIdsByClub
  );
  scheduleAutoRecommendation(session.id, focus);

  revalidatePath("/");
  redirect(`/sessions/${session.id}`);
}

// ---------------------------------------------------------------------------
// Crear sesión manual (sin URL todavía)
// ---------------------------------------------------------------------------
export async function createEmptySession(
  _prev: NewSessionState,
  formData: FormData
): Promise<NewSessionState> {
  const studentId = String(formData.get("studentId") ?? "").trim();
  const sessionDate =
    String(formData.get("sessionDate") ?? "").trim() ||
    new Date().toISOString().slice(0, 10);
  const focus = String(formData.get("focus") ?? "").trim() || null;
  const notes = String(formData.get("notes") ?? "").trim() || null;

  if (!studentId) return { error: "Selecciona un alumno." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(sessionDate)) {
    return { error: "Fecha inválida." };
  }

  const [student] = await db
    .select()
    .from(studentsTable)
    .where(eq(studentsTable.id, studentId))
    .limit(1);
  if (!student) return { error: "Alumno no encontrado." };

  const sessionNumber = await nextSessionNumber(student.id);

  const [session] = await db
    .insert(sessionsTable)
    .values({
      studentId: student.id,
      sessionNumber,
      sessionDate,
      focus,
      notes,
      status: "draft",
    })
    .returning();

  revalidatePath("/");
  revalidatePath(`/students/${student.id}`);
  redirect(`/sessions/${session.id}`);
}

// ---------------------------------------------------------------------------
// Importar URL de Trackman a una sesión ya existente (sin cambiar sessionNumber)
// ---------------------------------------------------------------------------
export async function attachTrackmanUrlToSession(
  sessionId: string,
  _prev: { error: string } | null,
  formData: FormData
): Promise<{ error: string } | null> {
  const rawInput = String(formData.get("url") ?? "").trim();
  if (!rawInput) return { error: "Pega una URL de Trackman o un reportId." };

  let reportId: string;
  try {
    reportId = extractReportId(rawInput);
  } catch (e) {
    return { error: (e as Error).message };
  }

  const [existing] = await db
    .select({ id: sessionsTable.id, studentId: sessionsTable.studentId })
    .from(sessionsTable)
    .where(eq(sessionsTable.id, sessionId))
    .limit(1);
  if (!existing) return { error: "Sesión no encontrada." };

  // evita colisión si ese reportId ya está en otra sesión
  const [collision] = await db
    .select({ id: sessionsTable.id })
    .from(sessionsTable)
    .where(eq(sessionsTable.trackmanReportId, reportId))
    .limit(1);
  if (collision && collision.id !== sessionId) {
    return {
      error:
        "Ese reporte de Trackman ya está asociado a otra sesión. Abre esa sesión directamente.",
    };
  }

  let parsed: ParsedReport;
  try {
    const raw = await fetchTrackmanReport(reportId);
    parsed = parseTrackmanReport(raw);
  } catch (e) {
    const msg =
      e instanceof TrackmanError
        ? e.message
        : `No se pudo obtener el reporte: ${(e as Error).message}`;
    return { error: msg };
  }

  const trackmanUrl = rawInput.startsWith("http") ? rawInput : null;

  await db
    .update(sessionsTable)
    .set({
      trackmanReportId: reportId,
      trackmanUrl,
      sessionDate: parsed.sessionDate,
      rawJson: parsed.raw,
    })
    .where(eq(sessionsTable.id, sessionId));

  await persistParsedPayload(sessionId, parsed);
  await fetchAndStoreOptimizer(sessionId, reportId, parsed.measurementIdsByClub);

  const [existingFocus] = await db
    .select({ focus: sessionsTable.focus })
    .from(sessionsTable)
    .where(eq(sessionsTable.id, sessionId))
    .limit(1);
  scheduleAutoRecommendation(sessionId, existingFocus?.focus ?? null);

  // vincular alumno al Trackman player id si aún no tiene
  const [student] = await db
    .select({
      id: studentsTable.id,
      trackmanPlayerId: studentsTable.trackmanPlayerId,
    })
    .from(studentsTable)
    .where(eq(studentsTable.id, existing.studentId))
    .limit(1);
  if (student && !student.trackmanPlayerId) {
    await db
      .update(studentsTable)
      .set({ trackmanPlayerId: parsed.player.Id })
      .where(eq(studentsTable.id, student.id));
  }

  revalidatePath(`/sessions/${sessionId}`);
  revalidatePath(`/students/${existing.studentId}`);
  revalidatePath("/");
  return null;
}
