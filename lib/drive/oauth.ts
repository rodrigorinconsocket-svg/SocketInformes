import { google } from "googleapis";
import { db } from "@/db/client";
import { appSettings } from "@/db/schema";
import { eq } from "drizzle-orm";

export const DRIVE_SETTING_KEY = "drive_oauth";
export const DRIVE_ROOT_SETTING_KEY = "drive_root_folder_id";

export const SCOPES = [
  "https://www.googleapis.com/auth/drive.file",
  "https://www.googleapis.com/auth/userinfo.email",
  "https://www.googleapis.com/auth/gmail.send",
];

export type DriveOAuthRecord = {
  refreshToken: string;
  email: string | null;
  connectedAt: string;
};

export function getOAuth2Client() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI;
  if (!clientId || !clientSecret || !redirectUri) {
    throw new Error(
      "Faltan variables de Google OAuth (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET / GOOGLE_REDIRECT_URI)."
    );
  }
  return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
}

export function buildAuthUrl(state: string): string {
  const client = getOAuth2Client();
  return client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: SCOPES,
    state,
    include_granted_scopes: true,
  });
}

export async function readDriveRecord(): Promise<DriveOAuthRecord | null> {
  const [row] = await db
    .select()
    .from(appSettings)
    .where(eq(appSettings.key, DRIVE_SETTING_KEY))
    .limit(1);
  return (row?.value as DriveOAuthRecord | null) ?? null;
}

export async function writeDriveRecord(rec: DriveOAuthRecord): Promise<void> {
  const payload = {
    key: DRIVE_SETTING_KEY,
    value: rec,
    updatedAt: new Date(),
  };
  const existing = await db
    .select({ key: appSettings.key })
    .from(appSettings)
    .where(eq(appSettings.key, DRIVE_SETTING_KEY))
    .limit(1);
  if (existing.length) {
    await db
      .update(appSettings)
      .set({ value: rec, updatedAt: new Date() })
      .where(eq(appSettings.key, DRIVE_SETTING_KEY));
  } else {
    await db.insert(appSettings).values(payload);
  }
}

export async function clearDriveRecord(): Promise<void> {
  await db.delete(appSettings).where(eq(appSettings.key, DRIVE_SETTING_KEY));
}

export async function getAuthenticatedClient() {
  const rec = await readDriveRecord();
  if (!rec?.refreshToken) {
    throw new Error("Google Drive aún no está conectado.");
  }
  const client = getOAuth2Client();
  client.setCredentials({ refresh_token: rec.refreshToken });
  return client;
}

export async function readRootFolderId(): Promise<string | null> {
  const [row] = await db
    .select()
    .from(appSettings)
    .where(eq(appSettings.key, DRIVE_ROOT_SETTING_KEY))
    .limit(1);
  const v = row?.value as { id?: string } | null;
  return v?.id ?? null;
}

export async function writeRootFolderId(id: string): Promise<void> {
  const existing = await db
    .select({ key: appSettings.key })
    .from(appSettings)
    .where(eq(appSettings.key, DRIVE_ROOT_SETTING_KEY))
    .limit(1);
  if (existing.length) {
    await db
      .update(appSettings)
      .set({ value: { id }, updatedAt: new Date() })
      .where(eq(appSettings.key, DRIVE_ROOT_SETTING_KEY));
  } else {
    await db.insert(appSettings).values({
      key: DRIVE_ROOT_SETTING_KEY,
      value: { id },
      updatedAt: new Date(),
    });
  }
}
