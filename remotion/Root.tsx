import { Composition } from "remotion";
import { WrappedVideo, type WrappedVideoProps } from "./WrappedVideo";
import {
  SessionVideo,
  calculateSessionVideoDuration,
  type SessionVideoProps,
} from "./SessionVideo";

const emptyWrappedStats: WrappedVideoProps = {
  firstName: "Alumno",
  periodLabel: "Período",
  shotCount: 0,
  sessionCount: 0,
  daysActive: 0,
  mostActiveWeekday: "—",
  topClub: null,
  longestShot: null,
  fastestBallSpeed: null,
  bestSmash: null,
  improvement: null,
  coachName: "Rodrigo",
};

const emptySessionStats: SessionVideoProps = {
  firstName: "Alumno",
  sessionNumber: 1,
  sessionDateLabel: "—",
  totalShots: 0,
  clubsCount: 0,
  topClubs: [],
  longestShot: null,
  fastestBall: null,
  bestSmash: null,
  coachName: "Rodrigo",
};

export const VIDEO_FPS = 30;
export const VIDEO_DURATION_FRAMES = 930;

export const RemotionRoot = () => {
  return (
    <>
      <Composition
        id="WrappedVideo"
        component={WrappedVideo}
        durationInFrames={VIDEO_DURATION_FRAMES}
        fps={VIDEO_FPS}
        width={1080}
        height={1920}
        defaultProps={emptyWrappedStats}
      />
      <Composition
        id="SessionVideo"
        component={SessionVideo}
        durationInFrames={120}
        fps={VIDEO_FPS}
        width={1080}
        height={1920}
        defaultProps={emptySessionStats}
        calculateMetadata={({ props }) => ({
          durationInFrames: calculateSessionVideoDuration(props),
        })}
      />
    </>
  );
};
