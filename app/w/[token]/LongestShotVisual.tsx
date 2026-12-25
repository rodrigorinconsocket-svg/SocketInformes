"use client";

import { useEffect, useRef, useState } from "react";

export function LongestShotVisual({ carry }: { carry: number }) {
  const ref = useRef<SVGSVGElement | null>(null);
  const [animate, setAnimate] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setAnimate(true);
        }
      },
      { threshold: 0.3 }
    );
    io.observe(node);
    return () => io.disconnect();
  }, []);

  const width = 700;
  const height = 180;
  const padding = 20;
  const start = { x: padding + 10, y: height - padding };
  const end = { x: width - padding - 10, y: height - padding };
  const apex = { x: (start.x + end.x) / 2, y: 30 };
  const path = `M ${start.x} ${start.y} Q ${apex.x} ${apex.y} ${end.x} ${end.y}`;

  return (
    <div className="longest-visual">
      <svg
        ref={ref}
        viewBox={`0 0 ${width} ${height}`}
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <linearGradient id="trajGrad" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#d9f99d" stopOpacity="0.2" />
            <stop offset="1" stopColor="#d9f99d" stopOpacity="1" />
          </linearGradient>
        </defs>

        {/* Ground line */}
        <line
          x1={padding}
          y1={height - padding}
          x2={width - padding}
          y2={height - padding}
          stroke="#ecfdf522"
          strokeWidth="1"
        />
        {/* Tee */}
        <circle cx={start.x} cy={start.y} r="4" fill="#d9f99d" />
        {/* Flag */}
        <g transform={`translate(${end.x}, ${end.y})`}>
          <line
            x1="0"
            y1="0"
            x2="0"
            y2="-30"
            stroke="#ecfdf588"
            strokeWidth="1.5"
          />
          <path
            d="M 0 -30 L 14 -24 L 0 -18 Z"
            fill="#10b981"
          />
        </g>
        {/* Trajectory path */}
        <path
          d={path}
          fill="none"
          stroke="url(#trajGrad)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray="1000"
          strokeDashoffset={animate ? 0 : 1000}
          style={{
            transition: "stroke-dashoffset 2s cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        />
        {/* Ball on trajectory */}
        {animate && (
          <circle r="7" fill="#ffffff">
            <animateMotion dur="2s" fill="freeze" rotate="auto">
              <mpath href="#carryPath" />
            </animateMotion>
          </circle>
        )}
        <path id="carryPath" d={path} fill="none" stroke="none" />
        {/* Carry label */}
        <text
          x={apex.x}
          y={apex.y + 40}
          textAnchor="middle"
          fill="#d9f99d"
          fontSize="20"
          fontFamily="var(--font-serif), Georgia, serif"
          opacity={animate ? 1 : 0}
          style={{ transition: "opacity 0.8s 1.2s" }}
        >
          {carry.toFixed(0)} m
        </text>
      </svg>
    </div>
  );
}
