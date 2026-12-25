"use client";

import { useActionState } from "react";
import { loginAction, type LoginState } from "./actions";

export function LoginForm({ from }: { from: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(
    loginAction,
    null
  );

  return (
    <div className="min-h-screen flex items-center justify-center bg-[color:var(--background)] px-4">
      <div className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-8 w-full max-w-md">
        <div className="flex items-center gap-2 mb-6 justify-center">
          <span className="inline-block h-8 w-8 rounded-md bg-[color:var(--accent)]" />
          <span className="text-xl font-semibold">
            socket<span className="text-[color:var(--accent)]">Informes</span>
          </span>
        </div>
        <p className="text-xs uppercase tracking-wider text-[color:var(--muted)] text-center">
          Portal privado
        </p>
        <h1 className="text-2xl font-semibold mt-1 mb-6 text-center">
          Iniciar sesión
        </h1>

        <form action={action} className="flex flex-col gap-4">
          <input type="hidden" name="from" value={from} />

          <label className="flex flex-col gap-1.5">
            <span className="text-xs uppercase tracking-wider text-[color:var(--muted)]">
              Email
            </span>
            <input
              name="email"
              type="email"
              required
              autoComplete="email"
              defaultValue=""
              placeholder="tu@email.com"
              className="w-full rounded-lg border border-[color:var(--border)] bg-[color:var(--surface-2)] px-3 py-2.5 text-sm placeholder:text-zinc-600 focus:border-[color:var(--accent)] focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs uppercase tracking-wider text-[color:var(--muted)]">
              Contraseña
            </span>
            <input
              name="password"
              type="password"
              required
              autoComplete="current-password"
              className="w-full rounded-lg border border-[color:var(--border)] bg-[color:var(--surface-2)] px-3 py-2.5 text-sm focus:border-[color:var(--accent)] focus:outline-none"
            />
          </label>

          {state?.error && (
            <div className="rounded-lg border border-red-900/50 bg-red-950/40 px-3 py-2 text-sm text-red-300">
              {state.error}
            </div>
          )}

          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-full bg-[color:var(--accent)] text-black font-semibold px-5 py-3 hover:brightness-110 transition disabled:opacity-50"
          >
            {pending ? "Entrando…" : "Entrar"}
          </button>
        </form>

        <p className="text-xs text-[color:var(--muted)] mt-6 text-center">
          La sesión dura 10 años en este dispositivo.
        </p>
      </div>
    </div>
  );
}
