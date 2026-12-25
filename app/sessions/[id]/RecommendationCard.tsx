"use client";

import { useState, useTransition } from "react";
import {
  generateRecommendationAction,
  deleteRecommendationAction,
} from "./recommendations/actions";

export interface Recommendation {
  id: string;
  goal: string;
  summary: string | null;
  diagnosis: string | null;
  exercises:
    | Array<{ title: string; description: string; how_often: string }>
    | null;
  metricTargets:
    | Array<{ metric: string; current: string; target: string; why: string }>
    | null;
  coachScript: string | null;
  model: string | null;
  createdAt: Date | string;
}

const PRESETS: Array<{ key: string; label: string; goal: string }> = [
  {
    key: "driver-distance",
    label: "Ganar distancia con el driver",
    goal: "Ganar más carry y total con el driver sin perder dirección.",
  },
  {
    key: "lower-irons",
    label: "Pegarle más baja con los hierros",
    goal:
      "Reducir la altura de vuelo de los hierros (más delofting, menos spin, trayectoria más penetrante).",
  },
  {
    key: "reduce-face",
    label: "Reducir face angle (más cuadrada)",
    goal:
      "Dejar la cara del palo más cuadrada al impacto para reducir curvatura.",
  },
  {
    key: "impact-centered",
    label: "Mejorar impacto centrado",
    goal:
      "Mejorar el impacto en la cara del palo: más bolas golpeadas cerca del centro.",
  },
  {
    key: "consistency-carry",
    label: "Más consistencia en el carry",
    goal:
      "Reducir la dispersión de distancia entre tiros del mismo palo (menor desviación de carry).",
  },
  {
    key: "reduce-slice",
    label: "Reducir slice / draw excesivo",
    goal:
      "Controlar la curvatura reduciendo el face-to-path excesivo.",
  },
  {
    key: "smash",
    label: "Ganar smash factor",
    goal:
      "Mejorar la eficiencia de transferencia (smash factor) con mejor impacto y path.",
  },
];

export function RecommendationCard({
  sessionId,
  recommendations,
}: {
  sessionId: string;
  recommendations: Recommendation[];
}) {
  const [presetKey, setPresetKey] = useState<string>(PRESETS[0].key);
  const [customGoal, setCustomGoal] = useState("");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function generate() {
    setError(null);
    const preset = PRESETS.find((p) => p.key === presetKey);
    const goal =
      presetKey === "custom"
        ? customGoal.trim()
        : preset?.goal ?? "Recomendación general basada en los datos.";
    if (!goal) {
      setError("Escribe un objetivo si eliges 'Otro'.");
      return;
    }
    startTransition(async () => {
      const res = await generateRecommendationAction({
        sessionId,
        goal,
        presetKey: presetKey === "custom" ? null : presetKey,
      });
      if ("error" in res) setError(res.error);
    });
  }

  function remove(recId: string) {
    if (!confirm("¿Borrar esta recomendación?")) return;
    startTransition(async () => {
      await deleteRecommendationAction(recId, sessionId);
    });
  }

  return (
    <div className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-5 flex flex-col gap-4">
      <div>
        <p className="text-xs uppercase tracking-wider text-[color:var(--muted)]">
          Recomendaciones IA
        </p>
        <p className="text-sm text-[color:var(--muted)] mt-1">
          Analiza los datos de la sesión y genera un plan específico (diagnóstico,
          ejercicios y objetivos de métrica) para el objetivo que elijas.
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <label className="flex flex-col gap-1.5">
          <span className="text-xs uppercase tracking-wider text-[color:var(--muted)]">
            Objetivo
          </span>
          <select
            value={presetKey}
            onChange={(e) => setPresetKey(e.target.value)}
            className={inputCls}
          >
            {PRESETS.map((p) => (
              <option key={p.key} value={p.key}>
                {p.label}
              </option>
            ))}
            <option value="custom">Otro (escribir)</option>
          </select>
        </label>
        {presetKey === "custom" && (
          <label className="flex flex-col gap-1.5">
            <span className="text-xs uppercase tracking-wider text-[color:var(--muted)]">
              Descríbelo
            </span>
            <input
              type="text"
              value={customGoal}
              onChange={(e) => setCustomGoal(e.target.value)}
              placeholder="Ej. Reducir slice con hierros largos"
              className={inputCls}
            />
          </label>
        )}
      </div>

      <div>
        <button
          type="button"
          onClick={generate}
          disabled={pending}
          className="rounded-full bg-[color:var(--accent)] text-black font-semibold px-4 py-2 text-sm disabled:opacity-60 hover:brightness-110 transition"
        >
          {pending ? "Analizando con IA…" : "Generar recomendación"}
        </button>
        {error && (
          <p className="mt-2 text-xs text-red-400 whitespace-pre-wrap">{error}</p>
        )}
      </div>

      {recommendations.length > 0 && (
        <div className="flex flex-col gap-3 mt-2">
          <p className="text-xs uppercase tracking-wider text-[color:var(--muted)]">
            Generadas ({recommendations.length})
          </p>
          <ul className="flex flex-col gap-3">
            {recommendations.map((r) => (
              <li key={r.id}>
                <RecommendationItem
                  rec={r}
                  sessionId={sessionId}
                  onDelete={() => remove(r.id)}
                />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function RecommendationItem({
  rec,
  sessionId,
  onDelete,
}: {
  rec: Recommendation;
  sessionId: string;
  onDelete: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-xl border border-[color:var(--border)] bg-[color:var(--surface-2)] overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-black/20 transition"
      >
        <span className="text-xs text-[color:var(--muted)] shrink-0 pt-0.5">
          {open ? "▾" : "▸"}
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold">{rec.goal}</p>
          {rec.summary && (
            <p className="text-xs text-[color:var(--muted)] mt-1 line-clamp-2">
              {rec.summary}
            </p>
          )}
          <p className="text-[11px] text-[color:var(--muted)] mt-1">
            {new Date(rec.createdAt).toLocaleString("es-ES")}{" "}
            {rec.model ? `· ${rec.model}` : ""}
          </p>
        </div>
      </button>

      {open && (
        <div className="px-4 py-3 border-t border-[color:var(--border)] flex flex-col gap-4">
          {rec.diagnosis && (
            <section>
              <h4 className="text-xs uppercase tracking-wider text-[color:var(--muted)] mb-1">
                Diagnóstico
              </h4>
              <p className="text-sm whitespace-pre-wrap">{rec.diagnosis}</p>
            </section>
          )}
          {rec.exercises && rec.exercises.length > 0 && (
            <section>
              <h4 className="text-xs uppercase tracking-wider text-[color:var(--muted)] mb-2">
                Ejercicios
              </h4>
              <ol className="flex flex-col gap-2 list-decimal list-inside">
                {rec.exercises.map((ex, i) => (
                  <li key={i} className="text-sm">
                    <span className="font-semibold">{ex.title}</span>
                    <p className="text-sm text-[color:var(--muted)] mt-0.5">
                      {ex.description}
                    </p>
                    <p className="text-xs text-[color:var(--accent)] mt-0.5">
                      {ex.how_often}
                    </p>
                  </li>
                ))}
              </ol>
            </section>
          )}
          {rec.metricTargets && rec.metricTargets.length > 0 && (
            <section>
              <h4 className="text-xs uppercase tracking-wider text-[color:var(--muted)] mb-2">
                Objetivos de métrica
              </h4>
              <ul className="flex flex-col gap-2">
                {rec.metricTargets.map((m, i) => (
                  <li
                    key={i}
                    className="rounded-lg border border-[color:var(--border)] p-2 text-sm"
                  >
                    <p className="font-semibold">{m.metric}</p>
                    <p className="text-xs">
                      <span className="text-[color:var(--muted)]">Actual: </span>
                      {m.current}
                      <span className="text-[color:var(--muted)]"> → Objetivo: </span>
                      <span className="text-[color:var(--accent)] font-semibold">
                        {m.target}
                      </span>
                    </p>
                    <p className="text-xs text-[color:var(--muted)] mt-1">
                      {m.why}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {rec.coachScript && (
            <CoachScriptSection script={rec.coachScript} recId={rec.id} />
          )}

          <div className="flex items-center gap-2 pt-2 border-t border-[color:var(--border)]">
            <a
              href={`/sessions/${sessionId}/pdf?template=recommendation&recId=${rec.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-[color:var(--accent)] text-black font-semibold px-3 py-1.5 text-xs hover:brightness-110 transition"
            >
              Descargar PDF
            </a>
            <button
              type="button"
              onClick={onDelete}
              className="text-xs text-red-400 hover:underline"
            >
              Borrar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const inputCls =
  "w-full rounded-lg border border-[color:var(--border)] bg-[color:var(--surface-2)] px-3 py-2 text-sm placeholder:text-zinc-600 focus:border-[color:var(--accent)] focus:outline-none";

function CoachScriptSection({
  script,
  recId,
}: {
  script: string;
  recId: string;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(script);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  }

  function download() {
    const blob = new Blob([script], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `guion_${recId.slice(0, 8)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const wordCount = script.trim().split(/\s+/).filter(Boolean).length;
  const approxSeconds = Math.round((wordCount / 150) * 60);

  return (
    <section>
      <div className="flex items-center justify-between mb-2">
        <h4 className="text-xs uppercase tracking-wider text-[color:var(--accent)]">
          Guion del vídeo (para que lo leas al grabar)
        </h4>
        <span className="text-[11px] text-[color:var(--muted)]">
          ≈ {approxSeconds}s · {wordCount} palabras
        </span>
      </div>
      <div className="rounded-xl border border-[color:var(--accent)] bg-black/30 p-4 text-sm leading-relaxed whitespace-pre-wrap font-[color:var(--foreground)]">
        {script}
      </div>
      <div className="flex items-center gap-2 mt-3">
        <button
          type="button"
          onClick={copy}
          className="rounded-full bg-[color:var(--accent)] text-black font-semibold px-3 py-1.5 text-xs hover:brightness-110 transition"
        >
          {copied ? "✓ Copiado" : "Copiar guion"}
        </button>
        <button
          type="button"
          onClick={download}
          className="rounded-full border border-[color:var(--border)] px-3 py-1.5 text-xs hover:border-[color:var(--accent)] hover:text-[color:var(--accent)] transition"
        >
          Descargar .txt
        </button>
        <span className="text-[11px] text-[color:var(--muted)] ml-auto">
          Léelo a ritmo tranquilo
        </span>
      </div>
    </section>
  );
}
