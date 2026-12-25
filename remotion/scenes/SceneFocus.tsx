import {
  AbsoluteFill,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { COLORS, FONT_SANS, FONT_SERIF } from "../lib/theme";

export const SceneFocus: React.FC<{
  focus: string;
}> = ({ focus }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const eye = spring({ frame, fps, config: { damping: 180 } });
  const quote = spring({ frame: frame - 15, fps, config: { damping: 180 } });

  return (
    <AbsoluteFill
      style={{
        background:
          "linear-gradient(135deg, #053d20 0%, #0d6b3a 100%)",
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
        En qué trabajamos
      </div>
      <div
        style={{
          opacity: quote,
          fontFamily: FONT_SERIF,
          fontSize: 90,
          lineHeight: 1.15,
          color: COLORS.ink,
          letterSpacing: "-0.02em",
        }}
      >
        <span
          style={{
            fontSize: 180,
            color: COLORS.lime,
            lineHeight: 0.6,
            marginRight: 8,
          }}
        >
          “
        </span>
        {focus}
      </div>
    </AbsoluteFill>
  );
};
