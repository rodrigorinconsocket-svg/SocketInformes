import { config } from "dotenv";
config({ path: ".env.local" });

async function main() {
  const { randomBytes } = await import("node:crypto");
  const { neon } = await import("@neondatabase/serverless");
  const url = process.env.DATABASE_URL_POOLED || process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const sql = neon(url);
  const token = randomBytes(24).toString("base64url");
  await sql`UPDATE sessions SET public_token = ${token} WHERE id = ${"e6f31531-662e-4889-a20c-4b974b762e18"}`;
  console.log("token:", token);
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
