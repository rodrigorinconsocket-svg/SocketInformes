import { config } from "dotenv";
config({ path: ".env.local" });

async function main() {
  const { renderWrappedMp4 } = await import("../lib/video/render");
  const inputProps = {
    firstName: "Rodrigo",
    periodLabel: "diciembre de 2026",
    shotCount: 13,
    sessionCount: 1,
    daysActive: 1,
    mostActiveWeekday: "jueves",
    topClub: { club: "7Iron", shots: 8 },
    longestShot: { club: "Driver", carry: 241.6 },
    fastestBallSpeed: { club: "Driver", value: 156.0 },
    bestSmash: { club: "Driver", value: 1.46 },
    improvement: null,
    coachName: "Rodrigo",
  };
  console.log("[render] starting…");
  const t0 = Date.now();
  const result = await renderWrappedMp4("test-cli", inputProps);
  const dt = Math.round((Date.now() - t0) / 1000);
  console.log(`[render] done in ${dt}s → ${result.filePath}`);
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
