import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { COLORS, FONT_SANS, FONT_SERIF } from "../lib/theme";
import { AnimatedCount } from "../lib/AnimatedCount";

export const SceneDays: React.FC<{
  daysActive: number;
  weekday: string;
}> = ({ daysActive, weekday }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const eye = spring({ frame, fps, config: { damping: 180 } });
  const big = spring({ frame: frame - 10, fps, config: { damping: 160 } });
  const sub = spring({ frame: frame - 45, fps, config: { damping: 180 } });
  const bigScale = interpolate(big, [0, 1], [0.8, 1]);

  return (
    <AbsoluteFill
      style={{
        background: COLORS.bg,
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
        Tu calendario
      </div>
      <div
        style={{
          opacity: big,
          transform: `scale(${bigScale})`,
          transformOrigin: "left center",
          fontFamily: FONT_SERIF,
          fontSize: 220,
          lineHeight: 0.95,
          letterSpacing: "-0.03em",
        }}
      >
        <AnimatedCount to={daysActive} durationFrames={50} />{" "}
        <span style={{ fontSize: 120 }}>{daysActive === 1 ? "día" : "días"}</span>
      </div>
      <div
        style={{
          fontFamily: FONT_SERIF,
          fontSize: 100,
          color: COLORS.dim,
          marginTop: 12,
          opacity: big,
        }}
      >
        en Socket.
      </div>
      <div
        style={{
          opacity: sub,
          marginTop: 60,
          fontFamily: FONT_SANS,
          fontSize: 44,
          color: COLORS.ink,
          lineHeight: 1.3,
        }}
      >
        Tu día favorito fue el{" "}
        <span style={{ color: COLORS.lime, fontWeight: 700 }}>{weekday}</span>.
      </div>
    </AbsoluteFill>
  );
};
