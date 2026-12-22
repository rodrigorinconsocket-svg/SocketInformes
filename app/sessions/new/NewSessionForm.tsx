"use client";

import { useActionState } from "react";
import {
  createSessionFromUrl,
  createEmptySession,
  type NewSessionState,
} from "./actions";

type StudentOption = {
  id: string;
  firstName: string;
  lastName: string;
};

export function NewSessionForm({ students }: { students: StudentOption[] }) {
  return (
    <div className="flex flex-col gap-6">
      <ImportSection />
      <Divider />
      <ManualSection students={students} />
    </div>
  );
}

function ImportSection() {
  const [state, action, pending] = useActionState<NewSessionState, FormData>(
    createSessionFromUrl,
    null
  );
  return (
    <section className="rounded-2xl border border-[color:var(--accent)] bg-[color:var(--surface)] p-5 md:p-6">
      <header className="mb-4">
        <h2 className="text-lg font-semibold">Importar desde Trackman</h2>
        <p className="text-sm text-[color:var(--muted)] mt-1">
          Pega el enlace del reporte dinámico. Importamos alumno, palos y
          tiros automáticamente.
        </p>
      </header>

      <form action={action} className="flex flex-col gap-4">
        <Field label="URL del reporte de Trackman">
          <textarea
            name="url"
            rows={2}
            placeholder="https://web-dynamic-reports.trackmangolf.com/?r=..."
            className={textareaCls}
          />
        </Field>

        <Field label="¿En qué has trabajado? (foco)">
          <textarea
            name="focus"
            rows={2}
            placeholder="Ej. Club path con driver; angle of attack con hierro 7"
            className={textareaCls}
          />
        </Field>

        <Field label="Notas (opcional)">
          <textarea
            name="notes"
            rows={2}
            placeholder="Observaciones de la sesión"
            className={textareaCls}
          />
        </Field>

        {state && "error" in state && <ErrorBox msg={state.error} />}

        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-[color:var(--accent)] text-black font-semibold px-5 py-3 disabled:opacity-60 hover:brightness-110 transition w-fit"
        >
          {pending ? "Importando…" : "Importar sesión"}
        </button>
      </form>
    </section>
  );
}

function ManualSection({ students }: { students: StudentOption[] }) {
  const [state, action, pending] = useActionState<NewSessionState, FormData>(
    createEmptySession,
    null
  );
  const today = new Date().toISOString().slice(0, 10);

  return (
    <section className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-5 md:p-6">
      <header className="mb-4">
        <h2 className="text-lg font-semibold">Crear sesión manual</h2>
        <p className="text-sm text-[color:var(--muted)] mt-1">
          Sin URL todavía. Guarda el foco ahora y pegas la URL de Trackman
          cuando tengas un rato.
        </p>
      </header>

      {students.length === 0 ? (
        <p className="text-sm text-[color:var(--muted)]">
          Aún no tienes alumnos. Crea uno importando una sesión primero.
        </p>
      ) : (
        <form action={action} className="flex flex-col gap-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Alumno *">
              <select
                name="studentId"
                required
                className={textareaCls}
                defaultValue=""
              >
                <option value="" disabled>
                  Selecciona un alumno…
                </option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.firstName}
                    {s.lastName && s.lastName !== "—"
                      ? ` ${s.lastName}`
                      : ""}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Fecha">
              <input
                type="date"
                name="sessionDate"
                defaultValue={today}
                className={textareaCls}
              />
            </Field>
          </div>

          <Field label="¿En qué has trabajado? (foco)">
            <textarea
              name="focus"
              rows={2}
              placeholder="Ej. Trabajar impacto centrado con hierro 7"
              className={textareaCls}
            />
          </Field>

          <Field label="Notas (opcional)">
            <textarea name="notes" rows={2} className={textareaCls} />
          </Field>

          {state && "error" in state && <ErrorBox msg={state.error} />}

          <button
            type="submit"
            disabled={pending}
            className="rounded-full border border-[color:var(--accent)] text-[color:var(--accent)] font-semibold px-5 py-3 disabled:opacity-60 hover:bg-[color:var(--accent)] hover:text-black transition w-fit"
          >
            {pending ? "Creando…" : "Crear sesión vacía"}
          </button>
        </form>
      )}
    </section>
  );
}

function Divider() {
  return (
    <div className="flex items-center gap-3 text-xs uppercase tracking-wider text-[color:var(--muted)]">
      <span className="flex-1 h-px bg-[color:var(--border)]" />
      <span>O</span>
      <span className="flex-1 h-px bg-[color:var(--border)]" />
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs uppercase tracking-wider text-[color:var(--muted)]">
        {label}
      </span>
      {children}
    </label>
  );
}

function ErrorBox({ msg }: { msg: string }) {
  return (
    <div className="rounded-lg border border-red-900/50 bg-red-950/40 px-3 py-2 text-sm text-red-300">
      {msg}
    </div>
  );
}

const textareaCls =
  "w-full rounded-lg border border-[color:var(--border)] bg-[color:var(--surface-2)] px-3 py-2.5 text-sm placeholder:text-zinc-600 focus:border-[color:var(--accent)] focus:outline-none";
