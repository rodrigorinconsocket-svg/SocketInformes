"use server";

import { db } from "@/db/client";
import {
  sessions,
  students,
  sessionImages,
} from "@/db/schema";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { readDriveRecord } from "@/lib/drive/oauth";
import {
  uploadSessionImage as driveUploadImage,
  deleteDriveFile,
} from "@/lib/drive/client";

export type ImageUploadResult =
  | { ok: true; count: number }
  | { error: string };

function slugify(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

const ALLOWED_MIMES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/heic",
]);
const MAX_SIZE = 15 * 1024 * 1024; // 15 MB

export async function uploadSessionImagesAction(
  sessionId: string,
  formData: FormData
): Promise<ImageUploadResult> {
  const rec = await readDriveRecord();
  if (!rec) {
    return {
      error:
        "Para subir imágenes primero conecta Google Drive en Ajustes → Google Drive.",
    };
  }

  const files = formData.getAll("files").filter(
    (f): f is File => f instanceof File && f.size > 0
  );
  if (files.length === 0) return { error: "No se ha seleccionado ninguna imagen." };

  const [row] = await db
    .select({
      session: sessions,
      student: students,
    })
    .from(sessions)
    .innerJoin(students, eq(sessions.studentId, students.id))
    .where(eq(sessions.id, sessionId))
    .limit(1);
  if (!row) return { error: "Sesión no encontrada." };

  const hasLast =
    row.student.lastName && row.student.lastName !== "—";
  const lastSlug = hasLast ? slugify(row.student.lastName) : "";
  const firstSlug = slugify(row.student.firstName);
  const studentFolderName = lastSlug
    ? `${lastSlug}_${firstSlug}`
    : firstSlug;
  const sN = String(row.session.sessionNumber).padStart(2, "0");
  const sessionFolderName = `Sesion-${sN}_${row.session.sessionDate}`;

  // posición final actual
  const positions = await db
    .select({ position: sessionImages.position })
    .from(sessionImages)
    .where(eq(sessionImages.sessionId, sessionId));
  let nextPosition = positions.reduce((a, p) => Math.max(a, p.position), -1) + 1;

  let studentFolderId = row.student.driveFolderId ?? null;
  let sessionFolderId = row.session.imagesDriveFolderId ?? null;

  let count = 0;
  const errors: string[] = [];

  for (const file of files) {
    if (file.size > MAX_SIZE) {
      errors.push(`${file.name}: supera 15 MB.`);
      continue;
    }
    const mime = file.type || "application/octet-stream";
    if (!ALLOWED_MIMES.has(mime)) {
      errors.push(`${file.name}: formato no soportado (${mime}).`);
      continue;
    }

    try {
      const buffer = Buffer.from(await file.arrayBuffer());
      const originalName = slugify(file.name.replace(/\.[^.]+$/, ""));
      const ext = (file.name.match(/\.[^.]+$/)?.[0] || "").toLowerCase();
      const filename = `${originalName || "foto"}${ext}`;

      const up = await driveUploadImage({
        buffer,
        filename,
        mimeType: mime,
        studentFolderName,
        sessionFolderName,
        studentDriveFolderId: studentFolderId,
        sessionDriveFolderId: sessionFolderId,
      });

      await db.insert(sessionImages).values({
        sessionId,
        driveFileId: up.fileId,
        driveUrl: up.webViewLink,
        thumbnailUrl: up.thumbnailLink,
        caption: null,
        position: nextPosition,
        mimeType: mime,
      });

      if (!studentFolderId) {
        await db
          .update(students)
          .set({ driveFolderId: up.studentFolderId })
          .where(eq(students.id, row.student.id));
        studentFolderId = up.studentFolderId;
      }
      if (!sessionFolderId) {
        await db
          .update(sessions)
          .set({ imagesDriveFolderId: up.sessionFolderId })
          .where(eq(sessions.id, sessionId));
        sessionFolderId = up.sessionFolderId;
      }

      nextPosition += 1;
      count += 1;
    } catch (e) {
      errors.push(`${file.name}: ${(e as Error).message}`);
    }
  }

  revalidatePath(`/sessions/${sessionId}`);

  if (count === 0) {
    return {
      error:
        errors.join(" / ") || "No se pudo subir ninguna imagen.",
    };
  }
  return { ok: true, count };
}

export async function deleteSessionImageAction(
  imageId: string,
  sessionId: string
): Promise<{ ok: true } | { error: string }> {
  const [img] = await db
    .select({
      id: sessionImages.id,
      driveFileId: sessionImages.driveFileId,
    })
    .from(sessionImages)
    .where(eq(sessionImages.id, imageId))
    .limit(1);
  if (!img) return { error: "Imagen no encontrada." };

  try {
    if (img.driveFileId) {
      await deleteDriveFile(img.driveFileId);
    }
  } catch (e) {
    return { error: (e as Error).message };
  }

  await db.delete(sessionImages).where(eq(sessionImages.id, imageId));
  revalidatePath(`/sessions/${sessionId}`);
  return { ok: true };
}

export async function updateImageCaptionAction(
  imageId: string,
  sessionId: string,
  caption: string
): Promise<{ ok: true } | { error: string }> {
  const trimmed = caption.trim();
  await db
    .update(sessionImages)
    .set({ caption: trimmed === "" ? null : trimmed })
    .where(eq(sessionImages.id, imageId));
  revalidatePath(`/sessions/${sessionId}`);
  return { ok: true };
}
