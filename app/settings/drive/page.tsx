import { readDriveRecord } from "@/lib/drive/oauth";

export const dynamic = "force-dynamic";

export default async function DriveSettingsPage({
  searchParams,
}: PageProps<"/settings/drive">) {
  const params = await searchParams;
  const rec = await readDriveRecord();
  const error = typeof params.error === "string" ? params.error : null;
  const connected =
    typeof params.connected === "string" ? params.connected === "1" : false;

  return (
    <div className="flex flex-col gap-6 max-w-2xl">
      <div>
        <p className="text-sm uppercase tracking-wider text-[color:var(--muted)]">
          Ajustes
        </p>
        <h1 className="text-3xl md:text-4xl font-semibold mt-1">
          Google Drive
        </h1>
        <p className="text-[color:var(--muted)] mt-2">
          Conecta tu cuenta de Google para subir los informes PDF
          automáticamente a tu Drive, organizados por alumno y sesión.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-900/50 bg-red-950/40 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}
      {connected && (
        <div className="rounded-lg border border-emerald-900/50 bg-emerald-950/40 px-4 py-3 text-sm text-emerald-300">
          Google Drive conectado.
        </div>
      )}

      <div className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-6">
        {rec ? (
          <div className="flex flex-col gap-4">
            <div>
              <p className="text-xs uppercase tracking-wider text-[color:var(--muted)]">
                Cuenta conectada
              </p>
              <p className="text-lg font-semibold mt-1">
                {rec.email ?? "(email no disponible)"}
              </p>
              <p className="text-xs text-[color:var(--muted)] mt-1">
                Conectado el{" "}
                {new Date(rec.connectedAt).toLocaleString("es-ES")}
              </p>
            </div>
            <div className="flex gap-3">
              <a
                href="/api/auth/google"
                className="rounded-full border border-[color:var(--border)] px-4 py-2 text-sm hover:border-[color:var(--accent)] hover:text-[color:var(--accent)] transition"
              >
                Reconectar
              </a>
              <form action="/api/auth/google/disconnect" method="POST">
                <button
                  type="submit"
                  className="rounded-full border border-red-900/50 text-red-300 px-4 py-2 text-sm hover:border-red-500 hover:text-red-200 transition"
                >
                  Desconectar
                </button>
              </form>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-[color:var(--muted)]">
              Aún no has conectado ninguna cuenta.
            </p>
            <a
              href="/api/auth/google"
              className="rounded-full bg-[color:var(--accent)] text-black font-semibold px-5 py-3 text-sm w-fit hover:brightness-110 transition"
            >
              Conectar con Google
            </a>
            <p className="text-xs text-[color:var(--muted)]">
              Se pedirán permisos únicamente sobre los archivos que esta app
              cree en tu Drive (scope <code>drive.file</code>).
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
