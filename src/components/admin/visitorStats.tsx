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

  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    fetch("/api/visitors")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((data) => { if (!cancelled) setStats(data); })
      .catch((err) => console.error("Failed to fetch visitor stats:", err));
    return () => { cancelled = true; };
  }, [isAuthenticated]);

  if (!isAuthenticated) return null;

  const ar = locale === "ar";

  return (
    <div className="fixed bottom-20 left-4 z-40 bg-[#F6E5C6]/10 backdrop-blur-sm border border-[#F6E5C6]/20 rounded-xl p-3 w-56">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-bold text-[#F6E5C6]">
          {ar ? "الزوار" : "Visitors"}
        </span>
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
              className="rounded-lg bg-[#F6E5C6]/5 px-2 py-1.5 text-center"
            >
              <div className="text-[#FFB703] font-bold leading-none">{String(value)}</div>
              <div className="mt-1 text-[10px] text-[#F6E5C6]/50 leading-tight">{label}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
