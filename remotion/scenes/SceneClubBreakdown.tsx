import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { COLORS, FONT_SANS, FONT_SERIF, fmtClub } from "../lib/theme";
import { AnimatedCount } from "../lib/AnimatedCount";

/* Intérpretes (mismos signos que lib/pdf/club-reference.ts) */
function f2pLabel(f: number | null): string {
  if (f === null) return "—";
  const a = Math.abs(f);
  if (a < 1) return "Neutro";
  if (f > 0) return a < 3 ? "Fade suave" : "Fade / Slice";
  return a < 3 ? "Draw suave" : "Draw / Hook";
}
function f2pColor(f: number | null): string {
  if (f === null) return COLORS.dim;
  const a = Math.abs(f);
  if (a < 1) return COLORS.lime;
  if (a < 3) return COLORS.warm;
  return COLORS.magenta;
}

function pathLabel(p: number | null): string {
  if (p === null) return "—";
  const a = Math.abs(p);
  if (a < 0.5) return "Recto";
  return p > 0 ? "In-to-out" : "Out-to-in";
}

function faceLabel(f: number | null): string {
  if (f === null) return "—";
  const a = Math.abs(f);
  if (a < 0.5) return "Cuadrada";
  return f > 0 ? "Abierta" : "Cerrada";
}

export type ClubBreakdownProps = {
  club: string;
  shotCount: number;
  avgCarry: number | null;
  avgTotal: number | null;
  avgClubSpeed: number | null;
  avgBallSpeed: number | null;
  avgSmash: number | null;
  avgSpin: number | null;
  avgLaunchAngle: number | null;
  avgAttackAngle: number | null;
  avgClubPath: number | null;
  avgFaceAngle: number | null;
  avgFaceToPath: number | null;
  avgMaxHeight: number | null;
  avgHangTime: number | null;
  bestCarry: number | null;
};

export const SceneClubBreakdown: React.FC<ClubBreakdownProps> = (props) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const eye = spring({ frame, fps, config: { damping: 180 } });
  const title = spring({
    frame: frame - 10,
    fps,
    config: { damping: 140, mass: 1.5 },
  });
  const grid = spring({ frame: frame - 24, fps, config: { damping: 180 } });
  const best = spring({ frame: frame - 60, fps, config: { damping: 180 } });
  const flight = spring({ frame: frame - 80, fps, config: { damping: 180 } });
  const swing = spring({ frame: frame - 100, fps, config: { damping: 180 } });

  const titleScale = interpolate(title, [0, 1], [0.8, 1]);
  const gridY = interpolate(grid, [0, 1], [30, 0]);

  return (
    <AbsoluteFill
      style={{
        background: "linear-gradient(180deg, #0a1a0f 0%, #050a07 100%)",
        color: COLORS.ink,
        padding: 70,
        paddingTop: 110,
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* Header */}
      <div
        style={{
          opacity: eye,
          color: COLORS.lime,
          letterSpacing: 10,
          fontSize: 22,
          textTransform: "uppercase",
          fontWeight: 700,
          fontFamily: FONT_SANS,
          marginBottom: 14,
        }}
      >
        Lo que diste con el
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          gap: 24,
          flexWrap: "wrap",
        }}
      >
        <h2
          style={{
            opacity: title,
            transform: `scale(${titleScale})`,
            transformOrigin: "left bottom",
            fontFamily: FONT_SERIF,
            fontSize: 160,
            lineHeight: 0.9,
            color: COLORS.lime,
            margin: 0,
            letterSpacing: "-0.03em",
          }}
        >
          {fmtClub(props.club)}
        </h2>
        <div
          style={{
            opacity: title,
            fontFamily: FONT_SANS,
            fontSize: 30,
            color: COLORS.dim,
          }}
        >
          {props.shotCount} tiros
        </div>
      </div>

      {/* Grid 2x3 métricas principales */}
      <div
        style={{
          opacity: grid,
          transform: `translateY(${gridY}px)`,
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 18,
          marginTop: 44,
        }}
      >
        <MetricCard label="Carry medio" value={props.avgCarry} unit="m" decimals={1} />
        <MetricCard
          label="Total medio"
          value={props.avgTotal}
          unit="m"
          decimals={1}
        />
        <MetricCard
          label="Club speed"
          value={props.avgClubSpeed}
          unit="mph"
          decimals={1}
        />
        <MetricCard
          label="Ball speed"
          value={props.avgBallSpeed}
          unit="mph"
          decimals={1}
        />
        <MetricCard label="Smash" value={props.avgSmash} decimals={2} />
        <MetricCard
          label="Spin"
          value={props.avgSpin}
          unit="rpm"
          decimals={0}
        />
      </div>

      {/* Mejor carry */}
      {props.bestCarry !== null && (
        <div
          style={{
            opacity: best,
            marginTop: 28,
            padding: "22px 28px",
            background: "#0d6b3a40",
            border: `2px solid ${COLORS.emerald}`,
            borderRadius: 24,
            display: "flex",
            alignItems: "center",
            gap: 24,
          }}
        >
          <div
            style={{
              fontFamily: FONT_SANS,
              fontSize: 20,
              color: COLORS.dim,
              textTransform: "uppercase",
              letterSpacing: 3,
              fontWeight: 700,
            }}
          >
            Mejor carry
          </div>
          <div
            style={{
              fontFamily: FONT_SERIF,
              fontSize: 90,
              color: COLORS.lime,
              lineHeight: 1,
            }}
          >
            <AnimatedCount to={props.bestCarry} decimals={1} durationFrames={40} />
            <span style={{ fontSize: 42, color: COLORS.dim, marginLeft: 10 }}>
              m
            </span>
          </div>
        </div>
      )}

      {/* Vuelo de bola */}
      {(props.avgMaxHeight !== null ||
        props.avgHangTime !== null ||
        props.avgLaunchAngle !== null) && (
        <div style={{ opacity: flight, marginTop: 20 }}>
          <div
            style={{
              fontFamily: FONT_SANS,
              fontSize: 20,
              color: COLORS.warm,
              textTransform: "uppercase",
              letterSpacing: 4,
              fontWeight: 700,
              marginBottom: 10,
            }}
          >
            Vuelo de bola
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr 1fr",
              gap: 14,
            }}
          >
            <MiniStat
              label="Altura"
              value={props.avgMaxHeight}
              unit="m"
              decimals={0}
            />
            <MiniStat
              label="En el aire"
              value={props.avgHangTime}
              unit="s"
              decimals={1}
            />
            <MiniStat
              label="Launch"
              value={props.avgLaunchAngle}
              unit="°"
              decimals={1}
            />
          </div>
        </div>
      )}

      {/* Swing: Path / Face / F→P con lectura */}
      <div style={{ opacity: swing, marginTop: 20 }}>
        <div
          style={{
            fontFamily: FONT_SANS,
            fontSize: 20,
            color: COLORS.magenta,
            textTransform: "uppercase",
            letterSpacing: 4,
            fontWeight: 700,
            marginBottom: 10,
          }}
        >
          Impacto
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr 1fr",
            gap: 14,
          }}
        >
          <SwingStat
            label="Club path"
            value={props.avgClubPath}
            interp={pathLabel(props.avgClubPath)}
            color={COLORS.ink}
          />
          <SwingStat
            label="Face angle"
            value={props.avgFaceAngle}
            interp={faceLabel(props.avgFaceAngle)}
            color={COLORS.ink}
          />
          <SwingStat
            label="Face → Path"
            value={props.avgFaceToPath}
            interp={f2pLabel(props.avgFaceToPath)}
            color={f2pColor(props.avgFaceToPath)}
          />
        </div>
      </div>
    </AbsoluteFill>
  );
};

const MetricCard: React.FC<{
  label: string;
  value: number | null;
  unit?: string;
  decimals?: number;
}> = ({ label, value, unit, decimals = 1 }) => (
  <div
    style={{
      background: "#ffffff0a",
      border: "1px solid #ecfdf525",
      borderRadius: 24,
      padding: 20,
    }}
  >
    <div
      style={{
        fontFamily: FONT_SANS,
        fontSize: 20,
        letterSpacing: 3,
        textTransform: "uppercase",
        color: COLORS.dim,
        fontWeight: 700,
      }}
    >
      {label}
    </div>
    <div
      style={{
        fontFamily: FONT_SERIF,
        fontSize: 82,
        color: COLORS.ink,
        lineHeight: 1,
        marginTop: 8,
      }}
    >
      {value === null ? (
        "—"
      ) : (
        <>
          <AnimatedCount to={value} decimals={decimals} durationFrames={40} />
          {unit && (
            <span
              style={{
                fontSize: 36,
                color: COLORS.dim,
                marginLeft: 8,
              }}
            >
              {unit}
            </span>
          )}
        </>
      )}
    </div>
  </div>
);

const MiniStat: React.FC<{
  label: string;
  value: number | null;
  unit?: string;
  decimals?: number;
}> = ({ label, value, unit, decimals = 1 }) => (
  <div
    style={{
      background: "#ffffff08",
      border: "1px solid #ecfdf518",
      borderRadius: 18,
      padding: 14,
    }}
  >
    <div
      style={{
        fontFamily: FONT_SANS,
        fontSize: 15,
        letterSpacing: 2,
        textTransform: "uppercase",
        color: COLORS.dim,
        fontWeight: 700,
      }}
    >
      {label}
    </div>
    <div
      style={{
        fontFamily: FONT_SERIF,
        fontSize: 54,
        color: COLORS.warm,
        lineHeight: 1,
        marginTop: 4,
      }}
    >
      {value === null
        ? "—"
        : value.toFixed(decimals) + (unit ? "" : "")}
      {value !== null && unit && (
        <span style={{ fontSize: 24, color: COLORS.dim, marginLeft: 6 }}>
          {unit}
        </span>
      )}
    </div>
  </div>
);

const SwingStat: React.FC<{
  label: string;
  value: number | null;
  interp: string;
  color: string;
}> = ({ label, value, interp, color }) => (
  <div
    style={{
      background: "#ffffff08",
      border: "1px solid #ecfdf518",
      borderRadius: 18,
      padding: 14,
    }}
  >
    <div
      style={{
        fontFamily: FONT_SANS,
        fontSize: 15,
        letterSpacing: 2,
        textTransform: "uppercase",
        color: COLORS.dim,
        fontWeight: 700,
      }}
    >
      {label}
    </div>
    <div
      style={{
        fontFamily: FONT_SERIF,
        fontSize: 52,
        color: COLORS.ink,
        lineHeight: 1,
        marginTop: 4,
      }}
    >
      {value === null
        ? "—"
        : (value > 0 ? "+" : "") + value.toFixed(1) + "°"}
    </div>
    <div
      style={{
        fontFamily: FONT_SANS,
        fontSize: 18,
        color,
        marginTop: 6,
        fontWeight: 600,
      }}
    >
      {interp}
    </div>
  </div>
);
