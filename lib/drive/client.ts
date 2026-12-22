import { google, drive_v3 } from "googleapis";
import { Readable } from "node:stream";
import {
  getAuthenticatedClient,
  readRootFolderId,
  writeRootFolderId,
} from "./oauth";

const FOLDER_MIME = "application/vnd.google-apps.folder";

function driveClient(auth: Awaited<ReturnType<typeof getAuthenticatedClient>>) {
  return google.drive({ version: "v3", auth });
}

/** Devuelve la carpeta por nombre bajo parentId (o en 'root'), o null si no existe. */
async function findFolder(
  drive: drive_v3.Drive,
  name: string,
  parentId: string
): Promise<string | null> {
  const safeName = name.replace(/'/g, "\\'");
  const res = await drive.files.list({
    q: `name='${safeName}' and mimeType='${FOLDER_MIME}' and '${parentId}' in parents and trashed=false`,
    fields: "files(id,name)",
    pageSize: 1,
    spaces: "drive",
  });
  return res.data.files?.[0]?.id ?? null;
}

async function createFolder(
  drive: drive_v3.Drive,
  name: string,
  parentId: string
): Promise<string> {
  const res = await drive.files.create({
    requestBody: { name, mimeType: FOLDER_MIME, parents: [parentId] },
    fields: "id",
  });
  if (!res.data.id) throw new Error("No se pudo crear la carpeta en Drive");
  return res.data.id;
}

async function getOrCreateFolder(
  drive: drive_v3.Drive,
  name: string,
  parentId: string
): Promise<string> {
  const found = await findFolder(drive, name, parentId);
  if (found) return found;
  return createFolder(drive, name, parentId);
}

export interface UploadPdfOptions {
  pdfBuffer: Buffer;
  filename: string;
  studentFolderName: string; // "Apellido_Nombre"
  sessionFolderName: string; // "Sesion-01_2026-12-03"
  /** Si lo tienes, acelera: salta la búsqueda del folder del alumno. */
  studentDriveFolderId?: string | null;
  /** Si lo tienes, acelera: salta la búsqueda del folder de la sesión. */
  sessionDriveFolderId?: string | null;
}

export interface UploadPdfResult {
  fileId: string;
  webViewLink: string;
  studentFolderId: string;
  sessionFolderId: string;
}

export async function uploadSessionPdf(
  opts: UploadPdfOptions
): Promise<UploadPdfResult> {
  const auth = await getAuthenticatedClient();
  const drive = driveClient(auth);

  // 1. Root del socketInformes bajo "My Drive"
  const rootName = process.env.DRIVE_ROOT_FOLDER_NAME || "socketInformes";
  let rootId = await readRootFolderId();
  if (!rootId) {
    rootId = await getOrCreateFolder(drive, rootName, "root");
    await writeRootFolderId(rootId);
  }

  // 2. Alumnos/
  const alumnosFolderId = await getOrCreateFolder(drive, "Alumnos", rootId);

  // 3. Carpeta del alumno
  let studentFolderId =
    opts.studentDriveFolderId ||
    (await getOrCreateFolder(drive, opts.studentFolderName, alumnosFolderId));

  // 4. Carpeta de la sesión
  let sessionFolderId =
    opts.sessionDriveFolderId ||
    (await getOrCreateFolder(drive, opts.sessionFolderName, studentFolderId));

  // 5. Buscar PDF existente con ese nombre y sobrescribir (updateMedia), o crear nuevo
  const existing = await drive.files.list({
    q: `name='${opts.filename.replace(/'/g, "\\'")}' and '${sessionFolderId}' in parents and trashed=false`,
    fields: "files(id)",
    pageSize: 1,
    spaces: "drive",
  });
  const existingId = existing.data.files?.[0]?.id ?? null;

  const media = {
    mimeType: "application/pdf",
    body: Readable.from(opts.pdfBuffer),
  };

  let fileId: string;
  let webViewLink: string;

  if (existingId) {
    const res = await drive.files.update({
      fileId: existingId,
      media,
      fields: "id, webViewLink",
    });
    fileId = res.data.id!;
    webViewLink = res.data.webViewLink!;
  } else {
    const res = await drive.files.create({
      requestBody: {
        name: opts.filename,
        parents: [sessionFolderId],
        mimeType: "application/pdf",
      },
      media,
      fields: "id, webViewLink",
    });
    fileId = res.data.id!;
    webViewLink = res.data.webViewLink!;
  }

  return { fileId, webViewLink, studentFolderId, sessionFolderId };
}

export interface UploadImageOptions {
  buffer: Buffer;
  filename: string;
  mimeType: string;
  studentFolderName: string;
  sessionFolderName: string;
  studentDriveFolderId?: string | null;
  sessionDriveFolderId?: string | null;
}

export interface UploadImageResult {
  fileId: string;
  webViewLink: string;
  thumbnailLink: string | null;
  studentFolderId: string;
  sessionFolderId: string;
}

export async function uploadSessionImage(
  opts: UploadImageOptions
): Promise<UploadImageResult> {
  const auth = await getAuthenticatedClient();
  const drive = driveClient(auth);

  const rootName = process.env.DRIVE_ROOT_FOLDER_NAME || "socketInformes";
  let rootId = await readRootFolderId();
  if (!rootId) {
    rootId = await getOrCreateFolder(drive, rootName, "root");
    await writeRootFolderId(rootId);
  }

  const alumnosFolderId = await getOrCreateFolder(drive, "Alumnos", rootId);

  const studentFolderId =
    opts.studentDriveFolderId ||
    (await getOrCreateFolder(drive, opts.studentFolderName, alumnosFolderId));

  const sessionFolderId =
    opts.sessionDriveFolderId ||
    (await getOrCreateFolder(drive, opts.sessionFolderName, studentFolderId));

  // Si ya existe por nombre, le añadimos timestamp para no sobrescribir fotos
  const existing = await drive.files.list({
    q: `name='${opts.filename.replace(/'/g, "\\'")}' and '${sessionFolderId}' in parents and trashed=false`,
    fields: "files(id)",
    pageSize: 1,
    spaces: "drive",
  });
  const finalName = existing.data.files?.length
    ? `${opts.filename.replace(/(\.[^.]+)?$/, `_${Date.now()}$1`)}`
    : opts.filename;

  const res = await drive.files.create({
    requestBody: {
      name: finalName,
      parents: [sessionFolderId],
      mimeType: opts.mimeType,
    },
    media: {
      mimeType: opts.mimeType,
      body: Readable.from(opts.buffer),
    },
    fields: "id, webViewLink, thumbnailLink",
  });

  return {
    fileId: res.data.id!,
    webViewLink: res.data.webViewLink!,
    thumbnailLink: res.data.thumbnailLink ?? null,
    studentFolderId,
    sessionFolderId,
  };
}

export async function deleteDriveFile(fileId: string): Promise<void> {
  const auth = await getAuthenticatedClient();
  const drive = driveClient(auth);
  try {
    await drive.files.delete({ fileId });
  } catch (e) {
    // si ya no existe en Drive no bloqueamos el borrado local
    const err = e as { code?: number };
    if (err.code !== 404) throw e;
  }
}

export async function getConnectedEmail(): Promise<string | null> {
  try {
    const auth = await getAuthenticatedClient();
    const oauth2 = google.oauth2({ version: "v2", auth });
    const res = await oauth2.userinfo.get();
    return res.data.email ?? null;
  } catch {
    return null;
  }
}
