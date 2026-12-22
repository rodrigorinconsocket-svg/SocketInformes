"use client";

import { useEffect, useRef, useState } from "react";

export interface PdfTemplateOption {
  key: string;
  label: string;
  description: string;
  recommended?: boolean;
  focusMatch?: boolean;
}

export function PdfChooser({
  sessionId,
  templates,
}: {
  sessionId: string;
  templates: PdfTemplateOption[];
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) window.addEventListener("mousedown", onClick);
    return () => window.removeEventListener("mousedown", onClick);
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="rounded-full bg-[color:var(--accent)] text-black font-semibold px-4 py-2 text-sm hover:brightness-110 transition flex items-center gap-2"
      >
        Descargar informe
        <span className="text-xs">▾</span>
      </button>
      {open && (
        <div className="absolute z-20 mt-2 w-80 right-0 md:left-0 md:right-auto rounded-xl border border-[color:var(--border)] bg-[color:var(--surface)] shadow-xl overflow-hidden">
          <ul className="py-1">
            {templates.map((t) => (
              <li key={t.key}>
                <a
                  href={`/sessions/${sessionId}/pdf?template=${t.key}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setOpen(false)}
                  className="flex flex-col gap-1 px-4 py-3 hover:bg-[color:var(--surface-2)] transition"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold">{t.label}</span>
                    {t.recommended && (
                      <span className="text-[10px] uppercase tracking-wider rounded-full bg-[color:var(--accent-soft)] text-[color:var(--accent)] px-2 py-0.5">
                        Recomendado
                      </span>
                    )}
                    {t.focusMatch && !t.recommended && (
                      <span className="text-[10px] uppercase tracking-wider rounded-full border border-[color:var(--accent)] text-[color:var(--accent)] px-2 py-0.5">
                        Match con el foco
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-[color:var(--muted)] leading-snug">
                    {t.description}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
