"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { uploadSessionToDrive } from "./actions";

export function DriveCard({
  sessionId,
  driveConnected,
  pdfDriveUrl,
  sessionFolderId,
}: {
  sessionId: string;
  driveConnected: boolean;
  pdfDriveUrl: string | null;
  sessionFolderId: string | null;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [url, setUrl] = useState<string | null>(pdfDriveUrl);

  function upload() {
    setError(null);
    startTransition(async () => {
      const res = await uploadSessionToDrive(sessionId);
      if ("error" in res) {
        setError(res.error);
        return;
      }
      setUrl(res.pdfUrl);
    });
  }

  if (!driveConnected) {
    return (
      <div className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-5">
        <p className="text-xs uppercase tracking-wider text-[color:var(--muted)] mb-2">
          Google Drive
        </p>
        <p className="text-sm text-[color:var(--muted)] mb-3">
          Conecta tu cuenta de Google para subir y compartir los informes
          desde tu Drive.
        </p>
        <Link
          href="/settings/drive"
          className="inline-block rounded-full border border-[color:var(--border)] px-4 py-2 text-sm hover:border-[color:var(--accent)] hover:text-[color:var(--accent)] transition"
        >
          Conectar Drive
        </Link>
      </div>
    );
  }

  const folderUrl = sessionFolderId
    ? `https://drive.google.com/drive/folders/${sessionFolderId}`
    : null;

  return (
    <div className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-5">
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs uppercase tracking-wider text-[color:var(--muted)]">
          Google Drive
        </p>
        {url ? (
          <span className="text-xs text-emerald-400">Subido ✓</span>
        ) : (
          <span className="text-xs text-[color:var(--muted)]">
            Pendiente de subir
          </span>
        )}
      </div>

      {url ? (
        <div className="flex flex-col gap-3">
          <div className="flex gap-2 flex-wrap">
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-[color:var(--accent)] text-black font-semibold px-4 py-2 text-sm hover:brightness-110 transition"
            >
              Ver PDF en Drive ↗
            </a>
            {folderUrl && (
              <a
                href={folderUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full border border-[color:var(--border)] px-4 py-2 text-sm text-[color:var(--muted)] hover:text-[color:var(--foreground)] hover:border-[color:var(--muted)] transition"
              >
                Abrir carpeta ↗
              </a>
            )}
          </div>
          <button
            type="button"
            onClick={upload}
            disabled={pending}
            className="text-xs text-[color:var(--muted)] hover:text-[color:var(--accent)] text-left w-fit disabled:opacity-60"
          >
            {pending ? "Resubiendo…" : "↻ Volver a subir (sobrescribe)"}
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={upload}
          disabled={pending}
          className="rounded-full bg-[color:var(--accent)] text-black font-semibold px-4 py-2 text-sm disabled:opacity-60 hover:brightness-110 transition"
        >
          {pending ? "Subiendo a Drive…" : "Subir PDF a Drive"}
        </button>
      )}

      {error && (
        <p className="mt-3 text-xs text-red-400 whitespace-pre-wrap">
          {error}
        </p>
      )}
    </div>
  );
}
