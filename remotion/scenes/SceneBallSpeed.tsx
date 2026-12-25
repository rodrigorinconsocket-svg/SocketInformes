import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { COLORS, FONT_SANS, FONT_SERIF, fmtClub } from "../lib/theme";
import { AnimatedCount } from "../lib/AnimatedCount";

export const SceneBallSpeed: React.FC<{
  club: string;
  mph: number;
  smash: number | null;
}> = ({ club, mph, smash }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const eye = spring({ frame, fps, config: { damping: 180 } });
  const head = spring({ frame: frame - 10, fps, config: { damping: 180 } });
  const bigS = spring({ frame: frame - 25, fps, config: { damping: 160 } });
  const sub = spring({ frame: frame - 70, fps, config: { damping: 180 } });
  const bigScale = interpolate(bigS, [0, 1], [0.8, 1]);

  return (
    <AbsoluteFill
      style={{
        background:
          "linear-gradient(180deg, #1a0510 0%, #050a07 100%)",
        color: COLORS.ink,
        justifyContent: "center",
        padding: 90,
      }}
    >
      <div
        style={{
          opacity: eye,
          color: COLORS.magenta,
          letterSpacing: 10,
          fontSize: 26,
          textTransform: "uppercase",
          fontWeight: 700,
          fontFamily: FONT_SANS,
          marginBottom: 32,
        }}
      >
        A toda velocidad
      </div>
      <h2
        style={{
          opacity: head,
          fontFamily: FONT_SERIF,
          fontSize: 110,
          lineHeight: 0.95,
          margin: 0,
          letterSpacing: "-0.02em",
        }}
      >
        Tu bola
        <br />
        más rápida
      </h2>
      <div
        style={{
          opacity: bigS,
          transform: `scale(${bigScale})`,
          transformOrigin: "left center",
          fontFamily: FONT_SERIF,
          fontSize: 340,
          lineHeight: 0.9,
          color: COLORS.magenta,
          letterSpacing: "-0.03em",
          marginTop: 24,
        }}
      >
        <AnimatedCount to={mph} decimals={1} durationFrames={60} />
        <span
          style={{
            fontSize: 110,
            color: COLORS.dim,
            marginLeft: 20,
            letterSpacing: 0,
          }}
        >
          mph
        </span>
      </div>
      <div
        style={{
          opacity: sub,
          fontFamily: FONT_SANS,
          fontSize: 44,
          color: COLORS.dim,
          marginTop: 40,
          lineHeight: 1.3,
        }}
      >
        Con el <strong style={{ color: COLORS.ink }}>{fmtClub(club)}</strong>.
        {smash !== null && (
          <>
            {" "}
            Mejor smash:{" "}
            <strong style={{ color: COLORS.ink }}>{smash.toFixed(2)}</strong>.
          </>
        )}
      </div>
    </AbsoluteFill>
  );
};
