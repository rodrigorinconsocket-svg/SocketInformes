"use client";

import { useActionState } from "react";
import { attachTrackmanUrlToSession } from "../new/actions";

export function ImportUrlCard({ sessionId }: { sessionId: string }) {
  const bound = attachTrackmanUrlToSession.bind(null, sessionId);
  const [state, action, pending] = useActionState<
    { error: string } | null,
    FormData
  >(bound, null);

  return (
    <div className="rounded-2xl border border-[color:var(--accent)] bg-[color:var(--surface)] p-5">
      <p className="text-xs uppercase tracking-wider text-[color:var(--accent)] mb-2">
        Importar datos de Trackman
      </p>
      <p className="text-sm text-[color:var(--muted)] mb-3">
        Esta sesión aún no tiene datos. Pega la URL del reporte dinámico
        cuando tengas un rato y rellenamos palos, tiros y dispersión.
      </p>
      <form action={action} className="flex flex-col gap-3">
        <textarea
          name="url"
          rows={2}
          required
          placeholder="https://web-dynamic-reports.trackmangolf.com/?r=..."
          className="w-full rounded-lg border border-[color:var(--border)] bg-[color:var(--surface-2)] px-3 py-2.5 text-sm placeholder:text-zinc-600 focus:border-[color:var(--accent)] focus:outline-none"
        />
        {state?.error && (
          <div className="rounded-lg border border-red-900/50 bg-red-950/40 px-3 py-2 text-sm text-red-300">
            {state.error}
          </div>
        )}
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-[color:var(--accent)] text-black font-semibold px-4 py-2 text-sm disabled:opacity-60 hover:brightness-110 transition w-fit"
        >
          {pending ? "Importando…" : "Importar datos"}
        </button>
      </form>
    </div>
  );
}
