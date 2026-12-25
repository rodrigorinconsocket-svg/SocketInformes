"use client";

import { useEffect } from "react";

export function WrappedBeacon({
  token,
  enabled,
}: {
  token: string;
  enabled: boolean;
}) {
  useEffect(() => {
    if (!enabled) return;
    if (typeof navigator === "undefined") return;
    const key = `vw:${token}`;
    const last = Number(sessionStorage.getItem(key) ?? 0);
    const now = Date.now();
    if (now - last < 15 * 60 * 1000) return;
    sessionStorage.setItem(key, String(now));
    const url = `/api/w/${encodeURIComponent(token)}/view`;
    try {
      if (navigator.sendBeacon) {
        navigator.sendBeacon(url, new Blob([""], { type: "application/json" }));
      } else {
        fetch(url, { method: "POST", keepalive: true }).catch(() => {});
      }
    } catch {
      // ignore
    }
  }, [token, enabled]);

  return null;
}
