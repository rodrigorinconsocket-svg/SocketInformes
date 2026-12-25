import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { sessions as sessionsTable, sessionViews } from "@/db/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function hashIp(ip: string | null | undefined): string | null {
  if (!ip) return null;
  return createHash("sha256").update(ip).digest("hex").slice(0, 16);
}

export async function POST(
  req: Request,
  ctx: { params: Promise<{ token: string }> }
) {
  const { token } = await ctx.params;
  if (!token || token.length < 10) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const [row] = await db
    .select({
      id: sessionsTable.id,
      studentId: sessionsTable.studentId,
    })
    .from(sessionsTable)
    .where(eq(sessionsTable.publicToken, token))
    .limit(1);
  if (!row) return NextResponse.json({ ok: false }, { status: 404 });

  const ua = req.headers.get("user-agent")?.slice(0, 500) ?? null;
  const ref = req.headers.get("referer")?.slice(0, 500) ?? null;
  const xff = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = xff ?? req.headers.get("x-real-ip") ?? null;

  try {
    const body = (await req
      .json()
      .catch(() => ({}))) as { source?: string };
    await db.insert(sessionViews).values({
      sessionId: row.id,
      studentId: row.studentId,
      userAgent: ua,
      referrer: ref,
      ipHash: hashIp(ip),
      source: body.source === "pdf" ? "pdf" : "landing",
    });
  } catch {
    // no bloqueamos
  }

  return NextResponse.json({ ok: true });
}
