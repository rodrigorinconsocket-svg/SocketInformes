import { config } from "dotenv";
config({ path: ".env.local" });

async function main() {
  const { neon } = await import("@neondatabase/serverless");
  const url = process.env.DATABASE_URL_POOLED || process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const sql = neon(url);
  await sql`DELETE FROM session_recommendations WHERE session_id = ${"e6f31531-662e-4889-a20c-4b974b762e18"}`;
  console.log("[ok] recomendaciones borradas");
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
