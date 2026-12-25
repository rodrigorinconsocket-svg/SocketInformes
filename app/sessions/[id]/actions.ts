"use server";

import { db } from "@/db/client";
import { sessions, students, sessionPdfs } from "@/db/schema";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { generateSessionPdf } from "@/lib/pdf/generate";
import { uploadSessionPdf } from "@/lib/drive/client";
import { readDriveRecord } from "@/lib/drive/oauth";
import { sendEmailViaGmail } from "@/lib/email/gmail";
import { resolveTemplate } from "@/lib/pdf/registry";
import { fmtDate } from "@/lib/format";
import { randomBytes } from "node:crypto";
import { computeSessionVideoStats } from "@/lib/video/session-stats";

export type SessionMetaField = "focus" | "notes";

// ---------------------------------------------------------------------------
// Borrar sesión (cascada por FK: shots, clubs, pdfs, views, recs, images)
// ---------------------------------------------------------------------------

export async function deleteSession(
  sessionId: string
): Promise<{ ok: true; studentId: string } | { error: string }> {
  const [existing] = await db
    .select({ id: sessions.id, studentId: sessions.studentId })
    .from(sessions)
    .where(eq(sessions.id, sessionId))
    .limit(1);
  if (!existing) return { error: "Sesión no encontrada." };

  try {
    await db.delete(sessions).where(eq(sessions.id, sessionId));
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath("/");
  revalidatePath(`/students/${existing.studentId}`);
  return { ok: true, studentId: existing.studentId };
}

export async function updateSessionMeta(
  sessionId: string,
  field: SessionMetaField,
  value: string
): Promise<{ ok: true; value: string | null } | { error: string }> {
  if (field !== "focus" && field !== "notes") {
    return { error: "Campo no permitido." };
  }
  const trimmed = value.trim();
  const toStore = trimmed === "" ? null : trimmed;

  try {
    await db
      .update(sessions)
      .set({ [field]: toStore })
      .where(eq(sessions.id, sessionId));
  } catch (e) {
    return { error: (e as Error).message };
  }

  revalidatePath(`/sessions/${sessionId}`);
  return { ok: true, value: toStore };
}

export type UploadToDriveResult =
  | { ok: true; pdfUrl: string }
  | { error: string };

export async function uploadSessionToDrive(
  sessionId: string
): Promise<UploadToDriveResult> {
  const rec = await readDriveRecord();
  if (!rec) {
    return {
      error:
        "Google Drive aún no está conectado. Conéctalo en Ajustes → Google Drive.",
    };
  }

  const pdf = await generateSessionPdf(sessionId);
  if (!pdf) return { error: "Sesión no encontrada." };

  // Si ya tenemos el folder del alumno/sesión cacheados, los pasamos para ahorrar búsquedas
  const [sessionRow] = await db
    .select({
      imagesDriveFolderId: sessions.imagesDriveFolderId,
    })
    .from(sessions)
    .where(eq(sessions.id, sessionId))
    .limit(1);

  const [studentRow] = await db
    .select({ driveFolderId: students.driveFolderId })
    .from(students)
    .where(eq(students.id, pdf.studentId))
    .limit(1);

  let result;
  try {
    result = await uploadSessionPdf({
      pdfBuffer: pdf.buffer,
      filename: pdf.filename,
      studentFolderName: pdf.studentFolderName,
      sessionFolderName: pdf.sessionFolderName,
      studentDriveFolderId: studentRow?.driveFolderId ?? null,
      sessionDriveFolderId: sessionRow?.imagesDriveFolderId ?? null,
    });
  } catch (e) {
    return { error: `No se pudo subir a Drive: ${(e as Error).message}` };
  }

  await db
    .update(sessions)
    .set({
      pdfDriveId: result.fileId,
      pdfDriveUrl: result.webViewLink,
      imagesDriveFolderId: result.sessionFolderId,
      status: "delivered",
      deliveredAt: new Date(),
    })
    .where(eq(sessions.id, sessionId));

  if (!studentRow?.driveFolderId) {
    await db
      .update(students)
      .set({ driveFolderId: result.studentFolderId })
      .where(eq(students.id, pdf.studentId));
  }

  const template = resolveTemplate("full");
  await db.insert(sessionPdfs).values({
    sessionId,
    studentId: pdf.studentId,
    templateKey: template.key,
    templateLabel: template.label,
    action: "drive",
    driveFileId: result.fileId,
    driveUrl: result.webViewLink,
    filename: pdf.filename,
  });

  revalidatePath(`/sessions/${sessionId}`);
  revalidatePath(`/students/${pdf.studentId}`);
  revalidatePath("/");
  return { ok: true, pdfUrl: result.webViewLink };
}

// ---------------------------------------------------------------------------
// Enviar PDF por email al alumno
// ---------------------------------------------------------------------------

export type EmailSessionPdfResult =
  | { ok: true; to: string; messageId: string }
  | { error: string };

export async function emailSessionPdf(
  sessionId: string,
  input: {
    templateKey: string;
    to: string;
    subject?: string;
    message?: string;
  }
): Promise<EmailSessionPdfResult> {
  const rec = await readDriveRecord();
  if (!rec) {
    return {
      error:
        "Conecta Google primero en Ajustes → Google Drive. Asegúrate de que la cuenta tiene activo el permiso 'Enviar email' (gmail.send).",
    };
  }

  const to = input.to.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
    return { error: "Email de destino inválido." };
  }

  const pdf = await generateSessionPdf(sessionId, input.templateKey);
  if (!pdf) return { error: "Sesión no encontrada." };

  const template = resolveTemplate(input.templateKey);

  const defaultSubject = `Informe de tu sesión del ${fmtDate(
    pdf.sessionDate
  )} (#${pdf.sessionNumber})`;
  const defaultBody = `Hola ${pdf.studentFirstName},

Aquí te paso el informe de la sesión del ${fmtDate(
    pdf.sessionDate
  )} en Socket. Léelo con calma, me cuentas qué te parece y lo trabajamos la próxima clase.

Un saludo,
${process.env.COACH_NAME || "Rodrigo"}`;

  const subject = input.subject?.trim() || defaultSubject;
  const body = input.message?.trim() || defaultBody;

  let sendRes;
  try {
    sendRes = await sendEmailViaGmail({
      to,
      subject,
      text: body,
      fromName: `${process.env.COACH_NAME || "Rodrigo"} – socketInformes`,
      attachments: [
        {
          filename: pdf.filename,
          content: pdf.buffer,
          contentType: "application/pdf",
        },
      ],
    });
  } catch (e) {
    const msg = (e as Error).message;
    if (/insufficient authentication scopes/i.test(msg)) {
      return {
        error:
          "Tu autorización no incluye gmail.send. Añade el scope en Google Cloud → Acceso a los datos y vuelve a conectar la cuenta.",
      };
    }
    return { error: `No se pudo enviar el email: ${msg}` };
  }

  await db.insert(sessionPdfs).values({
    sessionId,
    studentId: pdf.studentId,
    templateKey: template.key,
    templateLabel: template.label,
    action: "email",
    emailTo: to,
    emailSubject: subject,
    gmailMessageId: sendRes.messageId,
    filename: pdf.filename,
  });

  revalidatePath(`/sessions/${sessionId}`);
  revalidatePath(`/students/${pdf.studentId}`);
  return { ok: true, to, messageId: sendRes.messageId };
}

// ---------------------------------------------------------------------------
// Link público de la sesión (landing interactiva en /r/[token])
// ---------------------------------------------------------------------------

export type PublicLinkResult =
  | { ok: true; token: string | null }
  | { error: string };

export async function generatePublicLink(
  sessionId: string
): Promise<PublicLinkResult> {
  const token = randomBytes(24).toString("base64url");
  try {
    await db
      .update(sessions)
      .set({ publicToken: token })
      .where(eq(sessions.id, sessionId));
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath(`/sessions/${sessionId}`);
  return { ok: true, token };
}

export async function revokePublicLink(
  sessionId: string
): Promise<PublicLinkResult> {
  try {
    await db
      .update(sessions)
      .set({ publicToken: null })
      .where(eq(sessions.id, sessionId));
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath(`/sessions/${sessionId}`);
  return { ok: true, token: null };
}

// ---------------------------------------------------------------------------
// Vídeo Remotion por sesión
// ---------------------------------------------------------------------------

export type RenderSessionVideoResult =
  | { ok: true; videoPath: string }
  | { ok: false; error: string };

function sessionDateLabel(date: string): string {
  const d = new Date(date + "T12:00:00Z");
  if (Number.isNaN(d.getTime())) return date;
  return d.toLocaleDateString("es-ES", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export async function renderSessionVideo(
  sessionId: string
): Promise<RenderSessionVideoResult> {
  const stats = await computeSessionVideoStats(sessionId);
  if (!stats) return { ok: false, error: "Sesión no encontrada." };
  if (stats.totalShots === 0) {
    return {
      ok: false,
      error: "La sesión aún no tiene datos de tiros.",
    };
  }

  const inputProps = {
    firstName: stats.firstName,
    sessionNumber: stats.sessionNumber,
    sessionDateLabel: sessionDateLabel(stats.sessionDate),
    totalShots: stats.totalShots,
    clubsCount: stats.clubsCount,
    topClubs: stats.topClubs.map((c) => ({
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
      avgFaceAngle: c.avgFaceAngle,
      avgFaceToPath: c.avgFaceToPath,
      avgMaxHeight: c.avgMaxHeight,
      avgHangTime: c.avgHangTime,
      bestCarry: c.bestCarry,
    })),
    longestShot: stats.longestShot,
    fastestBall: stats.fastestBall,
    bestSmash: stats.bestSmash,
    coachName: stats.coachName,
  };

  try {
    const { renderSessionMp4 } = await import("@/lib/video/render");
    const result = await renderSessionMp4(sessionId, inputProps);
    await db
      .update(sessions)
      .set({
        videoPath: result.publicPath,
        videoRenderedAt: new Date(),
      })
      .where(eq(sessions.id, sessionId));
    revalidatePath(`/sessions/${sessionId}`);
    return { ok: true, videoPath: result.publicPath };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}
