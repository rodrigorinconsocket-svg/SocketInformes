import { AbsoluteFill, Sequence } from "remotion";
import { SceneSessionIntro } from "./scenes/SceneSessionIntro";
import { SceneSessionTotals } from "./scenes/SceneSessionTotals";
import {
  SceneClubBreakdown,
  type ClubBreakdownProps,
} from "./scenes/SceneClubBreakdown";
import { SceneLongestShot } from "./scenes/SceneLongestShot";
import { SceneBallSpeed } from "./scenes/SceneBallSpeed";
import { SceneClosing } from "./scenes/SceneClosing";

export type SessionClubSummary = ClubBreakdownProps;

export type SessionVideoProps = {
  firstName: string;
  sessionNumber: number;
  sessionDateLabel: string;
  totalShots: number;
  clubsCount: number;
  topClubs: SessionClubSummary[]; // todos los que caben en pantalla por duración
  longestShot: { club: string; carry: number } | null;
  fastestBall: { club: string; mph: number } | null;
  bestSmash: { club: string; value: number } | null;
  coachName: string;
};

/** Duración por bloque (en frames @30fps) */
export const DUR = {
  intro: 75,
  totals: 105,
  club: 180, // 6s por palo (más datos → más tiempo para leer)
  longest: 135,
  ballSpeed: 120,
  closing: 90,
};

/** Palos máximos para que el vídeo quepa ~en pantalla de tiempo: 90s total. */
export const MAX_CLUBS_IN_VIDEO = 8;

export function pickClubsForVideo(
  clubs: SessionClubSummary[]
): SessionClubSummary[] {
  return clubs.slice(0, MAX_CLUBS_IN_VIDEO);
}

export function calculateSessionVideoDuration(
  props: SessionVideoProps
): number {
  const clubs = pickClubsForVideo(props.topClubs);
  let f = DUR.intro + DUR.totals;
  f += clubs.length * DUR.club;
  if (props.longestShot) f += DUR.longest;
  if (props.fastestBall) f += DUR.ballSpeed;
  f += DUR.closing;
  return f;
}

export const SessionVideo: React.FC<SessionVideoProps> = (props) => {
  const clubs = pickClubsForVideo(props.topClubs);

  let cursor = 0;

  const seqs: React.ReactNode[] = [];

  seqs.push(
    <Sequence key="intro" from={cursor} durationInFrames={DUR.intro}>
      <SceneSessionIntro
        firstName={props.firstName}
        sessionNumber={props.sessionNumber}
        sessionDateLabel={props.sessionDateLabel}
      />
    </Sequence>
  );
  cursor += DUR.intro;

  seqs.push(
    <Sequence key="totals" from={cursor} durationInFrames={DUR.totals}>
      <SceneSessionTotals
        totalShots={props.totalShots}
        clubsCount={props.clubsCount}
      />
    </Sequence>
  );
  cursor += DUR.totals;

  for (const c of clubs) {
    seqs.push(
      <Sequence
        key={`club-${c.club}`}
        from={cursor}
        durationInFrames={DUR.club}
      >
        <SceneClubBreakdown {...c} />
      </Sequence>
    );
    cursor += DUR.club;
  }

  if (props.longestShot) {
    seqs.push(
      <Sequence key="long" from={cursor} durationInFrames={DUR.longest}>
        <SceneLongestShot
          club={props.longestShot.club}
          carry={props.longestShot.carry}
        />
      </Sequence>
    );
    cursor += DUR.longest;
  }

  if (props.fastestBall) {
    seqs.push(
      <Sequence key="ball" from={cursor} durationInFrames={DUR.ballSpeed}>
        <SceneBallSpeed
          club={props.fastestBall.club}
          mph={props.fastestBall.mph}
          smash={props.bestSmash?.value ?? null}
        />
      </Sequence>
    );
    cursor += DUR.ballSpeed;
  }

  seqs.push(
    <Sequence key="close" from={cursor} durationInFrames={DUR.closing}>
      <SceneClosing
        firstName={props.firstName}
        periodLabel={`Sesión #${props.sessionNumber}`}
        coachName={props.coachName}
      />
    </Sequence>
  );

  return <AbsoluteFill style={{ background: "#050a07" }}>{seqs}</AbsoluteFill>;
};
