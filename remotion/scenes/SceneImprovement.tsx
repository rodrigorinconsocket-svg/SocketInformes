import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { COLORS, FONT_SANS, FONT_SERIF, fmtClub } from "../lib/theme";

export const SceneImprovement: React.FC<{
  club: string;
  firstAvg: number;
  lastAvg: number;
  delta: number;
}> = ({ club, firstAvg, lastAvg, delta }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const eye = spring({ frame, fps, config: { damping: 180 } });
  const head = spring({ frame: frame - 10, fps, config: { damping: 180 } });
  const left = spring({ frame: frame - 25, fps, config: { damping: 180 } });
  const right = spring({ frame: frame - 45, fps, config: { damping: 180 } });
  const pillS = spring({ frame: frame - 60, fps, config: { damping: 180 } });
  const pillScale = interpolate(pillS, [0, 1], [0.6, 1]);

  const pillColor = delta >= 0 ? COLORS.emerald : COLORS.magenta;
  const pillText = delta >= 0 ? "+" + delta.toFixed(1) + " m" : delta.toFixed(1) + " m";

  return (
    <AbsoluteFill
      style={{
        background:
          "linear-gradient(180deg, #0a6b43 0%, #050a07 100%)",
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
        Tu progreso
      </div>
      <h2
        style={{
          opacity: head,
          fontFamily: FONT_SERIF,
          fontSize: 100,
          lineHeight: 0.95,
          margin: 0,
          letterSpacing: "-0.02em",
        }}
      >
        Con el {fmtClub(club)}
        <br />
        {delta >= 0 ? "ganaste metros." : "exploraste ritmo."}
      </h2>

      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          gap: 60,
          marginTop: 80,
        }}
      >
        <div style={{ opacity: left }}>
          <div
            style={{
              fontFamily: FONT_SANS,
              fontSize: 28,
              color: COLORS.dim,
              letterSpacing: 4,
              textTransform: "uppercase",
              fontWeight: 700,
            }}
          >
            Primera
          </div>
          <div
            style={{
              fontFamily: FONT_SERIF,
              fontSize: 150,
              color: COLORS.ink,
              lineHeight: 1,
            }}
          >
            {firstAvg.toFixed(1)}
          </div>
        </div>
        <div
          style={{
            opacity: right,
            fontSize: 120,
            color: COLORS.emerald,
          }}
        >
          →
        </div>
        <div style={{ opacity: right }}>
          <div
            style={{
              fontFamily: FONT_SANS,
              fontSize: 28,
              color: COLORS.dim,
              letterSpacing: 4,
              textTransform: "uppercase",
              fontWeight: 700,
            }}
          >
            Última
          </div>
          <div
            style={{
              fontFamily: FONT_SERIF,
              fontSize: 150,
              color: COLORS.lime,
              lineHeight: 1,
            }}
          >
            {lastAvg.toFixed(1)}
          </div>
        </div>
      </div>

      <div
        style={{
          opacity: pillS,
          transform: `scale(${pillScale})`,
          transformOrigin: "left center",
          display: "inline-block",
          background: pillColor,
          color: "#052e1a",
          borderRadius: 999,
          padding: "20px 40px",
          fontSize: 48,
          fontWeight: 800,
          fontFamily: FONT_SANS,
          marginTop: 60,
          alignSelf: "flex-start",
        }}
      >
        {pillText} de carry medio
      </div>
    </AbsoluteFill>
  );
};
