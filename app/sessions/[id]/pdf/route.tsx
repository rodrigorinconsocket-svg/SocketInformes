import { generateSessionPdf } from "@/lib/pdf/generate";
import { db } from "@/db/client";
import { sessionPdfs } from "@/db/schema";
import { resolveTemplate } from "@/lib/pdf/registry";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id } = await ctx.params;
  const url = new URL(req.url);
  const template = url.searchParams.get("template") ?? "full";
  const recId = url.searchParams.get("recId");
  const from = url.searchParams.get("from");
  const result = await generateSessionPdf(id, template, {
    recommendationId: recId,
  });
  if (!result) return new Response("Not found", { status: 404 });

  if (from === "landing") {
    const tpl = resolveTemplate(template);
    try {
      await db.insert(sessionPdfs).values({
        sessionId: id,
        studentId: result.studentId,
        templateKey: tpl.key,
        templateLabel: tpl.label,
        action: "download",
        filename: result.filename,
      });
    } catch {
      // no bloqueamos la descarga
    }
  }

  return new Response(result.buffer as unknown as BodyInit, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${result.filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
