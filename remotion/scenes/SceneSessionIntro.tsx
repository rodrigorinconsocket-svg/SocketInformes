import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { COLORS, FONT_SANS, FONT_SERIF } from "../lib/theme";

export const SceneSessionIntro: React.FC<{
  firstName: string;
  sessionNumber: number;
  sessionDateLabel: string;
}> = ({ firstName, sessionNumber, sessionDateLabel }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const logo = spring({ frame, fps, config: { damping: 180 } });
  const eye = spring({ frame: frame - 10, fps, config: { damping: 180 } });
  const name = spring({
    frame: frame - 25,
    fps,
    config: { damping: 160, mass: 1.2 },
  });
  const nameScale = interpolate(name, [0, 1], [0.92, 1]);
  const dateS = spring({ frame: frame - 45, fps, config: { damping: 180 } });

  return (
    <AbsoluteFill
      style={{
        background:
          "radial-gradient(circle at 30% 20%, #0d6b3a55 0%, transparent 55%), radial-gradient(circle at 80% 85%, #d9f99d22 0%, transparent 55%), #050a07",
        color: COLORS.ink,
        justifyContent: "center",
        alignItems: "center",
        textAlign: "center",
        padding: 80,
      }}
    >
      <div
        style={{
          opacity: logo,
          fontFamily: FONT_SERIF,
          color: COLORS.lime,
          fontSize: 52,
          marginBottom: 32,
        }}
      >
        Socket
      </div>
      <div
        style={{
          opacity: eye,
          color: COLORS.lime,
          letterSpacing: 10,
          fontSize: 26,
          textTransform: "uppercase",
          fontWeight: 700,
          fontFamily: FONT_SANS,
          marginBottom: 20,
        }}
      >
        Sesión #{sessionNumber}
      </div>
      <h1
        style={{
          opacity: name,
          transform: `scale(${nameScale})`,
          fontFamily: FONT_SERIF,
          fontSize: 240,
          lineHeight: 1,
          color: COLORS.ink,
          margin: 0,
          letterSpacing: "-0.03em",
        }}
      >
        {firstName}
      </h1>
      <div
        style={{
          opacity: dateS,
          marginTop: 24,
          fontFamily: FONT_SANS,
          fontSize: 36,
          color: COLORS.dim,
          letterSpacing: 2,
        }}
      >
        {sessionDateLabel}
      </div>
    </AbsoluteFill>
  );
};
