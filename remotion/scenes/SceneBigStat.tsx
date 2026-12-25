import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { COLORS, FONT_SANS, FONT_SERIF } from "../lib/theme";
import { AnimatedCount } from "../lib/AnimatedCount";

export const SceneBigStat: React.FC<{
  eyebrow: string;
  headline: string;
  value: number;
  unit?: string;
  decimals?: number;
  sub?: string;
  color?: string;
}> = ({
  eyebrow,
  headline,
  value,
  unit,
  decimals = 0,
  sub,
  color = COLORS.lime,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const eyeS = spring({ frame, fps, config: { damping: 180 } });
  const headS = spring({ frame: frame - 10, fps, config: { damping: 180 } });
  const numS = spring({
    frame: frame - 20,
    fps,
    config: { damping: 180, mass: 1.5 },
  });
  const subS = spring({ frame: frame - 70, fps, config: { damping: 180 } });
  const numScale = interpolate(numS, [0, 1], [0.7, 1]);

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
          opacity: eyeS,
          color: COLORS.lime,
          letterSpacing: 10,
          fontSize: 26,
          textTransform: "uppercase",
          fontWeight: 700,
          fontFamily: FONT_SANS,
          marginBottom: 32,
        }}
      >
        {eyebrow}
      </div>
      <h2
        style={{
          opacity: headS,
          fontFamily: FONT_SERIF,
          fontSize: 130,
          lineHeight: 0.95,
          margin: 0,
          letterSpacing: "-0.02em",
        }}
      >
        {headline}
      </h2>
      <div
        style={{
          opacity: numS,
          transform: `scale(${numScale})`,
          transformOrigin: "left center",
          fontFamily: FONT_SERIF,
          fontSize: 420,
          lineHeight: 0.9,
          color,
          letterSpacing: "-0.04em",
          marginTop: 24,
        }}
      >
        <AnimatedCount to={value} decimals={decimals} durationFrames={60} />
        {unit && (
          <span
            style={{
              fontSize: 100,
              color: COLORS.dim,
              marginLeft: 20,
              letterSpacing: 0,
            }}
          >
            {unit}
          </span>
        )}
      </div>
      {sub && (
        <div
          style={{
            opacity: subS,
            fontFamily: FONT_SANS,
            fontSize: 44,
            color: COLORS.dim,
            marginTop: 32,
            lineHeight: 1.3,
          }}
        >
          {sub}
        </div>
      )}
    </AbsoluteFill>
  );
};
