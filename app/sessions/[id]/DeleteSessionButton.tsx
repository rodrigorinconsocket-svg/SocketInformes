"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteSession } from "./actions";

export function DeleteSessionButton({
  sessionId,
  sessionNumber,
  studentFirstName,
}: {
  sessionId: string;
  sessionNumber: number;
  studentFirstName: string;
}) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function onConfirm() {
    setError(null);
    startTransition(async () => {
      const result = await deleteSession(sessionId);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      router.push(`/students/${result.studentId}`);
      router.refresh();
    });
  }

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="text-xs text-red-400 hover:text-red-300 underline"
      >
        Eliminar sesión
      </button>
    );
  }

  return (
    <div className="inline-flex flex-wrap items-center gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2">
      <span className="text-xs text-red-200">
        ¿Eliminar la sesión #{sessionNumber} de {studentFirstName}? Se borran
        datos, tiros, PDFs y vistas. No se puede deshacer.
      </span>
      <button
        type="button"
        onClick={onConfirm}
        disabled={pending}
        className="text-xs font-semibold px-3 py-1 rounded-full bg-red-500 text-white hover:brightness-110 disabled:opacity-50"
      >
        {pending ? "Eliminando…" : "Sí, eliminar"}
      </button>
      <button
        type="button"
        onClick={() => setConfirming(false)}
        disabled={pending}
        className="text-xs text-[color:var(--muted)] hover:text-white underline"
      >
        Cancelar
      </button>
      {error && (
        <span className="text-xs text-red-300 w-full">{error}</span>
      )}
    </div>
  );
}
