import { AbsoluteFill, Sequence } from "remotion";
import { SceneIntro } from "./scenes/SceneIntro";
import { SceneBigStat } from "./scenes/SceneBigStat";
import { SceneDays } from "./scenes/SceneDays";
import { SceneTopClub } from "./scenes/SceneTopClub";
import { SceneLongestShot } from "./scenes/SceneLongestShot";
import { SceneBallSpeed } from "./scenes/SceneBallSpeed";
import { SceneImprovement } from "./scenes/SceneImprovement";
import { SceneClosing } from "./scenes/SceneClosing";

export type WrappedVideoProps = {
  firstName: string;
  periodLabel: string;
  shotCount: number;
  sessionCount: number;
  daysActive: number;
  mostActiveWeekday: string;
  topClub: { club: string; shots: number } | null;
  longestShot: { club: string; carry: number } | null;
  fastestBallSpeed: { club: string; value: number } | null;
  bestSmash: { club: string; value: number } | null;
  improvement: {
    club: string;
    firstAvg: number;
    lastAvg: number;
    delta: number;
  } | null;
  coachName: string;
};

/**
 * Secuencia:
 *   0–90    Intro (3s)
 *   90–240  Shot count (5s)
 *  240–360  Days active (4s)
 *  360–510  Top club (5s)
 *  510–660  Longest shot (5s)
 *  660–780  Ball speed (4s)
 *  780–870  Improvement (3s)
 *  870–930  Closing (2s)
 */

export const WrappedVideo: React.FC<WrappedVideoProps> = (props) => {
  return (
    <AbsoluteFill style={{ background: "#050a07", fontFamily: "sans-serif" }}>
      <Sequence from={0} durationInFrames={90}>
        <SceneIntro
          firstName={props.firstName}
          periodLabel={props.periodLabel}
        />
      </Sequence>

      <Sequence from={90} durationInFrames={150}>
        <SceneBigStat
          value={props.shotCount}
          unit="tiros"
          sub={`en ${props.sessionCount} ${
            props.sessionCount === 1 ? "sesión" : "sesiones"
          }`}
          eyebrow="Para empezar"
          headline="Golpeaste"
        />
      </Sequence>

      <Sequence from={240} durationInFrames={120}>
        <SceneDays
          daysActive={props.daysActive}
          weekday={props.mostActiveWeekday}
        />
      </Sequence>

      {props.topClub && (
        <Sequence from={360} durationInFrames={150}>
          <SceneTopClub club={props.topClub.club} shots={props.topClub.shots} />
        </Sequence>
      )}

      {props.longestShot && (
        <Sequence from={510} durationInFrames={150}>
          <SceneLongestShot
            club={props.longestShot.club}
            carry={props.longestShot.carry}
          />
        </Sequence>
      )}

      {props.fastestBallSpeed && (
        <Sequence from={660} durationInFrames={120}>
          <SceneBallSpeed
            club={props.fastestBallSpeed.club}
            mph={props.fastestBallSpeed.value}
            smash={props.bestSmash?.value ?? null}
          />
        </Sequence>
      )}

      {props.improvement && (
        <Sequence from={780} durationInFrames={90}>
          <SceneImprovement
            club={props.improvement.club}
            firstAvg={props.improvement.firstAvg}
            lastAvg={props.improvement.lastAvg}
            delta={props.improvement.delta}
          />
        </Sequence>
      )}

      <Sequence from={870} durationInFrames={60}>
        <SceneClosing
          firstName={props.firstName}
          periodLabel={props.periodLabel}
          coachName={props.coachName}
        />
      </Sequence>
    </AbsoluteFill>
  );
};
