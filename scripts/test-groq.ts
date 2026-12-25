import { config } from "dotenv";
config({ path: ".env.local" });

async function main() {
  const { neon } = await import("@neondatabase/serverless");
  const { generateRecommendation } = await import("../lib/ai/recommendations");

  const url =
    process.env.DATABASE_URL_POOLED || process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const sql = neon(url);

  const sessionId = "e6f31531-662e-4889-a20c-4b974b762e18";

  const [sess] = (await sql`
    SELECT s.*, st.first_name, st.last_name, st.hcp, st.level
    FROM sessions s JOIN students st ON st.id = s.student_id
    WHERE s.id = ${sessionId}
  `) as Array<any>;

  const clubs = (await sql`
    SELECT * FROM session_clubs WHERE session_id = ${sessionId} ORDER BY club
  `) as Array<any>;

  const shots = (await sql`
    SELECT * FROM shots WHERE session_id = ${sessionId} ORDER BY club, shot_index
  `) as Array<any>;

  const byClub: Record<string, any[]> = {};
  for (const s of shots) {
    (byClub[s.club] ??= []).push(s);
  }

  const enrichedClubs = clubs.map((c) => {
    const ss = byClub[c.club] ?? [];
    const lofts = ss
      .map((s) => s.dynamic_loft)
      .filter((v) => typeof v === "number");
    const avgDynamicLoft =
      lofts.length > 0 ? lofts.reduce((a, b) => a + b, 0) / lofts.length : null;
    return {
      club: c.club,
      shotCount: c.shot_count,
      avgCarry: c.avg_carry,
      avgTotal: c.avg_total,
      avgCurve: c.avg_curve,
      avgBallSpeed: c.avg_ball_speed,
      avgClubSpeed: c.avg_club_speed,
      avgSmash: c.avg_smash,
      avgSpin: c.avg_spin,
      avgLaunchAngle: c.avg_launch_angle,
      avgAttackAngle: c.avg_attack_angle,
      avgClubPath: c.avg_club_path,
      avgFaceToPath: c.avg_face_to_path,
      avgDynamicLoft,
    };
  });

  const shotsByClub: Record<string, any[]> = {};
  for (const [club, arr] of Object.entries(byClub)) {
    shotsByClub[club] = arr.map((s) => ({
      index: s.shot_index,
      carry: s.carry,
      total: s.total,
      curve: s.curve,
      clubSpeed: s.club_speed,
      ballSpeed: s.ball_speed,
      smash: s.smash,
      spin: s.spin,
      launchAngle: s.launch_angle,
      attackAngle: s.attack_angle,
      clubPath: s.club_path,
      faceAngle: s.face_angle,
      faceToPath: s.face_to_path,
      dynamicLoft: s.dynamic_loft,
      impactOffset: s.impact_offset,
      impactHeight: s.impact_height,
    }));
  }

  const t0 = Date.now();
  const res = await generateRecommendation({
    goal: "Reducir la curvatura (que la bola vaya más recta).",
    studentName: `${sess.first_name} ${sess.last_name}`,
    studentHcp: sess.hcp,
    studentLevel: sess.level,
    sessionDate: sess.session_date,
    focus: sess.focus,
    notes: sess.notes,
    clubs: enrichedClubs,
    shotsByClub,
    optimizer: sess.optimizer,
  });
  const dt = Date.now() - t0;
  console.log(`Modelo: ${res.model}  ·  Tiempo: ${dt}ms`);
  console.log("---- SUMMARY ----");
  console.log(res.payload.summary);
  console.log("---- DIAGNOSIS ----");
  console.log(res.payload.diagnosis);
  console.log("---- EXERCISES ----");
  for (const [i, e] of res.payload.exercises.entries()) {
    console.log(`${i + 1}. ${e.title}`);
    console.log(`   ${e.description}`);
    console.log(`   Frecuencia: ${e.how_often}`);
  }
  console.log("---- METRIC TARGETS ----");
  for (const m of res.payload.metric_targets) {
    console.log(`- ${m.metric}: ${m.current} → ${m.target}`);
    console.log(`  (${m.why})`);
  }
  console.log("---- COACH SCRIPT ----");
  console.log(res.payload.coach_script);
  const wc = (res.payload.coach_script || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  console.log(`\n(≈ ${wc} palabras · ~${Math.round((wc / 150) * 60)}s a 150 wpm)`);
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
