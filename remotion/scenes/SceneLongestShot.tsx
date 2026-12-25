import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { COLORS, FONT_SANS, FONT_SERIF, fmtClub } from "../lib/theme";
import { AnimatedCount } from "../lib/AnimatedCount";

export const SceneLongestShot: React.FC<{
  club: string;
  carry: number;
}> = ({ club, carry }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const eye = spring({ frame, fps, config: { damping: 180 } });
  const head = spring({ frame: frame - 10, fps, config: { damping: 180 } });
  const bigS = spring({ frame: frame - 25, fps, config: { damping: 160 } });
  const bigScale = interpolate(bigS, [0, 1], [0.8, 1]);

  // Trajectory draw from frame 60 to 110
  const trajT = interpolate(frame, [60, 110], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const PATH_LEN = 1600;
  const dashOffset = PATH_LEN - PATH_LEN * trajT;

  // Ball along path: use trajT as x fraction, parabola for y
  const w = 900;
  const h = 300;
  const x0 = 60;
  const x1 = w - 60;
  const ballX = interpolate(trajT, [0, 1], [x0, x1]);
  const bt = (ballX - x0) / (x1 - x0);
  const ballY = h - 40 - 4 * 180 * bt * (1 - bt);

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
        Tu bomba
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
        Tu tiro más largo
      </h2>
      <div
        style={{
          opacity: bigS,
          transform: `scale(${bigScale})`,
          transformOrigin: "left center",
          fontFamily: FONT_SERIF,
          fontSize: 320,
          lineHeight: 0.9,
          color: COLORS.lime,
          letterSpacing: "-0.03em",
          marginTop: 24,
        }}
      >
        <AnimatedCount to={carry} decimals={1} durationFrames={60} />
        <span
          style={{
            fontSize: 110,
            color: COLORS.dim,
            marginLeft: 20,
            letterSpacing: 0,
          }}
        >
          m
        </span>
      </div>
      <div
        style={{
          fontFamily: FONT_SANS,
          fontSize: 44,
          color: COLORS.dim,
          marginTop: 24,
          opacity: bigS,
        }}
      >
        Con el <strong style={{ color: COLORS.ink }}>{fmtClub(club)}</strong>.
      </div>

      {/* Trajectory SVG */}
      <svg
        viewBox={`0 0 ${w} ${h}`}
        style={{ width: "100%", marginTop: 60 }}
        xmlns="http://www.w3.org/2000/svg"
      >
        <line
          x1={x0}
          y1={h - 40}
          x2={x1}
          y2={h - 40}
          stroke="#ecfdf533"
          strokeWidth={2}
        />
        <circle cx={x0} cy={h - 40} r={10} fill={COLORS.lime} />
        <g transform={`translate(${x1}, ${h - 40})`}>
          <line x1={0} y1={0} x2={0} y2={-60} stroke="#ecfdf588" strokeWidth={3} />
          <path d="M 0 -60 L 30 -48 L 0 -36 Z" fill={COLORS.emerald} />
        </g>
        <path
          d={`M ${x0} ${h - 40} Q ${(x0 + x1) / 2} ${h - 40 - 360} ${x1} ${h - 40}`}
          fill="none"
          stroke={COLORS.lime}
          strokeWidth={6}
          strokeLinecap="round"
          strokeDasharray={PATH_LEN}
          strokeDashoffset={dashOffset}
        />
        {trajT > 0 && trajT < 1 && (
          <circle cx={ballX} cy={ballY} r={14} fill="#ffffff" />
        )}
      </svg>
    </AbsoluteFill>
  );
};
