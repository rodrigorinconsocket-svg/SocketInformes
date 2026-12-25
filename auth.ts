import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";

const ADMIN_EMAIL = (process.env.AUTH_EMAIL ?? "").trim().toLowerCase();
const ADMIN_PASSWORD = process.env.AUTH_PASSWORD ?? "";

// 10 años de sesión; el cookie se refresca al usarla
const TEN_YEARS_SECONDS = 60 * 60 * 24 * 365 * 10;

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Contraseña", type: "password" },
      },
      authorize: async (creds) => {
        const email = String(creds?.email ?? "").trim().toLowerCase();
        const password = String(creds?.password ?? "");
        if (!email || !password) return null;
        if (!ADMIN_EMAIL || !ADMIN_PASSWORD) return null;
        if (email !== ADMIN_EMAIL) return null;
        if (password !== ADMIN_PASSWORD) return null;
        return { id: email, email, name: "Rodrigo" };
      },
    }),
  ],
  session: {
    strategy: "jwt",
    maxAge: TEN_YEARS_SECONDS,
    updateAge: 60 * 60 * 24 * 30, // refresca cookie cada 30 días de uso
  },
  jwt: {
    maxAge: TEN_YEARS_SECONDS,
  },
  trustHost: true,
  pages: { signIn: "/login" },
});
