import { desc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { sessionPdfs } from "@/db/schema";

export async function PdfHistoryCard({ sessionId }: { sessionId: string }) {
  const rows = await db
    .select()
    .from(sessionPdfs)
    .where(eq(sessionPdfs.sessionId, sessionId))
    .orderBy(desc(sessionPdfs.createdAt));

  if (rows.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-[color:var(--border)] bg-[color:var(--surface)] p-5 text-sm text-[color:var(--muted)]">
        Aún no se ha enviado ni subido ningún PDF de esta sesión.
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-5">
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs uppercase tracking-wider text-[color:var(--muted)]">
          Informes enviados / subidos
        </p>
        <span className="text-xs text-[color:var(--muted)]">
          {rows.length} total
        </span>
      </div>
      <ul className="flex flex-col gap-2">
        {rows.map((r) => (
          <li
            key={r.id}
            className="rounded-xl border border-[color:var(--border)] bg-[color:var(--surface-2)] px-4 py-3 flex items-start gap-3"
          >
            <ActionBadge action={r.action} />
            <div className="flex-1 min-w-0">
              <p className="text-sm">
                <span className="font-semibold">
                  {r.templateLabel ?? r.templateKey}
                </span>
                {r.action === "email" && r.emailTo && (
                  <span className="text-[color:var(--muted)]">
                    {" "}
                    → {r.emailTo}
                  </span>
                )}
              </p>
              <p className="text-xs text-[color:var(--muted)] mt-0.5">
                {new Date(r.createdAt).toLocaleString("es-ES")}
                {r.filename ? ` · ${r.filename}` : ""}
              </p>
            </div>
            {r.driveUrl && (
              <a
                href={r.driveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-[color:var(--accent)] hover:underline whitespace-nowrap"
              >
                Abrir ↗
              </a>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function ActionBadge({ action }: { action: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    email: {
      label: "Email",
      cls: "bg-emerald-950/40 text-emerald-300 border-emerald-900/50",
    },
    drive: {
      label: "Drive",
      cls: "bg-blue-950/40 text-blue-300 border-blue-900/50",
    },
    download: {
      label: "Descarga",
      cls: "bg-zinc-800 text-zinc-300 border-zinc-700",
    },
  };
  const m = map[action] ?? map.download;
  return (
    <span
      className={`text-[10px] uppercase tracking-wider rounded-full border px-2 py-0.5 ${m.cls} shrink-0`}
    >
      {m.label}
    </span>
  );
}
