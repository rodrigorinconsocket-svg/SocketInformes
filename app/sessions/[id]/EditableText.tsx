"use client";

import { useRef, useState, useTransition } from "react";
import { updateSessionMeta, type SessionMetaField } from "./actions";
import { DictationButton } from "@/app/components/DictationButton";

export function EditableText({
  sessionId,
  field,
  label,
  initial,
  placeholder,
  rows = 3,
  accent,
}: {
  sessionId: string;
  field: SessionMetaField;
  label: string;
  initial: string | null;
  placeholder: string;
  rows?: number;
  accent?: boolean;
}) {
  const [saved, setSaved] = useState<string | null>(initial);
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(initial ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  function start() {
    setValue(saved ?? "");
    setError(null);
    setEditing(true);
    requestAnimationFrame(() => textareaRef.current?.focus());
  }

  function cancel() {
    setValue(saved ?? "");
    setEditing(false);
    setError(null);
  }

  function save() {
    startTransition(async () => {
      const res = await updateSessionMeta(sessionId, field, value);
      if ("error" in res) {
        setError(res.error);
        return;
      }
      setSaved(res.value);
      setEditing(false);
    });
  }

  const borderColor = accent ? "border-[color:var(--accent)]" : "border-[color:var(--border)]";

  if (!editing) {
    return (
      <div
        className={`rounded-2xl border ${borderColor} bg-[color:var(--surface)] p-5 cursor-text hover:border-[color:var(--muted)] transition`}
        onClick={start}
      >
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs uppercase tracking-wider text-[color:var(--muted)]">
            {label}
          </p>
          <span className="text-xs text-[color:var(--muted)]">
            {saved ? "Editar" : "Añadir"}
          </span>
        </div>
        {saved ? (
          <p className="text-sm whitespace-pre-wrap leading-relaxed">{saved}</p>
        ) : (
          <p className="text-sm text-zinc-600 italic">{placeholder}</p>
        )}
      </div>
    );
  }

  return (
    <div
      className={`rounded-2xl border ${borderColor} bg-[color:var(--surface)] p-5`}
    >
      <div className="flex items-center justify-between mb-2 gap-2">
        <p className="text-xs uppercase tracking-wider text-[color:var(--muted)]">
          {label}
        </p>
        <DictationButton getTarget={() => textareaRef.current} />
      </div>
      <textarea
        ref={textareaRef}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        rows={rows}
        placeholder={placeholder}
        className="w-full rounded-lg border border-[color:var(--border)] bg-[color:var(--surface-2)] px-3 py-2.5 text-sm placeholder:text-zinc-600 focus:border-[color:var(--accent)] focus:outline-none resize-y"
      />
      {error && (
        <p className="mt-2 text-xs text-red-400">{error}</p>
      )}
      <div className="flex items-center gap-2 mt-3">
        <button
          type="button"
          onClick={save}
          disabled={pending}
          className="rounded-full bg-[color:var(--accent)] text-black font-semibold px-4 py-2 text-sm disabled:opacity-60 hover:brightness-110 transition"
        >
          {pending ? "Guardando…" : "Guardar"}
        </button>
        <button
          type="button"
          onClick={cancel}
          disabled={pending}
          className="rounded-full border border-[color:var(--border)] px-4 py-2 text-sm text-[color:var(--muted)] hover:text-[color:var(--foreground)] hover:border-[color:var(--muted)] transition"
        >
          Cancelar
        </button>
      </div>
    </div>
  );
}
