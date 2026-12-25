"use client";

import { useEffect } from "react";

export function Beacon({ token }: { token: string }) {
  useEffect(() => {
    // Evitamos registrar vistas en modo prerender/robots simples
    if (typeof navigator === "undefined") return;
    // Debounce con sessionStorage: 1 vista por token y pestaña cada 15 min
    const key = `v:${token}`;
    const last = Number(sessionStorage.getItem(key) ?? 0);
    const now = Date.now();
    if (now - last < 15 * 60 * 1000) return;
    sessionStorage.setItem(key, String(now));
    // beacon
    const url = `/api/r/${encodeURIComponent(token)}/view`;
    const payload = JSON.stringify({ source: "landing" });
    try {
      if (navigator.sendBeacon) {
        const blob = new Blob([payload], { type: "application/json" });
        navigator.sendBeacon(url, blob);
      } else {
        fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: payload,
          keepalive: true,
        }).catch(() => {});
      }
    } catch {
      // ignore
    }
  }, [token]);

  return null;
}
