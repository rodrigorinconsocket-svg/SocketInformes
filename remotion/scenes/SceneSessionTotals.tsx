import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { COLORS, FONT_SANS, FONT_SERIF } from "../lib/theme";
import { AnimatedCount } from "../lib/AnimatedCount";

export const SceneSessionTotals: React.FC<{
  totalShots: number;
  clubsCount: number;
}> = ({ totalShots, clubsCount }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const eye = spring({ frame, fps, config: { damping: 180 } });
  const head = spring({ frame: frame - 10, fps, config: { damping: 180 } });
  const num = spring({
    frame: frame - 24,
    fps,
    config: { damping: 160, mass: 1.5 },
  });
  const clubsS = spring({ frame: frame - 80, fps, config: { damping: 180 } });
  const numScale = interpolate(num, [0, 1], [0.7, 1]);

  return (
    <AbsoluteFill
      style={{
        background:
          "linear-gradient(180deg, #0a1a0f 0%, #050a07 100%)",
        color: COLORS.ink,
        justifyContent: "center",
        padding: 90,
      }}
    >
      <div
        style={{
          opacity: eye,
          color: COLORS.lime,
          letterSpacing: 10,
          fontSize: 26,
          textTransform: "uppercase",
          fontWeight: 700,
          fontFamily: FONT_SANS,
          marginBottom: 32,
        }}
      >
        La sesión en números
      </div>
      <h2
        style={{
          opacity: head,
          fontFamily: FONT_SERIF,
          fontSize: 130,
          lineHeight: 0.95,
          margin: 0,
          letterSpacing: "-0.02em",
        }}
      >
        Diste
      </h2>
      <div
        style={{
          opacity: num,
          transform: `scale(${numScale})`,
          transformOrigin: "left center",
          fontFamily: FONT_SERIF,
          fontSize: 420,
          lineHeight: 0.9,
          color: COLORS.lime,
          letterSpacing: "-0.04em",
          marginTop: 24,
        }}
      >
        <AnimatedCount to={totalShots} durationFrames={60} />
        <span
          style={{
            fontSize: 100,
            color: COLORS.dim,
            marginLeft: 20,
            letterSpacing: 0,
          }}
        >
          tiros
        </span>
      </div>
      <div
        style={{
          opacity: clubsS,
          marginTop: 32,
          fontFamily: FONT_SANS,
          fontSize: 44,
          color: COLORS.dim,
        }}
      >
        Con{" "}
        <strong style={{ color: COLORS.ink, fontFamily: FONT_SERIF }}>
          {clubsCount}
        </strong>{" "}
        {clubsCount === 1 ? "palo" : "palos"} distintos.
      </div>
    </AbsoluteFill>
  );
};
