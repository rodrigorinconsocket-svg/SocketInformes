"use client";

import { useEffect, useRef, useState } from "react";

type SR = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult:
    | ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void)
    | null;
  onerror: ((e: unknown) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

function createRecognition(): SR | null {
  if (typeof window === "undefined") return null;
  const W = window as unknown as {
    SpeechRecognition?: new () => SR;
    webkitSpeechRecognition?: new () => SR;
  };
  const Ctor = W.SpeechRecognition || W.webkitSpeechRecognition;
  if (!Ctor) return null;
  const r = new Ctor();
  r.continuous = true;
  r.interimResults = true;
  r.lang = "es-ES";
  return r;
}

/**
 * Botón de dictado que añade texto transcrito al textarea indicado por nombre
 * dentro del formulario más cercano, o por getTarget().
 */
export function DictationButton({
  targetName,
  getTarget,
  className,
  label = "Dictar",
}: {
  targetName?: string;
  getTarget?: () => HTMLTextAreaElement | HTMLInputElement | null;
  className?: string;
  label?: string;
}) {
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const recRef = useRef<SR | null>(null);
  const baseTextRef = useRef<string>("");
  const [supported, setSupported] = useState(true);
  const [listening, setListening] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    const r = createRecognition();
    setSupported(!!r);
  }, []);

  function findTarget(): HTMLTextAreaElement | HTMLInputElement | null {
    if (getTarget) return getTarget();
    if (!targetName) return null;
    const form = btnRef.current?.closest("form");
    const root: HTMLElement = form ?? document.body;
    return root.querySelector<HTMLTextAreaElement | HTMLInputElement>(
      `[name="${targetName}"]`
    );
  }

  function setTargetValue(text: string) {
    const el = findTarget();
    if (!el) return;
    // Setter nativo para disparar bien el onChange de React
    const proto =
      el.tagName === "TEXTAREA"
        ? HTMLTextAreaElement.prototype
        : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
    if (setter) setter.call(el, text);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }

  function start() {
    setErr(null);
    const r = createRecognition();
    if (!r) {
      setSupported(false);
      return;
    }
    const el = findTarget();
    baseTextRef.current = el?.value ?? "";

    r.onresult = (ev) => {
      let interim = "";
      let finalText = "";
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const alt = ev.results[i][0]?.transcript ?? "";
        // detectamos finales vs interim por posición; ambos contribuyen al preview
        finalText += alt;
        interim = alt;
      }
      void interim;
      const base = baseTextRef.current;
      const joiner = base && !base.endsWith(" ") ? " " : "";
      setTargetValue(base + joiner + finalText.trim());
    };
    r.onerror = (e) => {
      setErr("Error de dictado: " + String((e as { error?: string })?.error ?? ""));
      setListening(false);
    };
    r.onend = () => setListening(false);

    recRef.current = r;
    try {
      r.start();
      setListening(true);
    } catch (e) {
      setErr("No se pudo iniciar el micrófono: " + (e as Error).message);
    }
  }

  function stop() {
    try {
      recRef.current?.stop();
    } catch {
      // ignore
    }
    setListening(false);
  }

  if (!supported) {
    return (
      <span className={`text-xs text-[color:var(--muted)] ${className ?? ""}`}>
        Dictado no soportado en este navegador — usa el micro de tu teclado.
      </span>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <button
        ref={btnRef}
        type="button"
        onClick={listening ? stop : start}
        className={
          className ??
          `inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
            listening
              ? "bg-red-500 text-white animate-pulse"
              : "bg-[color:var(--accent)] text-black hover:brightness-110"
          }`
        }
        aria-pressed={listening}
      >
        <MicIcon />
        {listening ? "Parar" : label}
      </button>
      {err && (
        <span className="text-xs text-red-400" title={err}>
          {err}
        </span>
      )}
    </div>
  );
}

function MicIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="14"
      height="14"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 1 0 6 0V5a3 3 0 0 0-3-3z" />
      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
      <line x1="12" y1="19" x2="12" y2="23" />
      <line x1="8" y1="23" x2="16" y2="23" />
    </svg>
  );
}
