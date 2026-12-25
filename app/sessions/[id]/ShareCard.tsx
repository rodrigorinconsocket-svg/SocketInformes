"use client";

import { useState, useTransition } from "react";
import { generatePublicLink, revokePublicLink } from "./actions";

export function ShareCard({
  sessionId,
  initialToken,
  baseUrl,
}: {
  sessionId: string;
  initialToken: string | null;
  baseUrl: string;
}) {
  const [token, setToken] = useState<string | null>(initialToken);
  const [copied, setCopied] = useState(false);
  const [pending, startTransition] = useTransition();

  const url = token ? `${baseUrl}/r/${token}` : null;

  function generate() {
    startTransition(async () => {
      const res = await generatePublicLink(sessionId);
      if ("ok" in res) setToken(res.token);
    });
  }

  function revoke() {
    if (!confirm("¿Revocar el link? Dejará de funcionar para quien lo tenga."))
      return;
    startTransition(async () => {
      const res = await revokePublicLink(sessionId);
      if ("ok" in res) setToken(null);
    });
  }

  async function copy() {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  }

  return (
    <div className="rounded-2xl border border-[color:var(--accent)] bg-[color:var(--surface)] p-5">
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs uppercase tracking-wider text-[color:var(--accent)]">
          Landing interactiva
        </p>
        {url && (
          <span className="text-xs text-emerald-400">Link activo</span>
        )}
      </div>
      <p className="text-sm text-[color:var(--muted)] mb-3">
        Genera un link privado con token para que el alumno abra la sesión como
        una web interactiva (dispersión, trayectoria, recomendaciones).
      </p>

      {url ? (
        <div className="flex flex-col gap-3">
          <input
            readOnly
            value={url}
            onClick={(e) => e.currentTarget.select()}
            className="w-full rounded-lg border border-[color:var(--border)] bg-[color:var(--surface-2)] px-3 py-2 text-xs font-mono focus:border-[color:var(--accent)] focus:outline-none"
          />
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={copy}
              className="rounded-full bg-[color:var(--accent)] text-black font-semibold px-4 py-2 text-sm hover:brightness-110 transition"
            >
              {copied ? "✓ Copiado" : "Copiar link"}
            </button>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-[color:var(--border)] px-4 py-2 text-sm hover:border-[color:var(--accent)] hover:text-[color:var(--accent)] transition"
            >
              Abrir ↗
            </a>
            <button
              type="button"
              onClick={revoke}
              disabled={pending}
              className="text-xs text-red-400 hover:underline ml-auto disabled:opacity-60"
            >
              Revocar
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={generate}
          disabled={pending}
          className="rounded-full bg-[color:var(--accent)] text-black font-semibold px-5 py-2 text-sm disabled:opacity-60 hover:brightness-110 transition"
        >
          {pending ? "Generando…" : "Generar link"}
        </button>
      )}
    </div>
  );
}
