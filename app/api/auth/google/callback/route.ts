import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { google } from "googleapis";
import { getOAuth2Client, writeDriveRecord } from "@/lib/drive/oauth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function base(): string {
  return process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3001";
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const error = url.searchParams.get("error");

  const jar = await cookies();
  const expectedState = jar.get("gdrive_oauth_state")?.value;
  jar.delete("gdrive_oauth_state");

  if (error) {
    return NextResponse.redirect(
      `${base()}/settings/drive?error=${encodeURIComponent(error)}`
    );
  }
  if (!code || !state || state !== expectedState) {
    return NextResponse.redirect(
      `${base()}/settings/drive?error=${encodeURIComponent(
        "Estado OAuth inválido. Vuelve a intentarlo."
      )}`
    );
  }

  try {
    const oauth2Client = getOAuth2Client();
    const { tokens } = await oauth2Client.getToken(code);
    if (!tokens.refresh_token) {
      return NextResponse.redirect(
        `${base()}/settings/drive?error=${encodeURIComponent(
          "Google no devolvió refresh_token. Revoca el acceso en https://myaccount.google.com/permissions y vuelve a conectar."
        )}`
      );
    }

    oauth2Client.setCredentials(tokens);
    const oauth2 = google.oauth2({ version: "v2", auth: oauth2Client });
    const info = await oauth2.userinfo.get();
    const email = info.data.email ?? null;

    const allowed = process.env.GOOGLE_ALLOWED_EMAIL;
    if (allowed && email && email.toLowerCase() !== allowed.toLowerCase()) {
      return NextResponse.redirect(
        `${base()}/settings/drive?error=${encodeURIComponent(
          `Esta cuenta no está autorizada (${email}). Usa ${allowed}.`
        )}`
      );
    }

    await writeDriveRecord({
      refreshToken: tokens.refresh_token,
      email,
      connectedAt: new Date().toISOString(),
    });

    return NextResponse.redirect(`${base()}/settings/drive?connected=1`);
  } catch (e) {
    return NextResponse.redirect(
      `${base()}/settings/drive?error=${encodeURIComponent((e as Error).message)}`
    );
  }
}
