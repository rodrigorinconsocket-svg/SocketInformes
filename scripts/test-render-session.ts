import { config } from "dotenv";
config({ path: ".env.local" });

async function main() {
  const sessionId =
    process.argv[2] ?? "e6f31531-662e-4889-a20c-4b974b762e18";
  const { computeSessionVideoStats } = await import(
    "../lib/video/session-stats"
  );
  const { renderSessionMp4 } = await import("../lib/video/render");

  const stats = await computeSessionVideoStats(sessionId);
  if (!stats) {
    console.error("session not found");
    process.exit(1);
  }
  const d = new Date(stats.sessionDate + "T12:00:00Z");
  const dateLabel = d.toLocaleDateString("es-ES", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const inputProps = {
    firstName: stats.firstName,
    sessionNumber: stats.sessionNumber,
    sessionDateLabel: dateLabel,
    totalShots: stats.totalShots,
    clubsCount: stats.clubsCount,
    topClubs: stats.topClubs.map((c) => ({
      club: c.club,
      shotCount: c.shotCount,
      avgCarry: c.avgCarry,
      avgTotal: c.avgTotal,
      avgClubSpeed: c.avgClubSpeed,
      avgBallSpeed: c.avgBallSpeed,
      avgSmash: c.avgSmash,
      avgSpin: c.avgSpin,
      avgLaunchAngle: c.avgLaunchAngle,
      avgAttackAngle: c.avgAttackAngle,
      avgClubPath: c.avgClubPath,
      avgFaceAngle: c.avgFaceAngle,
      avgFaceToPath: c.avgFaceToPath,
      avgMaxHeight: c.avgMaxHeight,
      avgHangTime: c.avgHangTime,
      bestCarry: c.bestCarry,
    })),
    longestShot: stats.longestShot,
    fastestBall: stats.fastestBall,
    bestSmash: stats.bestSmash,
    coachName: stats.coachName,
  };

  console.log(
    "[render] session",
    sessionId,
    "shots:",
    stats.totalShots,
    "clubs:",
    stats.clubsCount
  );
  const t0 = Date.now();
  const result = await renderSessionMp4(sessionId, inputProps);
  console.log(
    `[render] done in ${Math.round((Date.now() - t0) / 1000)}s → ${
      result.filePath
    }`
  );
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
