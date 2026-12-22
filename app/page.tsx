import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { sessions, students } from "@/db/schema";
import { fmtDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const rows = await db
    .select({
      id: sessions.id,
      number: sessions.sessionNumber,
      date: sessions.sessionDate,
      status: sessions.status,
      focus: sessions.focus,
      firstName: students.firstName,
      lastName: students.lastName,
    })
    .from(sessions)
    .innerJoin(students, eq(sessions.studentId, students.id))
    .orderBy(desc(sessions.sessionDate), desc(sessions.createdAt))
    .limit(20);

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <p className="text-sm uppercase tracking-wider text-[color:var(--muted)]">
            Panel
          </p>
          <h1 className="text-3xl md:text-4xl font-semibold mt-1">
            Últimas sesiones
          </h1>
        </div>
        <Link
          href="/sessions/new"
          className="rounded-full bg-[color:var(--accent)] text-black font-semibold px-5 py-3 hover:brightness-110 transition w-fit"
        >
          + Nueva sesión
        </Link>
      </section>

      {rows.length === 0 ? (
        <EmptyState />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {rows.map((r) => (
            <li key={r.id}>
              <Link
                href={`/sessions/${r.id}`}
                className="block rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-5 hover:border-[color:var(--accent)] transition"
              >
                <div className="flex items-baseline justify-between gap-4">
                  <h2 className="text-lg font-semibold">
                    {r.firstName} {r.lastName !== "—" ? r.lastName : ""}
                  </h2>
                  <span className="text-xs text-[color:var(--muted)]">
                    Sesión #{r.number}
                  </span>
                </div>
                <p className="text-sm text-[color:var(--muted)] mt-1">
                  {fmtDate(r.date)}
                </p>
                {r.focus ? (
                  <p className="text-sm mt-3 line-clamp-2">{r.focus}</p>
                ) : (
                  <p className="text-sm mt-3 text-[color:var(--muted)]">
                    Sin foco asignado
                  </p>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="rounded-2xl border border-dashed border-[color:var(--border)] bg-[color:var(--surface)] p-10 text-center">
      <h2 className="text-xl font-semibold">Aún no hay sesiones</h2>
      <p className="text-[color:var(--muted)] mt-2">
        Pega la URL de un reporte Trackman para importar tu primera sesión.
      </p>
      <Link
        href="/sessions/new"
        className="inline-block mt-5 rounded-full bg-[color:var(--accent)] text-black font-semibold px-5 py-3 hover:brightness-110 transition"
      >
        Importar primera sesión
      </Link>
    </div>
  );
}
