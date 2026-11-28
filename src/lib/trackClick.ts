"use client";

let lastKey = "";
let lastTs = 0;

/**
 * Lightweight, non-blocking interaction tracker for SalehSpace.
 * Skips /admin routes automatically and deduplicates accidental rapid double-clicks.
 */
export function trackClick(
  action: string,
  label?: string,
  extra?: Record<string, string | number | boolean>
): void {
  if (typeof window === "undefined") return;
  const pathname = window.location.pathname || "/";
  if (pathname.startsWith("/admin") || pathname.includes("/admin/")) return;

  const cleanAction = action.trim().slice(0, 80);
  const cleanLabel = (label || cleanAction).trim().slice(0, 140);
  if (!cleanAction) return;

  const now = Date.now();
  const dedupeKey = `${cleanAction}:${cleanLabel}`;
  if (dedupeKey === lastKey && now - lastTs < 400) return;
  lastKey = dedupeKey;
  lastTs = now;

  const body = JSON.stringify({
    path: pathname,
    kind: "click",
    meta: {
      action: cleanAction,
      label: cleanLabel,
      ...(extra || {}),
    },
  });

  try {
    if (navigator.sendBeacon) {
      navigator.sendBeacon(
        "/api/visitors",
        new Blob([body], { type: "application/json" })
      );
      return;
    }
    fetch("/api/visitors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // never interrupt UX
  }
}
