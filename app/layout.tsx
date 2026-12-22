import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "socketInformes · Golf Coach Portal",
  description: "Portal de control de sesiones Trackman para coaches de golf.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <header className="border-b border-[color:var(--border)] bg-[color:var(--surface)]/80 backdrop-blur sticky top-0 z-10">
          <div className="mx-auto max-w-5xl px-4 py-3 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2 font-semibold">
              <span className="inline-block h-6 w-6 rounded-md bg-[color:var(--accent)]" />
              <span>
                socket<span className="text-[color:var(--accent)]">Informes</span>
              </span>
            </Link>
            <nav className="flex items-center gap-4 text-sm text-[color:var(--muted)]">
              <Link href="/" className="hover:text-[color:var(--foreground)]">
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
            </nav>
          </div>
        </header>
        <main className="flex-1 mx-auto w-full max-w-5xl px-4 py-6 md:py-10">
          {children}
        </main>
      </body>
    </html>
  );
}
