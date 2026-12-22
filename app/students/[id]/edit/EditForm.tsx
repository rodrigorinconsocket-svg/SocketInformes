"use client";

import Link from "next/link";
import { useActionState } from "react";
import { updateStudent, type UpdateStudentState } from "./actions";

type StudentData = {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  hcp: number | null;
  level: string | null;
  objective: string | null;
  privateNotes: string | null;
};

export function EditForm({ student }: { student: StudentData }) {
  const bound = updateStudent.bind(null, student.id);
  const [state, action, pending] = useActionState<UpdateStudentState, FormData>(
    bound,
    null
  );

  return (
    <form action={action} className="flex flex-col gap-5">
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Nombre *" name="firstName" defaultValue={student.firstName} required />
        <Field
          label="Apellidos"
          name="lastName"
          defaultValue={student.lastName === "—" ? "" : student.lastName}
        />
        <Field
          label="Email"
          name="email"
          type="email"
          defaultValue={student.email ?? ""}
        />
        <Field label="Teléfono" name="phone" defaultValue={student.phone ?? ""} />
        <Field
          label="Hándicap"
          name="hcp"
          type="number"
          step="0.1"
          defaultValue={student.hcp !== null ? String(student.hcp) : ""}
        />
        <Field
          label="Nivel"
          name="level"
          defaultValue={student.level ?? ""}
          placeholder="Principiante, intermedio, avanzado…"
        />
      </div>

      <Field
        label="Objetivo"
        name="objective"
        defaultValue={student.objective ?? ""}
        placeholder="Ej. Bajar a hándicap 10 en 6 meses"
      />

      <TextArea
        label="Notas privadas (sólo tú)"
        name="privateNotes"
        defaultValue={student.privateNotes ?? ""}
        rows={5}
        placeholder="Observaciones, lesiones, personalidad, calendario de torneos…"
      />

      {state?.error && (
        <div className="rounded-lg border border-red-900/50 bg-red-950/40 px-3 py-2 text-sm text-red-300">
          {state.error}
        </div>
      )}

      <div className="flex gap-3 pt-2">
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-[color:var(--accent)] text-black font-semibold px-5 py-3 disabled:opacity-60 hover:brightness-110 transition"
        >
          {pending ? "Guardando…" : "Guardar cambios"}
        </button>
        <Link
          href={`/students/${student.id}`}
          className="rounded-full border border-[color:var(--border)] px-5 py-3 text-[color:var(--muted)] hover:text-[color:var(--foreground)] hover:border-[color:var(--muted)] transition"
        >
          Cancelar
        </Link>
      </div>
    </form>
  );
}

function Field({
  label,
  name,
  type = "text",
  defaultValue,
  required,
  placeholder,
  step,
}: {
  label: string;
  name: string;
  type?: string;
  defaultValue?: string;
  required?: boolean;
  placeholder?: string;
  step?: string;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs uppercase tracking-wider text-[color:var(--muted)]">
        {label}
      </span>
      <input
        name={name}
        type={type}
        defaultValue={defaultValue}
        required={required}
        placeholder={placeholder}
        step={step}
        className="rounded-lg border border-[color:var(--border)] bg-[color:var(--surface-2)] px-3 py-2.5 text-sm placeholder:text-zinc-600 focus:border-[color:var(--accent)] focus:outline-none"
      />
    </label>
  );
}

function TextArea({
  label,
  name,
  defaultValue,
  rows = 4,
  placeholder,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  rows?: number;
  placeholder?: string;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs uppercase tracking-wider text-[color:var(--muted)]">
        {label}
      </span>
      <textarea
        name={name}
        defaultValue={defaultValue}
        rows={rows}
        placeholder={placeholder}
        className="rounded-lg border border-[color:var(--border)] bg-[color:var(--surface-2)] px-3 py-2.5 text-sm placeholder:text-zinc-600 focus:border-[color:var(--accent)] focus:outline-none"
      />
    </label>
  );
}
