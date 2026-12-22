"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { emailSessionPdf } from "./actions";

export interface EmailTemplateOption {
  key: string;
  label: string;
  recommended?: boolean;
}

export function EmailCard({
  sessionId,
  studentEmail,
  studentId,
  gmailConnected,
  templates,
}: {
  sessionId: string;
  studentEmail: string | null;
  studentId: string;
  gmailConnected: boolean;
  templates: EmailTemplateOption[];
}) {
  const [to, setTo] = useState(studentEmail ?? "");
  const [templateKey, setTemplateKey] = useState(
    templates.find((t) => t.recommended)?.key ?? templates[0]?.key ?? "full"
  );
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<
    { ok: true; to: string } | { error: string } | null
  >(null);

  if (!gmailConnected) {
    return (
      <div className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-5">
        <p className="text-xs uppercase tracking-wider text-[color:var(--muted)] mb-2">
          Enviar por email
        </p>
        <p className="text-sm text-[color:var(--muted)] mb-3">
          Para enviar el PDF por email necesitas conectar Google con el
          permiso <code>gmail.send</code>.
        </p>
        <Link
          href="/settings/drive"
          className="inline-block rounded-full border border-[color:var(--border)] px-4 py-2 text-sm hover:border-[color:var(--accent)] hover:text-[color:var(--accent)] transition"
        >
          Conectar Google
        </Link>
      </div>
    );
  }

  function send() {
    setResult(null);
    startTransition(async () => {
      const res = await emailSessionPdf(sessionId, {
        templateKey,
        to,
        subject: subject || undefined,
        message: message || undefined,
      });
      setResult(res);
    });
  }

  return (
    <div className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-5">
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs uppercase tracking-wider text-[color:var(--muted)]">
          Enviar por email
        </p>
      </div>

      {!studentEmail && (
        <p className="text-xs text-amber-400 mb-3">
          El alumno no tiene email en su ficha.{" "}
          <Link
            href={`/students/${studentId}/edit`}
            className="underline"
          >
            Añádelo
          </Link>{" "}
          o escríbelo manualmente abajo.
        </p>
      )}

      <div className="grid gap-3 md:grid-cols-2">
        <label className="flex flex-col gap-1.5 md:col-span-2">
          <span className="text-xs uppercase tracking-wider text-[color:var(--muted)]">
            Destinatario
          </span>
          <input
            type="email"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            placeholder="alumno@email.com"
            className={inputCls}
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs uppercase tracking-wider text-[color:var(--muted)]">
            Plantilla
          </span>
          <select
            value={templateKey}
            onChange={(e) => setTemplateKey(e.target.value)}
            className={inputCls}
          >
            {templates.map((t) => (
              <option key={t.key} value={t.key}>
                {t.label}
                {t.recommended ? " · recomendado" : ""}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs uppercase tracking-wider text-[color:var(--muted)]">
            Asunto (opcional)
          </span>
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Por defecto: Informe de tu sesión del …"
            className={inputCls}
          />
        </label>

        <label className="flex flex-col gap-1.5 md:col-span-2">
          <span className="text-xs uppercase tracking-wider text-[color:var(--muted)]">
            Mensaje (opcional)
          </span>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={4}
            placeholder="Por defecto: un saludo personal con el informe adjunto."
            className={inputCls}
          />
        </label>
      </div>

      <div className="flex items-center gap-3 mt-4 flex-wrap">
        <button
          type="button"
          onClick={send}
          disabled={pending || !to}
          className="rounded-full bg-[color:var(--accent)] text-black font-semibold px-5 py-2 text-sm disabled:opacity-60 hover:brightness-110 transition"
        >
          {pending ? "Enviando…" : "Enviar PDF"}
        </button>
        {result && "ok" in result && (
          <span className="text-sm text-emerald-400">
            ✓ Enviado a {result.to}
          </span>
        )}
      </div>

      {result && "error" in result && (
        <p className="mt-3 text-xs text-red-400 whitespace-pre-wrap">
          {result.error}
        </p>
      )}
    </div>
  );
}

const inputCls =
  "w-full rounded-lg border border-[color:var(--border)] bg-[color:var(--surface-2)] px-3 py-2 text-sm placeholder:text-zinc-600 focus:border-[color:var(--accent)] focus:outline-none";
