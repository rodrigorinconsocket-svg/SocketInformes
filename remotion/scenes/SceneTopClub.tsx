import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { COLORS, FONT_SANS, FONT_SERIF, fmtClub } from "../lib/theme";
import { AnimatedCount } from "../lib/AnimatedCount";

export const SceneTopClub: React.FC<{
  club: string;
  shots: number;
}> = ({ club, shots }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const eye = spring({ frame, fps, config: { damping: 180 } });
  const head = spring({ frame: frame - 10, fps, config: { damping: 180 } });
  const big = spring({
    frame: frame - 25,
    fps,
    config: { damping: 140, mass: 1.6 },
  });
  const sub = spring({ frame: frame - 70, fps, config: { damping: 180 } });
  const bigY = interpolate(big, [0, 1], [50, 0]);

  return (
    <AbsoluteFill
      style={{
        background:
          "linear-gradient(180deg, #1a0f05 0%, #050a07 100%)",
        color: COLORS.ink,
        justifyContent: "center",
        padding: 90,
      }}
    >
      <div
        style={{
          opacity: eye,
          color: COLORS.warm,
          letterSpacing: 10,
          fontSize: 26,
          textTransform: "uppercase",
          fontWeight: 700,
          fontFamily: FONT_SANS,
          marginBottom: 32,
        }}
      >
        Tu palo del mes
      </div>
      <h2
        style={{
          opacity: head,
          fontFamily: FONT_SERIF,
          fontSize: 100,
          lineHeight: 0.95,
          margin: 0,
          letterSpacing: "-0.02em",
          color: COLORS.ink,
        }}
      >
        El protagonista
        <br />
        fue el
      </h2>
      <div
        style={{
          opacity: big,
          transform: `translateY(${bigY}px)`,
          fontFamily: FONT_SERIF,
          fontSize: 260,
          lineHeight: 1,
          color: COLORS.warm,
          letterSpacing: "-0.03em",
          marginTop: 24,
        }}
      >
        {fmtClub(club)}
      </div>
      <div
        style={{
          opacity: sub,
          marginTop: 40,
          fontFamily: FONT_SANS,
          fontSize: 48,
          color: COLORS.dim,
          lineHeight: 1.2,
        }}
      >
        <span style={{ fontFamily: FONT_SERIF, color: COLORS.warm, fontSize: 80 }}>
          <AnimatedCount to={shots} durationFrames={40} />
        </span>{" "}
        tiros con él.
      </div>
    </AbsoluteFill>
  );
};
