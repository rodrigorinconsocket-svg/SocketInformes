"use server";

import { revalidatePath } from "next/cache";
import { eq, and } from "drizzle-orm";
import { db } from "@/db/client";
import { wrappedReports, students as studentsTable } from "@/db/schema";
import {
  computeWrappedStats,
  monthRange,
  yearRange,
  newPublicToken,
  type WrappedStats,
} from "@/lib/wrapped/compute";
import { readDriveRecord } from "@/lib/drive/oauth";
import { sendEmailViaGmail } from "@/lib/email/gmail";

type GenerateInput = {
  studentId: string;
  periodType: "month" | "year";
  periodKey: string; // '2026-12' | '2026'
};

export async function generateWrapped({
  studentId,
  periodType,
  periodKey,
}: GenerateInput): Promise<
  | { ok: true; id: string; token: string }
  | { ok: false; error: string }
> {
  if (periodType !== "month" && periodType !== "year") {
    return { ok: false, error: "Tipo de período inválido" };
  }
  const range =
    periodType === "month" ? monthRange(periodKey) : yearRange(periodKey);

  const stats = await computeWrappedStats(
    studentId,
    range.periodStart,
    range.periodEnd,
    range.label
  );

  if (stats.sessionCount === 0) {
    return {
      ok: false,
      error: `No hay sesiones en ${range.label} para este alumno.`,
    };
  }

  const [existing] = await db
    .select()
    .from(wrappedReports)
    .where(
      and(
        eq(wrappedReports.studentId, studentId),
        eq(wrappedReports.periodType, periodType),
        eq(wrappedReports.periodKey, periodKey)
      )
    )
    .limit(1);

  const title = `Wrapped · ${range.label}`;

  if (existing) {
    // Regeneramos stats pero mantenemos status y token actuales
    await db
      .update(wrappedReports)
      .set({
        stats,
        title,
        updatedAt: new Date(),
      })
      .where(eq(wrappedReports.id, existing.id));
    revalidatePath(`/students/${studentId}`);
    return { ok: true, id: existing.id, token: existing.publicToken };
  }

  const token = newPublicToken();
  const [row] = await db
    .insert(wrappedReports)
    .values({
      studentId,
      periodType,
      periodKey,
      periodStart: range.periodStart,
      periodEnd: range.periodEnd,
      title,
      publicToken: token,
      stats,
      status: "draft",
    })
    .returning({ id: wrappedReports.id, token: wrappedReports.publicToken });

  revalidatePath(`/students/${studentId}`);
  return { ok: true, id: row.id, token: row.publicToken };
}

export async function publishWrapped(wrappedId: string, studentId: string) {
  await db
    .update(wrappedReports)
    .set({
      status: "published",
      publishedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(wrappedReports.id, wrappedId));
  revalidatePath(`/students/${studentId}`);
  return { ok: true as const };
}

export async function unpublishWrapped(wrappedId: string, studentId: string) {
  await db
    .update(wrappedReports)
    .set({
      status: "draft",
      updatedAt: new Date(),
    })
    .where(eq(wrappedReports.id, wrappedId));
  revalidatePath(`/students/${studentId}`);
  return { ok: true as const };
}

export async function renderWrappedVideo(
  wrappedId: string
): Promise<
  | { ok: true; videoPath: string }
  | { ok: false; error: string }
> {
  const [w] = await db
    .select()
    .from(wrappedReports)
    .where(eq(wrappedReports.id, wrappedId))
    .limit(1);
  if (!w) return { ok: false, error: "Wrapped no encontrado." };

  const stats = w.stats as WrappedStats;
  const inputProps = {
    firstName: stats.student.firstName,
    periodLabel: stats.periodLabel,
    shotCount: stats.shotCount,
    sessionCount: stats.sessionCount,
    daysActive: stats.daysActive,
    mostActiveWeekday: stats.mostActiveWeekday,
    topClub: stats.topClub,
    longestShot: stats.longestShot
      ? { club: stats.longestShot.club, carry: stats.longestShot.carry }
      : null,
    fastestBallSpeed: stats.fastestBallSpeed
      ? {
          club: stats.fastestBallSpeed.club,
          value: stats.fastestBallSpeed.value,
        }
      : null,
    bestSmash: stats.bestSmash
      ? { club: stats.bestSmash.club, value: stats.bestSmash.value }
      : null,
    improvement: stats.improvement,
    coachName: process.env.COACH_NAME || "Rodrigo",
  };

  try {
    const { renderWrappedMp4 } = await import("@/lib/video/render");
    const result = await renderWrappedMp4(wrappedId, inputProps);
    await db
      .update(wrappedReports)
      .set({
        videoPath: result.publicPath,
        videoRenderedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(wrappedReports.id, wrappedId));
    revalidatePath(`/students/${w.studentId}`);
    return { ok: true, videoPath: result.publicPath };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

export async function deleteWrapped(wrappedId: string, studentId: string) {
  await db.delete(wrappedReports).where(eq(wrappedReports.id, wrappedId));
  revalidatePath(`/students/${studentId}`);
}

export async function emailWrappedToStudent(
  wrappedId: string,
  input: {
    to?: string;
    subject?: string;
    message?: string;
    baseUrl: string; // e.g. window.location.origin
  }
): Promise<
  | { ok: true; to: string; messageId: string }
  | { ok: false; error: string }
> {
  const rec = await readDriveRecord();
  if (!rec) {
    return {
      ok: false,
      error:
        "Conecta Google primero en Ajustes → Google Drive para enviar emails.",
    };
  }

  const [w] = await db
    .select()
    .from(wrappedReports)
    .where(eq(wrappedReports.id, wrappedId))
    .limit(1);

  if (!w) return { ok: false, error: "Wrapped no encontrado." };

  if (w.status !== "published") {
    return {
      ok: false,
      error:
        "Publica el Wrapped antes de enviarlo (así el link funciona para el alumno).",
    };
  }

  const [student] = await db
    .select()
    .from(studentsTable)
    .where(eq(studentsTable.id, w.studentId))
    .limit(1);

  const to = input.to?.trim() || student?.email?.trim() || "";
  if (!to || !/\S+@\S+\.\S+/.test(to)) {
    return { ok: false, error: "Falta un email válido del alumno." };
  }

  const stats = w.stats as WrappedStats;
  const link = `${input.baseUrl.replace(/\/$/, "")}/w/${w.publicToken}`;
  const periodLabel = stats.periodLabel;
  const defaultSubject = `Tu Wrapped de ${periodLabel} en Socket`;
  const defaultBody = `Hola ${student?.firstName ?? ""},

He preparado tu Wrapped de ${periodLabel}: un resumen personal de todo lo que trabajamos este período, con los datos reales de Trackman y tu progreso tiro a tiro.

Ábrelo aquí:
${link}

Dale un scroll tranquilo y me cuentas qué te parece.

Un saludo,
${process.env.COACH_NAME || "Rodrigo"}`;

  const subject = input.subject?.trim() || defaultSubject;
  const body = input.message?.trim() || defaultBody;

  try {
    const res = await sendEmailViaGmail({
      to,
      subject,
      text: body,
      fromName: `${process.env.COACH_NAME || "Rodrigo"} – Socket`,
    });
    revalidatePath(`/students/${w.studentId}`);
    return { ok: true, to, messageId: res.messageId };
  } catch (e) {
    const msg = (e as Error).message;
    if (/insufficient authentication scopes/i.test(msg)) {
      return {
        ok: false,
        error:
          "Falta el permiso 'Enviar email' (gmail.send). Reconéctate en Ajustes → Google Drive.",
      };
    }
    return { ok: false, error: msg };
  }
}
