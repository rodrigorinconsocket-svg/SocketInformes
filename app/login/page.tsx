import { LoginForm } from "./LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: PageProps<"/login">) {
  const sp = await searchParams;
  const from =
    typeof sp?.from === "string" && sp.from.startsWith("/") ? sp.from : "/";
  return <LoginForm from={from} />;
}
