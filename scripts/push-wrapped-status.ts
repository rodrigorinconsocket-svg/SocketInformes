import { config } from "dotenv";
config({ path: ".env.local" });

async function main() {
  const { neon } = await import("@neondatabase/serverless");
  const url = process.env.DATABASE_URL_POOLED || process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const sql = neon(url);

  await sql`
    ALTER TABLE "wrapped_reports"
      ADD COLUMN IF NOT EXISTS "status" text NOT NULL DEFAULT 'draft'
  `;
  await sql`
    ALTER TABLE "wrapped_reports"
      ADD COLUMN IF NOT EXISTS "published_at" timestamp with time zone
  `;

  console.log("[ok] wrapped_reports status + published_at ready");
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
