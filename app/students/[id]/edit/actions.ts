"use server";

import { db } from "@/db/client";
import { students } from "@/db/schema";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export type UpdateStudentState = { error: string } | null;

function parseHcp(raw: FormDataEntryValue | null): number | null {
  if (raw === null || raw === "") return null;
  const n = Number(String(raw).replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

function parseText(raw: FormDataEntryValue | null): string | null {
  if (raw === null) return null;
  const s = String(raw).trim();
  return s === "" ? null : s;
}

export async function updateStudent(
  studentId: string,
  _prev: UpdateStudentState,
  formData: FormData
): Promise<UpdateStudentState> {
  const firstName = parseText(formData.get("firstName"));
  const lastName = parseText(formData.get("lastName")) ?? "—";
  if (!firstName) return { error: "El nombre es obligatorio." };

  await db
    .update(students)
    .set({
      firstName,
      lastName,
      email: parseText(formData.get("email")),
      phone: parseText(formData.get("phone")),
      hcp: parseHcp(formData.get("hcp")),
      level: parseText(formData.get("level")),
      objective: parseText(formData.get("objective")),
      privateNotes: parseText(formData.get("privateNotes")),
      updatedAt: new Date(),
    })
    .where(eq(students.id, studentId));

  revalidatePath(`/students/${studentId}`);
  revalidatePath("/students");
  revalidatePath("/");
  redirect(`/students/${studentId}`);
}
