"use server";

import { AuthError } from "next-auth";
import { signIn } from "@/auth";

export type LoginState = { error: string } | null;

export async function loginAction(
  _prev: LoginState,
  formData: FormData
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const fromRaw = String(formData.get("from") ?? "/");
  const from = fromRaw.startsWith("/") ? fromRaw : "/";

  try {
    await signIn("credentials", {
      email,
      password,
      redirectTo: from,
    });
    return null;
  } catch (error) {
    if (error instanceof AuthError) {
      if (error.type === "CredentialsSignin") {
        return { error: "Email o contraseña incorrectos." };
      }
      return { error: "No se pudo iniciar sesión. Inténtalo otra vez." };
    }
    // signIn hace throw interno con un "redirect" cuando va bien; dejamos
    // que Next lo propague sin tocarlo.
    throw error;
  }
}
