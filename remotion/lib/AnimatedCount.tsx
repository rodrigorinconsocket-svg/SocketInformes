import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";

export const AnimatedCount: React.FC<{
  to: number;
  decimals?: number;
  durationFrames?: number;
  style?: React.CSSProperties;
  suffix?: string;
}> = ({ to, decimals = 0, durationFrames = 50, style, suffix = "" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = interpolate(frame, [0, durationFrames], [0, 1], {
    extrapolateRight: "clamp",
    extrapolateLeft: "clamp",
  });
  // easeOutExpo
  const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
  const value = to * eased;
  const fpsHint = fps;
  void fpsHint;
  return (
    <span style={style}>
      {value.toFixed(decimals)}
      {suffix}
    </span>
  );
};
