import { signIn } from "@/auth";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: PageProps<"/login">) {
  const sp = await searchParams;
  const from =
    typeof sp?.from === "string" && sp.from.startsWith("/") ? sp.from : "/";

  return (
    <div className="min-h-screen flex items-center justify-center bg-[color:var(--background)] px-4">
      <div className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-8 w-full max-w-md text-center">
        <div className="inline-flex items-center gap-2 mb-6 justify-center">
          <span className="inline-block h-8 w-8 rounded-md bg-[color:var(--accent)]" />
          <span className="text-xl font-semibold">
            socket<span className="text-[color:var(--accent)]">Informes</span>
          </span>
        </div>
        <p className="text-sm uppercase tracking-wider text-[color:var(--muted)]">
          Portal privado
        </p>
        <h1 className="text-2xl font-semibold mt-1 mb-6">
          Entra con tu cuenta
        </h1>

        <form
          action={async () => {
            "use server";
            await signIn("google", { redirectTo: from });
          }}
        >
          <button
            type="submit"
            className="w-full rounded-full bg-[color:var(--accent)] text-black font-semibold px-5 py-3 hover:brightness-110 transition"
          >
            Entrar con Google
          </button>
        </form>

        <p className="text-xs text-[color:var(--muted)] mt-6">
          Solo coaches autorizados pueden acceder. Si tu email no está en la
          lista, el acceso será rechazado.
        </p>
      </div>
    </div>
  );
}
