import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { randomBytes } from "node:crypto";
import { buildAuthUrl } from "@/lib/drive/oauth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const state = randomBytes(24).toString("hex");
    const authUrl = buildAuthUrl(state);
    const jar = await cookies();
    jar.set("gdrive_oauth_state", state, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 10, // 10 min
    });
    return NextResponse.redirect(authUrl);
  } catch (e) {
    return new NextResponse(
      `Google OAuth no configurado: ${(e as Error).message}`,
      { status: 500 }
    );
  }
}
