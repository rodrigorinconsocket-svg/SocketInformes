"use client";

import { useState, useTransition } from "react";
import {
  generateWrapped,
  publishWrapped,
  unpublishWrapped,
  deleteWrapped,
  emailWrappedToStudent,
  renderWrappedVideo,
} from "./wrapped/actions";

type WrappedRow = {
  id: string;
  periodType: string;
  periodKey: string;
  title: string | null;
  publicToken: string;
  periodStart: string;
  periodEnd: string;
  status: string;
  publishedAt: Date | string | null;
  videoPath: string | null;
  videoRenderedAt: Date | string | null;
  updatedAt: Date | string;
};

type Props = {
  studentId: string;
  studentEmail: string | null;
  wrappeds: WrappedRow[];
};

const MONTHS_ES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];

function defaultMonthKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export function WrappedSection({ studentId, studentEmail, wrappeds }: Props) {
  const [periodType, setPeriodType] = useState<"month" | "year">("month");
  const [monthKey, setMonthKey] = useState(defaultMonthKey());
  const [yearKey, setYearKey] = useState(String(new Date().getFullYear()));
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [emailOpen, setEmailOpen] = useState<string | null>(null);

  function onGenerate() {
    setError(null);
    setNotice(null);
    const periodKey = periodType === "month" ? monthKey : yearKey;
    startTransition(async () => {
      const result = await generateWrapped({
        studentId,
        periodType,
        periodKey,
      });
      if (!result.ok) {
        setError(result.error);
      } else {
        setNotice("Wrapped generado como borrador. Revísalo antes de publicar.");
      }
    });
  }

  function onPublish(id: string) {
    startTransition(async () => {
      await publishWrapped(id, studentId);
      setNotice("Publicado. Ya puedes compartir el link con el alumno.");
    });
  }

  function onUnpublish(id: string) {
    if (
      !confirm(
        "¿Despublicar? El alumno ya no podrá abrir el link mientras no vuelvas a publicar."
      )
    )
      return;
    startTransition(async () => {
      await unpublishWrapped(id, studentId);
      setNotice("Despublicado. El link ya no funciona para el alumno.");
    });
  }

  function onRenderVideo(id: string) {
    setError(null);
    setNotice("Renderizando vídeo… puede tardar 30-60s.");
    startTransition(async () => {
      const result = await renderWrappedVideo(id);
      if (result.ok) {
        setNotice(`Vídeo listo en ${result.videoPath}`);
      } else {
        setError("No se pudo renderizar: " + result.error);
        setNotice(null);
      }
    });
  }

  function onDelete(id: string) {
    if (!confirm("¿Eliminar este Wrapped? El link dejará de funcionar."))
      return;
    startTransition(async () => {
      await deleteWrapped(id, studentId);
    });
  }

  function copyLink(token: string) {
    const url = `${window.location.origin}/w/${token}`;
    navigator.clipboard?.writeText(url).then(() => {
      setNotice("Link copiado al portapapeles.");
    });
  }

  return (
    <div className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-5">
      {/* Generación */}
      <div className="flex items-center gap-3 flex-wrap mb-4">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setPeriodType("month")}
            className={`px-3 py-1.5 rounded-full text-sm border transition ${
              periodType === "month"
                ? "bg-[color:var(--accent)] text-black border-[color:var(--accent)]"
                : "border-[color:var(--border)] text-[color:var(--muted)] hover:border-[color:var(--accent)]"
            }`}
          >
            Mes
          </button>
          <button
            type="button"
            onClick={() => setPeriodType("year")}
            className={`px-3 py-1.5 rounded-full text-sm border transition ${
              periodType === "year"
                ? "bg-[color:var(--accent)] text-black border-[color:var(--accent)]"
                : "border-[color:var(--border)] text-[color:var(--muted)] hover:border-[color:var(--accent)]"
            }`}
          >
            Año
          </button>
        </div>

        {periodType === "month" ? (
          <input
            type="month"
            value={monthKey}
            onChange={(e) => setMonthKey(e.target.value)}
            className="bg-[color:var(--surface-2)] border border-[color:var(--border)] rounded-xl px-3 py-1.5 text-sm"
          />
        ) : (
          <input
            type="number"
            min={2020}
            max={2100}
            value={yearKey}
            onChange={(e) => setYearKey(e.target.value)}
            className="bg-[color:var(--surface-2)] border border-[color:var(--border)] rounded-xl px-3 py-1.5 text-sm w-28"
          />
        )}

        <button
          type="button"
          onClick={onGenerate}
          disabled={pending}
          className="ml-auto px-4 py-1.5 rounded-full bg-[color:var(--accent)] text-black text-sm font-semibold hover:brightness-110 transition disabled:opacity-50"
        >
          {pending ? "Procesando…" : "Generar Wrapped"}
        </button>
      </div>

      {error && (
        <div className="mb-3 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
          {error}
        </div>
      )}
      {notice && (
        <div className="mb-3 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm">
          {notice}
        </div>
      )}

      <p className="text-xs text-[color:var(--muted)] mb-4">
        Los Wrapped se crean como <strong>borrador</strong>: solo tú puedes
        verlo. Revísalo, y cuando te guste pulsa <strong>Publicar</strong> para
        que el link funcione para el alumno.
      </p>

      {wrappeds.length === 0 ? (
        <p className="text-sm text-[color:var(--muted)]">
          Aún no has generado ningún Wrapped para este alumno.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {wrappeds.map((w) => {
            const isDraft = w.status !== "published";
            return (
              <li
                key={w.id}
                className="flex flex-col gap-3 p-4 rounded-xl border border-[color:var(--border)] bg-[color:var(--surface-2)]"
              >
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-baseline gap-3 min-w-0">
                    <span className="text-sm font-semibold">
                      {labelFor(w.periodType, w.periodKey)}
                    </span>
                    <StatusBadge status={w.status} />
                    <span className="text-xs text-[color:var(--muted)] truncate">
                      Actualizado {formatRel(w.updatedAt)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDelete(w.id)}
                    disabled={pending}
                    className="text-xs text-red-400 hover:text-red-300 underline"
                  >
                    Eliminar
                  </button>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <a
                    href={`/w/${w.publicToken}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-full text-xs border border-[color:var(--border)] hover:border-[color:var(--accent)] transition"
                  >
                    {isDraft ? "Vista previa" : "Ver landing"}
                  </a>

                  {isDraft ? (
                    <button
                      type="button"
                      onClick={() => onPublish(w.id)}
                      disabled={pending}
                      className="px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-500 text-emerald-950 hover:brightness-110 transition disabled:opacity-50"
                    >
                      Publicar para el alumno
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => copyLink(w.publicToken)}
                        className="px-3 py-1.5 rounded-full text-xs border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10 transition"
                      >
                        Copiar link
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setEmailOpen(emailOpen === w.id ? null : w.id)
                        }
                        className="px-3 py-1.5 rounded-full text-xs border border-[color:var(--border)] hover:border-[color:var(--accent)] transition"
                      >
                        {emailOpen === w.id ? "Cancelar email" : "Enviar por email"}
                      </button>
                      <button
                        type="button"
                        onClick={() => onUnpublish(w.id)}
                        disabled={pending}
                        className="px-3 py-1.5 rounded-full text-xs text-[color:var(--muted)] hover:text-white underline"
                      >
                        Despublicar
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() => onRenderVideo(w.id)}
                    disabled={pending}
                    className="px-3 py-1.5 rounded-full text-xs border border-fuchsia-400/40 text-fuchsia-300 hover:bg-fuchsia-400/10 transition disabled:opacity-50"
                  >
                    {w.videoPath ? "Re-renderizar vídeo" : "Generar vídeo"}
                  </button>
                  {w.videoPath && (
                    <a
                      href={w.videoPath}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-full text-xs border border-fuchsia-400/40 text-fuchsia-300 hover:bg-fuchsia-400/10 transition"
                    >
                      Ver / descargar vídeo
                    </a>
                  )}
                </div>

                {emailOpen === w.id && !isDraft && (
                  <EmailBox
                    wrappedId={w.id}
                    defaultTo={studentEmail ?? ""}
                    onDone={(msg) => {
                      setEmailOpen(null);
                      setNotice(msg);
                    }}
                    onError={(msg) => setError(msg)}
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function EmailBox({
  wrappedId,
  defaultTo,
  onDone,
  onError,
}: {
  wrappedId: string;
  defaultTo: string;
  onDone: (msg: string) => void;
  onError: (msg: string) => void;
}) {
  const [to, setTo] = useState(defaultTo);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  function onSend() {
    startTransition(async () => {
      const result = await emailWrappedToStudent(wrappedId, {
        to,
        subject,
        message,
        baseUrl: window.location.origin,
      });
      if (result.ok) {
        onDone(`Email enviado a ${result.to}.`);
      } else {
        onError(result.error);
      }
    });
  }

  return (
    <div className="mt-2 p-3 rounded-xl border border-[color:var(--border)] bg-[color:var(--surface)]/40 flex flex-col gap-2">
      <input
        type="email"
        value={to}
        onChange={(e) => setTo(e.target.value)}
        placeholder="email del alumno"
        className="bg-[color:var(--surface-2)] border border-[color:var(--border)] rounded-lg px-3 py-1.5 text-sm"
      />
      <input
        type="text"
        value={subject}
        onChange={(e) => setSubject(e.target.value)}
        placeholder="Asunto (opcional, se usa uno por defecto)"
        className="bg-[color:var(--surface-2)] border border-[color:var(--border)] rounded-lg px-3 py-1.5 text-sm"
      />
      <textarea
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="Mensaje (opcional, se usa uno por defecto)"
        rows={4}
        className="bg-[color:var(--surface-2)] border border-[color:var(--border)] rounded-lg px-3 py-2 text-sm"
      />
      <div className="flex gap-2">
        <button
          type="button"
          onClick={onSend}
          disabled={pending || !to}
          className="px-4 py-1.5 rounded-full text-xs font-semibold bg-[color:var(--accent)] text-black hover:brightness-110 disabled:opacity-50"
        >
          {pending ? "Enviando…" : "Enviar al alumno"}
        </button>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  if (status === "published") {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider font-semibold text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 rounded-full px-2 py-0.5">
        Publicado
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider font-semibold text-amber-300 bg-amber-500/15 border border-amber-500/30 rounded-full px-2 py-0.5">
      Borrador
    </span>
  );
}

function labelFor(type: string, key: string): string {
  if (type === "month") {
    const [y, m] = key.split("-");
    const idx = Number(m) - 1;
    const name = MONTHS_ES[idx] ?? m;
    return `${capitalize(name)} ${y}`;
  }
  if (type === "year") return `Año ${key}`;
  return key;
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function formatRel(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
