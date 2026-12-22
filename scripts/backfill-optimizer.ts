import { config } from "dotenv";
config({ path: ".env.local" });

async function main() {
  const { neon } = await import("@neondatabase/serverless");
  const {
    fetchTrackmanReport,
    parseTrackmanReport,
    fetchOptimizerForAllClubs,
  } = await import("../lib/trackman");

  const url =
    process.env.DATABASE_URL_POOLED || process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const sql = neon(url);

  const rows = (await sql`
    SELECT id, trackman_report_id
    FROM sessions
    WHERE trackman_report_id IS NOT NULL AND optimizer IS NULL
  `) as Array<{ id: string; trackman_report_id: string }>;

  if (rows.length === 0) {
    console.log("No sessions pending optimizer backfill.");
    return;
  }

  for (const r of rows) {
    console.log(`Session ${r.id} (${r.trackman_report_id}) ...`);
    try {
      const raw = await fetchTrackmanReport(r.trackman_report_id);
      const parsed = parseTrackmanReport(raw);
      const optimizer = await fetchOptimizerForAllClubs(
        r.trackman_report_id,
        parsed.measurementIdsByClub
      );
      if (Object.keys(optimizer).length === 0) {
        console.log(`  → sin optimizer disponible`);
        continue;
      }
      await sql`UPDATE sessions SET optimizer = ${JSON.stringify(
        optimizer
      )}::jsonb WHERE id = ${r.id}`;
      console.log(
        `  → guardado optimizer para ${Object.keys(optimizer).join(", ")}`
      );
    } catch (e) {
      console.log(`  → error: ${(e as Error).message}`);
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
