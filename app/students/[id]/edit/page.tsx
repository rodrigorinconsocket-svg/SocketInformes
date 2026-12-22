import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { students } from "@/db/schema";
import { EditForm } from "./EditForm";

export const dynamic = "force-dynamic";

export default async function EditStudentPage({
  params,
}: PageProps<"/students/[id]/edit">) {
  const { id } = await params;
  const [student] = await db
    .select()
    .from(students)
    .where(eq(students.id, id))
    .limit(1);
  if (!student) notFound();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-sm uppercase tracking-wider text-[color:var(--muted)]">
          Editar ficha
        </p>
        <h1 className="text-3xl md:text-4xl font-semibold mt-1">
          {student.firstName}{" "}
          {student.lastName !== "—" ? student.lastName : ""}
        </h1>
      </div>
      <div className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-5 md:p-6">
        <EditForm
          student={{
            id: student.id,
            firstName: student.firstName,
            lastName: student.lastName,
            email: student.email,
            phone: student.phone,
            hcp: student.hcp,
            level: student.level,
            objective: student.objective,
            privateNotes: student.privateNotes,
          }}
        />
      </div>
    </div>
  );
}
