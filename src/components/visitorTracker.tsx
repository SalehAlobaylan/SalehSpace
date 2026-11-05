"use client";

import { useEffect } from "react";

const SESSION_KEY = "sa_track_ts";
const SESSION_WINDOW_MS = 30 * 60 * 1000; // 30 minutes

function now() {
  return Date.now();
}

export default function VisitorTracker() {
  useEffect(() => {
    const start = now();
    let maxScrollPct = 0;

    const measureScroll = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      if (max > 0) {
        maxScrollPct = Math.max(maxScrollPct, Math.round((doc.scrollTop / max) * 100));
      } else {
        maxScrollPct = Math.max(maxScrollPct, 100);
      }
    };
    measureScroll();
    window.addEventListener("scroll", measureScroll, { passive: true });

    const utm = new URLSearchParams(window.location.search);
    const payload = {
      path: window.location.pathname,
      referrer: document.referrer || null,
      utm_source: utm.get("utm_source"),
      utm_medium: utm.get("utm_medium"),
      utm_campaign: utm.get("utm_campaign"),
    };

    // Dedupe pageviews to one per 30-minute window per browser session.
    const last = Number(sessionStorage.getItem(SESSION_KEY) || "0");
    const shouldSendPageView = !Number.isFinite(last) || now() - last > SESSION_WINDOW_MS;
    if (shouldSendPageView) {
      sessionStorage.setItem(SESSION_KEY, String(now()));
      fetch("/api/visitors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }).catch((error) => console.error("Failed to track visitor:", error));
    }

    // Outbound click capture: links leaving this origin.
    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest?.("a[href^='http']") as HTMLAnchorElement | null;
      if (!anchor) return;
      try {
        const href = new URL(anchor.href, window.location.href);
        if (href.origin === window.location.origin) return;
        const outbound = JSON.stringify({
          path: window.location.pathname,
          referrer: document.referrer || null,
          kind: "outbound",
          meta: {
            href: anchor.href,
            host: href.host,
            text: (anchor.innerText || anchor.getAttribute("aria-label") || "").trim().slice(0, 200),
          },
        });
        if (navigator.sendBeacon) {
          navigator.sendBeacon("/api/visitors", new Blob([outbound], { type: "application/json" }));
        }
      } catch {
        // ignore malformed hrefs
      }
    };
    document.addEventListener("click", onClick, true);

    // Engagement beacon on page hide: time on page + max scroll depth.
    const onPageHide = () => {
      measureScroll();
      const engagement = JSON.stringify({
        path: window.location.pathname,
        kind: "engagement",
        engagement: true,
        time_on_page_ms: now() - start,
        max_scroll_pct: maxScrollPct,
      });
      if (navigator.sendBeacon) {
        navigator.sendBeacon("/api/visitors", new Blob([engagement], { type: "application/json" }));
      }
    };
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") onPageHide();
    });
    window.addEventListener("pagehide", onPageHide);

    return () => {
      window.removeEventListener("scroll", measureScroll);
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, []);

  return null; // This component doesn't render anything
}
