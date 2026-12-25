"use client";

import { useEffect, useRef, useState } from "react";

type Props = {
  activeDays: string[];
  periodStart: string;
  periodEnd: string;
};

export function CalendarPulse({ activeDays, periodStart, periodEnd }: Props) {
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

  const start = new Date(periodStart + "T12:00:00Z");
  const end = new Date(periodEnd + "T12:00:00Z");
  const days: Array<{ date: string; active: boolean }> = [];
  for (
    let d = new Date(start);
    d.getTime() <= end.getTime();
    d.setUTCDate(d.getUTCDate() + 1)
  ) {
    const iso = d.toISOString().slice(0, 10);
    days.push({ date: iso, active: activeDays.includes(iso) });
  }

  // Padding del primer día a lunes = 1
  const firstDow = (start.getUTCDay() + 6) % 7;

  return (
    <div ref={ref} className="cal-pulse">
      <div className="cal-head">
        <span>L</span>
        <span>M</span>
        <span>X</span>
        <span>J</span>
        <span>V</span>
        <span>S</span>
        <span>D</span>
      </div>
      <div className="cal-grid">
        {Array.from({ length: firstDow }).map((_, i) => (
          <span key={`pad-${i}`} className="cal-cell empty" />
        ))}
        {days.map((d, i) => (
          <span
            key={d.date}
            className={`cal-cell ${d.active ? "active" : ""} ${
              visible ? "in" : ""
            }`}
            style={{
              transitionDelay: `${(firstDow + i) * 18}ms`,
            }}
          />
        ))}
      </div>
    </div>
  );
}
