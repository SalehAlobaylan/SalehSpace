"use client";

import { useAuth } from "@/lib/authContext";
import { useEffect, useState } from "react";

interface VisitorStatsData {
  totalVisits: number;
  uniqueVisitors: number;
  returningVisitors: number;
  botsFiltered: number;
  visitorsToday: number;
  geoTop: Array<{ country: string; count: number }>;
  recentVisitors: Array<{
    id: number;
    ip_address: string;
    user_agent: string | null;
    country: string | null;
    first_seen_at: string;
    last_seen_at: string;
    visited_at: string;
    visit_count: number;
    device: string | null;
    os: string | null;
    is_bot: boolean;
  }>;
}

export default function VisitorStats({ locale }: { locale: "en" | "ar" }) {
  const { isAuthenticated } = useAuth();
  const [stats, setStats] = useState<VisitorStatsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;

    const fetchStats = async () => {
      try {
        const response = await fetch("/api/visitors");
        if (!response.ok) {
          let detail = `HTTP ${response.status}`;
          try {
            const body = await response.json();
            if (body?.error) detail = `${detail} — ${body.error}`;
          } catch {
            // ignore json parse errors
          }
          if (!cancelled) setError(detail);
          return;
        }
        const data = await response.json();
        if (!cancelled) {
          setStats(data);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to fetch stats");
          console.error("Failed to fetch visitor stats:", err);
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    fetchStats();
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  if (!isAuthenticated) return null;
  if (isLoading) {
    return (
      <div className="fixed bottom-20 left-4 bg-[#F6E5C6]/10 backdrop-blur-sm border border-[#F6E5C6]/20 rounded-xl p-4 z-40">
        <p className="text-sm text-[#F6E5C6]/70">
          {locale === "ar" ? "جارٍ تحميل الإحصائيات…" : "Loading stats…"}
        </p>
      </div>
    );
  }
  if (error || !stats) {
    return (
      <div className="fixed bottom-20 left-4 bg-[#F6E5C6]/10 backdrop-blur-sm border border-red-400/30 rounded-xl p-4 max-w-sm z-40">
        <h3 className="text-sm font-bold text-[#F6E5C6] mb-1">
          {locale === "ar" ? "إحصائيات الزوار" : "Visitor Statistics"}
        </h3>
        <p className="text-xs text-red-300/90">
          {locale === "ar" ? "تعذّر تحميل الإحصائيات." : "Could not load stats."}
        </p>
        {error && <p className="text-[11px] text-[#F6E5C6]/50 mt-1 font-mono break-all">{error}</p>}
      </div>
    );
  }

  const ar = locale === "ar";
  const visible = showAll ? stats.recentVisitors : stats.recentVisitors.slice(0, 5);
  const humanCount: string[] = [
    ar ? "زيارات كلي" : "Total visits",
    ar ? "زوار فريدون" : "Unique visitors",
    ar ? "عائدون" : "Returning",
    ar ? "اليوم" : "Today",
    ar ? "بوتات مستثناة" : "Bots filtered",
  ];

  return (
    <div className="fixed bottom-20 left-4 bg-[#F6E5C6]/10 backdrop-blur-sm border border-[#F6E5C6]/20 rounded-xl p-4 max-w-sm z-40 max-h-[70vh] overflow-y-auto">
      <h3 className="text-lg font-bold text-[#F6E5C6] mb-3">
        {ar ? "إحصائيات الزوار" : "Visitor Statistics"}
      </h3>

      <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
        {[
          [stats.totalVisits, humanCount[0]],
          [stats.uniqueVisitors, humanCount[1]],
          [stats.returningVisitors, humanCount[2]],
          [stats.visitorsToday, humanCount[3]],
          [stats.botsFiltered, humanCount[4]],
        ].map(([value, label]) => (
          <div key={label} className="flex justify-between gap-2">
            <span className="text-[#F6E5C6]/70">{label}:</span>
            <span className="text-[#FFB703] font-bold">{value}</span>
          </div>
        ))}
      </div>

      {stats.geoTop.length > 0 && (
        <div className="mt-4 pt-4 border-t border-[#F6E5C6]/20">
          <p className="text-xs text-[#F6E5C6]/50 mb-2">{ar ? "الدول:" : "By country:"}</p>
          <div className="flex flex-wrap gap-1.5">
            {stats.geoTop.map((g) => (
              <span
                key={g.country}
                className="text-[11px] px-2 py-0.5 rounded-full bg-[#F6E5C6]/10 text-[#F6E5C6]/70"
              >
                {g.country} · {g.count}
              </span>
            ))}
          </div>
        </div>
      )}

      {stats.recentVisitors.length > 0 && (
        <div className="mt-4 pt-4 border-t border-[#F6E5C6]/20">
          <p className="text-xs text-[#F6E5C6]/50 mb-2">
            {ar ? "آخر الزيارات:" : "Recent visits:"}
          </p>
          <div className="space-y-1.5">
            {visible.map((visitor) => (
              <div key={visitor.id} className="text-xs text-[#F6E5C6]/60 leading-relaxed">
                <span className="font-mono">{visitor.ip_address}</span>
                {visitor.country && <span> · {visitor.country}</span>}
                {visitor.visit_count > 1 && <span> · ×{visitor.visit_count}</span>}
                {visitor.is_bot && <span className="text-[#F6E5C6]/40"> (bot)</span>}
                <span className="mx-1">•</span>
                <span>
                  {new Date(visitor.visited_at).toLocaleString(
                    ar ? "ar-SA" : "en-US",
                    { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }
                  )}
                </span>
              </div>
            ))}
          </div>
          <button
            onClick={() => setShowAll((v) => !v)}
            className="mt-2 text-[11px] text-[#FFB703]/80 hover:text-[#FFB703]"
          >
            {showAll ? (ar ? "عرض أقل" : "Show less") : ar ? "عرض الكل" : "Show all"}
          </button>
        </div>
      )}
    </div>
  );
}
