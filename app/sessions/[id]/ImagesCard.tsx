"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import {
  uploadSessionImagesAction,
  deleteSessionImageAction,
} from "./images/actions";

export interface SessionImage {
  id: string;
  driveFileId: string | null;
  driveUrl: string | null;
  thumbnailUrl: string | null;
  caption: string | null;
}

export function ImagesCard({
  sessionId,
  driveConnected,
  images,
}: {
  sessionId: string;
  driveConnected: boolean;
  images: SessionImage[];
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  function pick() {
    inputRef.current?.click();
  }

  function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setError(null);
    const form = new FormData();
    Array.from(files).forEach((f) => form.append("files", f));
    startTransition(async () => {
      const res = await uploadSessionImagesAction(sessionId, form);
      if ("error" in res) setError(res.error);
      if (inputRef.current) inputRef.current.value = "";
    });
  }

  function remove(imageId: string) {
    if (!confirm("¿Borrar esta imagen? Se elimina también de Drive.")) return;
    setError(null);
    startTransition(async () => {
      const res = await deleteSessionImageAction(imageId, sessionId);
      if ("error" in res) setError(res.error);
    });
  }

  if (!driveConnected) {
    return (
      <div className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-5">
        <p className="text-xs uppercase tracking-wider text-[color:var(--muted)] mb-2">
          Imágenes
        </p>
        <p className="text-sm text-[color:var(--muted)] mb-3">
          Conecta Google Drive para subir fotos (swing, pizarra, apuntes) a
          esta sesión.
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

  return (
    <div className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-5">
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs uppercase tracking-wider text-[color:var(--muted)]">
          Imágenes
        </p>
        <button
          type="button"
          onClick={pick}
          disabled={pending}
          className="rounded-full bg-[color:var(--accent)] text-black font-semibold px-3 py-1.5 text-xs disabled:opacity-60 hover:brightness-110 transition"
        >
          {pending ? "Subiendo…" : "+ Subir fotos"}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={onChange}
        />
      </div>

      {images.length === 0 ? (
        <p className="text-sm text-[color:var(--muted)]">
          Sin imágenes. Sube fotos del swing, la pizarra o apuntes de la
          sesión.
        </p>
      ) : (
        <ul className="grid gap-3 grid-cols-2 md:grid-cols-4">
          {images.map((img) => (
            <li
              key={img.id}
              className="rounded-xl overflow-hidden border border-[color:var(--border)] bg-[color:var(--surface-2)] relative group"
            >
              <a
                href={img.driveUrl ?? "#"}
                target="_blank"
                rel="noopener noreferrer"
              >
                <div className="aspect-square w-full bg-black/30 flex items-center justify-center">
                  {img.thumbnailUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={img.thumbnailUrl}
                      alt={img.caption ?? "imagen"}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-xs text-[color:var(--muted)]">
                      Sin miniatura
                    </span>
                  )}
                </div>
              </a>
              {img.caption && (
                <p className="text-[11px] p-2 text-[color:var(--muted)] truncate">
                  {img.caption}
                </p>
              )}
              <button
                type="button"
                onClick={() => remove(img.id)}
                className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/70 text-white text-xs opacity-0 group-hover:opacity-100 transition"
                title="Borrar"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}

      {error && (
        <p className="mt-3 text-xs text-red-400 whitespace-pre-wrap">
          {error}
        </p>
      )}
    </div>
  );
}
