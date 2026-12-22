import { asc } from "drizzle-orm";
import { db } from "@/db/client";
import { students } from "@/db/schema";
import { NewSessionForm } from "./NewSessionForm";

export const dynamic = "force-dynamic";

export default async function NewSessionPage() {
  const rows = await db
    .select({
      id: students.id,
      firstName: students.firstName,
      lastName: students.lastName,
    })
    .from(students)
    .orderBy(asc(students.lastName), asc(students.firstName));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-sm uppercase tracking-wider text-[color:var(--muted)]">
          Nueva sesión
        </p>
        <h1 className="text-3xl md:text-4xl font-semibold mt-1">
          Crear sesión
        </h1>
        <p className="text-[color:var(--muted)] mt-2 max-w-2xl">
          Pega la URL de Trackman para importar al momento, o crea una sesión
          vacía y añades la URL cuando tengas un rato.
        </p>
      </div>
      <NewSessionForm students={rows} />
    </div>
  );
}
