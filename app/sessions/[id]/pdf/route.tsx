import { generateSessionPdf } from "@/lib/pdf/generate";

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
  const result = await generateSessionPdf(id, template, {
    recommendationId: recId,
  });
  if (!result) return new Response("Not found", { status: 404 });

  return new Response(result.buffer as unknown as BodyInit, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${result.filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
