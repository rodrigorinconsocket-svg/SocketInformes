import type { Metadata } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import "./globals.css";
import { Header, MainContainer } from "./Header";
import { auth } from "@/auth";
import { logoutAction } from "./_auth-actions";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const serif = Instrument_Serif({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  title: "socketInformes · Golf Coach Portal",
  description: "Portal de control de sesiones Trackman para coaches de golf.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const session = await auth();
  const userEmail = session?.user?.email ?? null;

  return (
    <html
      lang="es"
      className={`${geistSans.variable} ${geistMono.variable} ${serif.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Header userEmail={userEmail} logoutAction={logoutAction} />
        <MainContainer>{children}</MainContainer>
      </body>
    </html>
  );
}
