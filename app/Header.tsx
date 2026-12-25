"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function Header({
  userEmail,
  logoutAction,
}: {
  userEmail: string | null;
  logoutAction: () => Promise<void>;
}) {
  const path = usePathname();
  if (path?.startsWith("/r/") || path?.startsWith("/w/")) return null;
  if (path === "/login") return null;

  return (
    <header className="border-b border-[color:var(--border)] bg-[color:var(--surface)]/80 backdrop-blur sticky top-0 z-10">
      <div className="mx-auto max-w-5xl px-4 py-3 flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <span className="inline-block h-6 w-6 rounded-md bg-[color:var(--accent)]" />
          <span>
            socket<span className="text-[color:var(--accent)]">Informes</span>
          </span>
        </Link>
        <nav className="flex items-center gap-3 md:gap-4 text-sm text-[color:var(--muted)]">
          <Link href="/" className="hidden md:inline hover:text-[color:var(--foreground)]">
            Inicio
          </Link>
          <Link
            href="/students"
            className="hover:text-[color:var(--foreground)]"
          >
            Alumnos
          </Link>
          <Link
            href="/settings/drive"
            className="hover:text-[color:var(--foreground)]"
            title="Ajustes de Google Drive"
          >
            Drive
          </Link>
          <Link
            href="/sessions/new"
            className="rounded-full bg-[color:var(--accent)] text-black px-3 py-1.5 font-medium hover:brightness-110"
          >
            Nueva sesión
          </Link>
          {userEmail && (
            <form action={logoutAction} className="inline">
              <button
                type="submit"
                className="text-xs text-[color:var(--muted)] hover:text-red-400 underline"
                title={`Sesión: ${userEmail}`}
              >
                Salir
              </button>
            </form>
          )}
        </nav>
      </div>
    </header>
  );
}

export function MainContainer({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const isLanding =
    path?.startsWith("/r/") || path?.startsWith("/w/");
  if (isLanding) return <main className="flex-1 w-full">{children}</main>;
  return (
    <main className="flex-1 mx-auto w-full max-w-5xl px-4 py-6 md:py-10">
      {children}
    </main>
  );
}
