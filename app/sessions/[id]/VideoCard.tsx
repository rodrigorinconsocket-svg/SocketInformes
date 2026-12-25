"use client";

import { useState, useTransition } from "react";
import { renderSessionVideo } from "./actions";

export function VideoCard({
  sessionId,
  initialVideoPath,
  initialRenderedAt,
}: {
  sessionId: string;
  initialVideoPath: string | null;
  initialRenderedAt: Date | string | null;
}) {
  const [videoPath, setVideoPath] = useState(initialVideoPath);
  const [renderedAt, setRenderedAt] = useState<Date | string | null>(
    initialRenderedAt
  );
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onRender() {
    setError(null);
    setStatus("Renderizando vídeo… puede tardar 30-60s.");
    startTransition(async () => {
      const result = await renderSessionVideo(sessionId);
      if (result.ok) {
        // Cache-busting: añade timestamp al path
        setVideoPath(`${result.videoPath}?t=${Date.now()}`);
        setRenderedAt(new Date());
        setStatus("Vídeo listo.");
      } else {
        setError(result.error);
        setStatus(null);
      }
    });
  }

  return (
    <div className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-5">
      <div className="flex items-center justify-between mb-3 gap-3 flex-wrap">
        <div>
          <p className="text-xs uppercase tracking-wider text-[color:var(--muted)]">
            Vídeo de la sesión
          </p>
          <p className="text-sm text-[color:var(--muted)] mt-1">
            Vertical 9:16 · 36s · sin audio · listo para Stories/Reels.
          </p>
        </div>
        <button
          type="button"
          onClick={onRender}
          disabled={pending}
          className="px-4 py-1.5 rounded-full bg-fuchsia-500 text-fuchsia-950 text-sm font-semibold hover:brightness-110 transition disabled:opacity-50"
        >
          {pending
            ? "Renderizando…"
            : videoPath
            ? "Re-renderizar"
            : "Generar vídeo"}
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm mb-3">
          {error}
        </div>
      )}
      {status && !error && (
        <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm mb-3">
          {status}
        </div>
      )}

      {videoPath ? (
        <div className="flex flex-col items-start gap-3">
          <video
            key={videoPath}
            src={videoPath}
            controls
            playsInline
            className="rounded-xl bg-black"
            style={{ maxHeight: 520, aspectRatio: "9 / 16" }}
          />
          <div className="flex items-center gap-3 text-xs">
            <a
              href={videoPath}
              download
              className="underline text-fuchsia-300 hover:text-fuchsia-200"
            >
              Descargar .mp4
            </a>
            {renderedAt && (
              <span className="text-[color:var(--muted)]">
                Renderizado el{" "}
                {new Date(renderedAt).toLocaleString("es-ES", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            )}
          </div>
        </div>
      ) : (
        <p className="text-sm text-[color:var(--muted)]">
          Aún no has generado el vídeo. Pulsa <strong>Generar vídeo</strong>{" "}
          para crear uno con los datos de esta sesión.
        </p>
      )}
    </div>
  );
}
