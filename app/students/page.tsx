import Link from "next/link";
import { asc, eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { students, sessions } from "@/db/schema";
import { fmtDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function StudentsPage() {
  const rows = await db
    .select({
      id: students.id,
      firstName: students.firstName,
      lastName: students.lastName,
      hcp: students.hcp,
      level: students.level,
      photoUrl: students.photoUrl,
      sessionCount: sql<number>`count(${sessions.id})::int`,
      lastSession: sql<string | null>`max(${sessions.sessionDate})`,
    })
    .from(students)
    .leftJoin(sessions, eq(students.id, sessions.studentId))
    .groupBy(students.id)
    .orderBy(sql`max(${sessions.sessionDate}) desc nulls last`, asc(students.lastName));

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <p className="text-sm uppercase tracking-wider text-[color:var(--muted)]">
            Alumnos
          </p>
          <h1 className="text-3xl md:text-4xl font-semibold mt-1">
            Todos los alumnos
          </h1>
          <p className="text-[color:var(--muted)] mt-2">
            {rows.length} {rows.length === 1 ? "alumno" : "alumnos"}
          </p>
        </div>
      </section>

      {rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[color:var(--border)] bg-[color:var(--surface)] p-10 text-center">
          <h2 className="text-xl font-semibold">Aún no hay alumnos</h2>
          <p className="text-[color:var(--muted)] mt-2">
            Los alumnos se crean automáticamente al importar una sesión de Trackman.
          </p>
          <Link
            href="/sessions/new"
            className="inline-block mt-5 rounded-full bg-[color:var(--accent)] text-black font-semibold px-5 py-3 hover:brightness-110 transition"
          >
            Importar primera sesión
          </Link>
        </div>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {rows.map((r) => (
            <li key={r.id}>
              <Link
                href={`/students/${r.id}`}
                className="block rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-5 hover:border-[color:var(--accent)] transition"
              >
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 rounded-full bg-[color:var(--surface-2)] border border-[color:var(--border)] flex items-center justify-center text-sm font-semibold text-[color:var(--muted)]">
                    {initials(r.firstName, r.lastName)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h2 className="text-lg font-semibold truncate">
                      {r.firstName} {r.lastName !== "—" ? r.lastName : ""}
                    </h2>
                    <p className="text-xs text-[color:var(--muted)] mt-0.5">
                      {r.hcp !== null && r.hcp !== undefined
                        ? `HCP ${r.hcp}`
                        : "Sin HCP"}
                      {r.level ? ` · ${r.level}` : ""}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between mt-4 text-sm">
                  <span className="text-[color:var(--muted)]">
                    {r.sessionCount}{" "}
                    {r.sessionCount === 1 ? "sesión" : "sesiones"}
                  </span>
                  <span className="text-[color:var(--muted)]">
                    {r.lastSession ? `Últ.: ${fmtDate(r.lastSession)}` : "—"}
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function initials(first: string, last: string): string {
  const a = first?.[0] ?? "";
  const b = last && last !== "—" ? last[0] : "";
  return (a + b).toUpperCase() || "?";
}
