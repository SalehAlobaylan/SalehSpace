"use client";

import { useAuth } from "@/lib/authContext";
import { useEffect, useState } from "react";
import Link from "next/link";

interface VisitorStatsData {
  totalVisits: number;
  uniqueVisitors: number;
  returningVisitors: number;
  botsFiltered: number;
  visitorsToday: number;
  avgTimeOnPageMs: number | null;
  recentVisitors: Array<{
    id: number;
    visitor: string;
    country: string | null;
    visited_at: string;
    visit_count: number;
    is_bot: boolean;
  }>;
}

export default function VisitorStats({ locale }: { locale: "en" | "ar" }) {
  const { isAuthenticated } = useAuth();
  const [stats, setStats] = useState<VisitorStatsData | null>(null);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    fetch("/api/visitors")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((data) => {
        if (!cancelled) setStats(data);
      })
      .catch((err) => console.error("Failed to fetch visitor stats:", err));
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  if (!isAuthenticated) return null;

  const ar = locale === "ar";

  if (!expanded) {
    return (
      <button
        type="button"
        onClick={() => setExpanded(true)}
        className="fixed bottom-16 left-4 z-40 inline-flex items-center gap-2 rounded-full bg-[#054A47]/90 backdrop-blur-md border border-[#40E0D0]/30 px-3 py-1.5 text-[11px] font-mono text-[#F6E5C6] shadow-lg hover:border-[#FFB703] transition cursor-pointer"
        title={ar ? "عرض إحصائيات الزوار" : "Expand visitor stats"}
      >
        <span className="w-1.5 h-1.5 rounded-full bg-[#40E0D0]" />
        <span>
          {ar ? "الزوار" : "Visitors"}
          {stats ? `: ${stats.visitorsToday} · ${stats.totalVisits}` : ""}
        </span>
      </button>
    );
  }

  return (
    <div className="fixed bottom-16 left-4 z-40 bg-[#054A47]/94 backdrop-blur-md border border-[#40E0D0]/35 rounded-xl p-3 w-56 shadow-2xl">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setExpanded(false)}
          className="text-sm font-bold text-[#F6E5C6] hover:text-[#40E0D0] cursor-pointer"
        >
          {ar ? "الزوار ▾" : "Visitors ▾"}
        </button>
        <Link
          href={`/${locale}/admin/stats`}
          className="text-[11px] text-[#FFB703] hover:text-[#FFB703]/80"
        >
          {ar ? "التفاصيل ←" : "Full stats →"}
        </Link>
      </div>

      {!stats ? (
        <p className="mt-2 text-xs text-[#F6E5C6]/50">
          {ar ? "جارٍ التحميل…" : "Loading…"}
        </p>
      ) : (
        <div className="mt-2 grid grid-cols-2 gap-1.5 text-xs">
          {[
            [ar ? "اليوم" : "Today", stats.visitorsToday],
            [ar ? "فريدون" : "Unique", stats.uniqueVisitors],
            [ar ? "زيارات" : "Visits", stats.totalVisits],
            [ar ? "عائدون" : "Returning", stats.returningVisitors],
          ].map(([label, value]) => (
            <div
              key={String(label)}
              className="rounded-lg bg-[#F6E5C6]/8 px-2 py-1.5 text-center"
            >
              <div className="text-[#FFB703] font-bold leading-none">{String(value)}</div>
              <div className="mt-1 text-[10px] text-[#F6E5C6]/65 leading-tight">{label}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
