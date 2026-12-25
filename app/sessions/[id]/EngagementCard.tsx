import { desc, eq, and } from "drizzle-orm";
import { db } from "@/db/client";
import { sessionViews, sessionPdfs } from "@/db/schema";

export async function EngagementCard({
  sessionId,
  hasPublicLink,
}: {
  sessionId: string;
  hasPublicLink: boolean;
}) {
  if (!hasPublicLink) {
    return (
      <div className="rounded-2xl border border-dashed border-[color:var(--border)] bg-[color:var(--surface)] p-5 text-sm text-[color:var(--muted)]">
        Genera el link público (Landing interactiva) para empezar a medir si
        el alumno lo abre.
      </div>
    );
  }

  const views = await db
    .select()
    .from(sessionViews)
    .where(eq(sessionViews.sessionId, sessionId))
    .orderBy(desc(sessionViews.viewedAt));

  const landingViews = views.filter((v) => v.source === "landing");
  const uniqueByDay = new Set(
    landingViews.map((v) => new Date(v.viewedAt).toISOString().slice(0, 10))
  );
  const first = landingViews[landingViews.length - 1];
  const last = landingViews[0];

  const downloads = await db
    .select()
    .from(sessionPdfs)
    .where(
      and(
        eq(sessionPdfs.sessionId, sessionId),
        eq(sessionPdfs.action, "download")
      )
    )
    .orderBy(desc(sessionPdfs.createdAt));

  return (
    <div className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-5">
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs uppercase tracking-wider text-[color:var(--muted)]">
          Engagement del alumno
        </p>
        {landingViews.length > 0 ? (
          <span className="text-xs text-emerald-400">Ha abierto el link</span>
        ) : (
          <span className="text-xs text-[color:var(--muted)]">
            Aún no lo ha abierto
          </span>
        )}
      </div>

      <div className="grid gap-3 grid-cols-2 md:grid-cols-4">
        <Stat label="Vistas landing" value={String(landingViews.length)} />
        <Stat label="Días distintos" value={String(uniqueByDay.size)} />
        <Stat
          label="Primera vez"
          value={first ? relative(new Date(first.viewedAt)) : "—"}
        />
        <Stat
          label="Última vez"
          value={last ? relative(new Date(last.viewedAt)) : "—"}
        />
      </div>

      {downloads.length > 0 && (
        <p className="text-xs text-[color:var(--muted)] mt-4">
          Descargó el PDF {downloads.length}{" "}
          {downloads.length === 1 ? "vez" : "veces"} desde la landing (última:{" "}
          {relative(new Date(downloads[0].createdAt))}).
        </p>
      )}

      {views.length > 0 && (
        <details className="mt-4">
          <summary className="text-xs text-[color:var(--muted)] cursor-pointer hover:text-[color:var(--foreground)]">
            Ver detalle de visitas
          </summary>
          <ul className="mt-2 flex flex-col gap-1 text-xs">
            {views.slice(0, 20).map((v) => (
              <li key={v.id} className="text-[color:var(--muted)]">
                {new Date(v.viewedAt).toLocaleString("es-ES")} ·{" "}
                {shortUserAgent(v.userAgent)}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[color:var(--border)] bg-[color:var(--surface-2)] p-3">
      <p className="text-[10px] uppercase tracking-wider text-[color:var(--muted)]">
        {label}
      </p>
      <p className="text-lg font-semibold mt-1">{value}</p>
    </div>
  );
}

function relative(d: Date): string {
  const diff = Date.now() - d.getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "ahora";
  if (m < 60) return `hace ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `hace ${h} h`;
  const days = Math.floor(h / 24);
  if (days < 7) return `hace ${days} d`;
  return d.toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "short",
  });
}

function shortUserAgent(ua: string | null): string {
  if (!ua) return "desconocido";
  if (/iPhone/i.test(ua)) return "iPhone";
  if (/iPad/i.test(ua)) return "iPad";
  if (/Android/i.test(ua)) return "Android";
  if (/Macintosh/i.test(ua)) return "Mac";
  if (/Windows/i.test(ua)) return "Windows";
  if (/Linux/i.test(ua)) return "Linux";
  return "navegador";
}
