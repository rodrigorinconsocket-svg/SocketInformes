"use client";

import { useEffect, useRef, useState } from "react";
import { fmtClub } from "@/lib/format";

type Props = {
  clubs: Array<{ club: string; shots: number }>;
};

export function ClubsBar({ clubs }: Props) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setVisible(true);
        }
      },
      { threshold: 0.3 }
    );
    io.observe(node);
    return () => io.disconnect();
  }, []);

  const total = clubs.reduce((a, c) => a + c.shots, 0) || 1;
  const top5 = clubs.slice(0, 5);

  return (
    <div ref={ref} className="clubs-bar">
      {top5.map((c, i) => {
        const pct = Math.round((c.shots / total) * 100);
        return (
          <div key={c.club} className="club-row" style={{ transitionDelay: `${i * 120}ms` }}>
            <div className="label">
              <span className="rank">{i + 1}</span>
              <span className="name">{fmtClub(c.club)}</span>
            </div>
            <div className="bar-wrap">
              <div
                className={`bar ${visible ? "in" : ""}`}
                style={{
                  width: visible ? `${pct}%` : "0%",
                  transitionDelay: `${300 + i * 120}ms`,
                }}
              />
            </div>
            <div className="count">
              <span className="n">{c.shots}</span>
              <span className="p">{pct}%</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
