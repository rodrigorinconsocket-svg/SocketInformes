"use client";

import { useEffect, useRef, useState } from "react";

export function CounterReveal({
  value,
  decimals = 0,
  duration = 1600,
  prefix = "",
  suffix = "",
  className,
}: {
  value: number;
  decimals?: number;
  duration?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const [display, setDisplay] = useState<string>("0");

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    let started = false;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting && !started) {
            started = true;
            const start = performance.now();
            const tick = (now: number) => {
              const t = Math.min(1, (now - start) / duration);
              // easeOutExpo for punchy stat drop
              const eased =
                t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
              const cur = value * eased;
              setDisplay(cur.toFixed(decimals));
              if (t < 1) requestAnimationFrame(tick);
              else setDisplay(value.toFixed(decimals));
            };
            requestAnimationFrame(tick);
          } else if (!e.isIntersecting && started) {
            started = false;
            setDisplay("0");
          }
        }
      },
      { threshold: 0.5 }
    );
    io.observe(node);
    return () => io.disconnect();
  }, [value, decimals, duration]);

  return (
    <span ref={ref} className={className}>
      {prefix}
      {display}
      {suffix}
    </span>
  );
}
