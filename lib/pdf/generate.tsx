import { asc, eq } from "drizzle-orm";
import { renderToBuffer } from "@react-pdf/renderer";
import { db } from "@/db/client";
import {
  sessions as sessionsTable,
  sessionClubs as sessionClubsTable,
  shots as shotsTable,
  students as studentsTable,
} from "@/db/schema";
import {
  type PdfClub,
  type PdfShot,
  type SessionReportData,
} from "./SessionReport";
import { qrDataUrl } from "./qr";
import { resolveTemplate, type PdfTemplateKey } from "./registry";
import { getPreviousSessionForSameStudent } from "@/lib/comparison";
import { sessionRecommendations } from "@/db/schema";
import { desc } from "drizzle-orm";

export interface GeneratedPdf {
  buffer: Buffer;
  filename: string;
  studentFolderName: string;
  sessionFolderName: string;
  studentId: string;
  studentFirstName: string;
  studentLastName: string;
  sessionNumber: number;
  sessionDate: string;
}

function slugify(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

export async function generateSessionPdf(
  sessionId: string,
  templateKey: PdfTemplateKey | string = "full",
  options?: { recommendationId?: string | null }
): Promise<GeneratedPdf | null> {
  const template = resolveTemplate(templateKey);
  const [row] = await db
    .select({ session: sessionsTable, student: studentsTable })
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

  const shotRows = await db
    .select()
    .from(shotsTable)
    .where(eq(shotsTable.sessionId, sessionId))
    .orderBy(asc(shotsTable.club), asc(shotsTable.shotIndex));

  const shotsByClub: Record<string, PdfShot[]> = {};
  for (const s of shotRows) {
    const arr = shotsByClub[s.club] ?? (shotsByClub[s.club] = []);
    arr.push({
      index: s.shotIndex,
      carry: s.carry,
      total: s.total,
      carrySide: s.carrySide,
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
    });
  }

  const trackmanQr = row.session.trackmanUrl
    ? await qrDataUrl(row.session.trackmanUrl)
    : undefined;

  const hasLast =
    row.student.lastName && row.student.lastName !== "—";
  const studentFull = `${row.student.firstName}${
    hasLast ? " " + row.student.lastName : ""
  }`.trim();

  const data: SessionReportData = {
    studentName: studentFull,
    hcp: row.student.hcp,
    sessionNumber: row.session.sessionNumber,
    sessionDate: row.session.sessionDate,
    focus: row.session.focus,
    notes: row.session.notes,
    clubs: clubs.map(
      (c): PdfClub => ({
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
        stdevCarry: c.stdevCarry,
        stdevTotal: c.stdevTotal,
      })
    ),
    shotsByClub,
    trackmanUrl: row.session.trackmanUrl,
    trackmanQrDataUrl: trackmanQr,
    generatedAt: new Date().toISOString(),
    coachName: process.env.COACH_NAME || "Rodrigo",
  };

  if (template.key === "compare") {
    const prev = await getPreviousSessionForSameStudent(sessionId);
    if (prev) {
      data.previous = {
        sessionNumber: prev.sessionNumber,
        sessionDate: prev.sessionDate,
        focus: prev.focus,
        clubs: prev.clubs.map((c) => ({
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
          stdevCarry: null,
          stdevTotal: null,
        })),
      };
    }
  }

  if (template.key === "recommendation") {
    const q = db
      .select()
      .from(sessionRecommendations)
      .where(eq(sessionRecommendations.sessionId, sessionId))
      .orderBy(desc(sessionRecommendations.createdAt))
      .limit(1);
    const rows = options?.recommendationId
      ? await db
          .select()
          .from(sessionRecommendations)
          .where(eq(sessionRecommendations.id, options.recommendationId))
          .limit(1)
      : await q;
    const rec = rows[0];
    if (rec) {
      type RecData = NonNullable<SessionReportData["recommendation"]>;
      data.recommendation = {
        goal: rec.goal,
        summary: rec.summary,
        diagnosis: rec.diagnosis,
        exercises: (rec.exercises as RecData["exercises"]) ?? [],
        metricTargets: (rec.metricTargets as RecData["metricTargets"]) ?? [],
        model: rec.model,
        createdAt: rec.createdAt.toISOString(),
      };
    }
  }

  const buffer = await renderToBuffer(template.render(data));

  const slug = slugify(studentFull || "alumno");
  const sN = String(row.session.sessionNumber).padStart(2, "0");
  const tplSuffix = template.key === "full" ? "" : `_${template.slug}`;
  const filename = `Informe${tplSuffix}_${slug}_S${sN}_${row.session.sessionDate}.pdf`;

  const lastSlug = hasLast ? slugify(row.student.lastName) : "";
  const firstSlug = slugify(row.student.firstName);
  const studentFolderName = lastSlug
    ? `${lastSlug}_${firstSlug}`
    : firstSlug;
  const sessionFolderName = `Sesion-${sN}_${row.session.sessionDate}`;

  return {
    buffer,
    filename,
    studentFolderName,
    sessionFolderName,
    studentId: row.student.id,
    studentFirstName: row.student.firstName,
    studentLastName: row.student.lastName,
    sessionNumber: row.session.sessionNumber,
    sessionDate: row.session.sessionDate,
  };
}
