import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { COLORS, FONT_SANS, FONT_SERIF } from "../lib/theme";

export const SceneClosing: React.FC<{
  firstName: string;
  periodLabel: string;
  coachName: string;
}> = ({ firstName, periodLabel, coachName }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const title = spring({ frame, fps, config: { damping: 180 } });
  const sig = spring({ frame: frame - 20, fps, config: { damping: 180 } });
  const sigY = interpolate(sig, [0, 1], [30, 0]);

  return (
    <AbsoluteFill
      style={{
        background:
          "radial-gradient(circle at 50% 40%, #0a6b4388 0%, transparent 60%), #050a07",
        color: COLORS.ink,
        justifyContent: "center",
        alignItems: "center",
        textAlign: "center",
        padding: 90,
      }}
    >
      <div
        style={{
          opacity: title,
          fontFamily: FONT_SERIF,
          fontSize: 100,
          lineHeight: 1.05,
          letterSpacing: "-0.02em",
        }}
      >
        Gracias por este
        <br />
        {periodLabel}, {firstName}.
      </div>
      <div
        style={{
          opacity: sig,
          transform: `translateY(${sigY}px)`,
          marginTop: 80,
          fontFamily: FONT_SERIF,
          fontSize: 60,
          color: COLORS.lime,
        }}
      >
        — {coachName}
      </div>
    </AbsoluteFill>
  );
};
