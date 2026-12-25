import { config } from "dotenv";
config({ path: ".env.local" });

async function main() {
  const { neon } = await import("@neondatabase/serverless");
  const url = process.env.DATABASE_URL_POOLED || process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const sql = neon(url);

  await sql`
    CREATE TABLE IF NOT EXISTS "wrapped_reports" (
      "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
      "student_id" uuid NOT NULL,
      "period_type" text NOT NULL,
      "period_key" text NOT NULL,
      "period_start" date NOT NULL,
      "period_end" date NOT NULL,
      "title" text,
      "public_token" text NOT NULL,
      "stats" jsonb NOT NULL,
      "created_at" timestamp with time zone DEFAULT now() NOT NULL,
      "updated_at" timestamp with time zone DEFAULT now() NOT NULL
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS "wrapped_views" (
      "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
      "wrapped_id" uuid NOT NULL,
      "student_id" uuid NOT NULL,
      "viewed_at" timestamp with time zone DEFAULT now() NOT NULL,
      "user_agent" text,
      "referrer" text,
      "ip_hash" text
    )
  `;

  await sql`
    DO $$ BEGIN
      ALTER TABLE "wrapped_reports" ADD CONSTRAINT "wrapped_reports_student_id_students_id_fk"
        FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$
  `;

  await sql`
    DO $$ BEGIN
      ALTER TABLE "wrapped_views" ADD CONSTRAINT "wrapped_views_wrapped_id_wrapped_reports_id_fk"
        FOREIGN KEY ("wrapped_id") REFERENCES "public"."wrapped_reports"("id") ON DELETE cascade ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$
  `;

  await sql`
    DO $$ BEGIN
      ALTER TABLE "wrapped_views" ADD CONSTRAINT "wrapped_views_student_id_students_id_fk"
        FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$
  `;

  await sql`CREATE UNIQUE INDEX IF NOT EXISTS "wrapped_public_token_idx" ON "wrapped_reports" USING btree ("public_token")`;
  await sql`CREATE UNIQUE INDEX IF NOT EXISTS "wrapped_student_period_idx" ON "wrapped_reports" USING btree ("student_id","period_type","period_key")`;
  await sql`CREATE INDEX IF NOT EXISTS "wrapped_student_idx" ON "wrapped_reports" USING btree ("student_id","period_start")`;
  await sql`CREATE INDEX IF NOT EXISTS "wrapped_views_wrapped_idx" ON "wrapped_views" USING btree ("wrapped_id","viewed_at")`;
  await sql`CREATE INDEX IF NOT EXISTS "wrapped_views_student_idx" ON "wrapped_views" USING btree ("student_id","viewed_at")`;

  console.log("[ok] wrapped tables ready");
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
