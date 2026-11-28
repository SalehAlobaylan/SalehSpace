"use client";

import { useEffect } from "react";
import { trackClick } from "@/lib/trackClick";

const SESSION_KEY = "sa_track_ts";
const SESSION_WINDOW_MS = 30 * 60 * 1000; // 30 minutes

function now() {
  return Date.now();
}

function isAdminPath(pathname: string): boolean {
  return pathname.startsWith("/admin") || pathname.includes("/admin/");
}

function deriveElementLabel(el: HTMLElement): string {
  const explicit = el.getAttribute("data-track-label");
  if (explicit?.trim()) return explicit.trim().slice(0, 120);
  const aria = el.getAttribute("aria-label") || el.getAttribute("title");
  if (aria?.trim()) return aria.trim().slice(0, 120);
  const text = (el.innerText || el.textContent || "").replace(/\s+/g, " ").trim();
  return text.slice(0, 120);
}

export default function VisitorTracker() {
  useEffect(() => {
    const pathname = window.location.pathname || "/";
    if (isAdminPath(pathname)) return;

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
      path: pathname,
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

    // Unified click capture: outbound links + meaningful UI interactions
    const onClick = (event: MouseEvent) => {
      if (isAdminPath(window.location.pathname || "/")) return;
      const target = event.target as HTMLElement | null;
      if (!target) return;

      // 1) Outbound links leaving this origin
      const extAnchor = target.closest?.("a[href^='http']") as HTMLAnchorElement | null;
      if (extAnchor) {
        try {
          const href = new URL(extAnchor.href, window.location.href);
          if (href.origin !== window.location.origin) {
            const outbound = JSON.stringify({
              path: window.location.pathname,
              referrer: document.referrer || null,
              kind: "outbound",
              meta: {
                href: extAnchor.href,
                host: href.host,
                text: deriveElementLabel(extAnchor),
              },
            });
            if (navigator.sendBeacon) {
              navigator.sendBeacon(
                "/api/visitors",
                new Blob([outbound], { type: "application/json" })
              );
            }
            return;
          }
        } catch {
          // ignore malformed hrefs
        }
      }

      // 2) Internal interactive elements: explicit data-track, buttons, or internal links
      const trackedEl = target.closest?.(
        "[data-track], button, a[href]"
      ) as HTMLElement | null;
      if (!trackedEl) return;
      if (trackedEl.getAttribute("aria-hidden") === "true") return;

      const explicitAction = trackedEl.getAttribute("data-track");
      const label = deriveElementLabel(trackedEl);
      if (!explicitAction && !label) return;

      const tag = trackedEl.tagName.toLowerCase();
      const action =
        explicitAction || (tag === "a" ? "link" : "button");
      trackClick(action, label);
    };
    document.addEventListener("click", onClick, true);

    // Engagement beacon on page hide: time on page + max scroll depth.
    const onPageHide = () => {
      if (isAdminPath(window.location.pathname || "/")) return;
      measureScroll();
      const engagement = JSON.stringify({
        path: window.location.pathname,
        kind: "engagement",
        engagement: true,
        time_on_page_ms: now() - start,
        max_scroll_pct: maxScrollPct,
      });
      if (navigator.sendBeacon) {
        navigator.sendBeacon(
          "/api/visitors",
          new Blob([engagement], { type: "application/json" })
        );
      }
    };
    const onVisChange = () => {
      if (document.visibilityState === "hidden") onPageHide();
    };
    document.addEventListener("visibilitychange", onVisChange);
    window.addEventListener("pagehide", onPageHide);

    return () => {
      window.removeEventListener("scroll", measureScroll);
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("visibilitychange", onVisChange);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, []);

  return null;
}
