"use client";

import { useAuth } from "@/lib/authContext";
import { useEffect, useMemo, useState } from "react";
import PinModal from "@/components/admin/pinModal";
import { useLocale } from "@/lib/localeContext";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Bar,
  BarChart,
} from "recharts";

interface AdminStatsData {
  rangeDays: number;
  overview: {
    visits30d: number;
    uniques30d: number;
    visitsPrev30d: number;
    uniquesPrev30d: number;
    visits7d: number;
    uniques7d: number;
    visitorsToday: number;
    returningVisitors: number;
    botEvents: number;
    avgTimeOnPageMs: number | null;
    avgMaxScrollPct: number | null;
  };
  series: Array<{ day: string; visits: number; uniques: number }>;
  topPages: Array<{ label: string; count: number }>;
  topReferrers: Array<{ label: string; count: number }>;
  topUtm: Array<{ label: string; count: number }>;
  geoTop: Array<{ label: string; count: number }>;
  deviceTop: Array<{ label: string; count: number }>;
  osTop: Array<{ label: string; count: number }>;
  recent: Array<{
    id: number;
    visitor: string;
    path: string | null;
    referrer: string | null;
    kind: string;
    country: string | null;
    device: string | null;
    os: string | null;
    is_bot: boolean;
    created_at: string;
  }>;
}

function fmtDuration(ms: number | null): string {
  if (ms === null || Number.isNaN(ms)) return "—";
  const seconds = Math.round(ms / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  return `${minutes}m ${seconds % 60}s`;
}

function delta(current: number, previous: number): string {
  if (previous === 0) return current > 0 ? "+∞%" : "0%";
  const pct = Math.round(((current - previous) / previous) * 100);
  return `${pct >= 0 ? "+" : ""}${pct}%`;
}

export default function AdminStatsPage() {
  const { isAuthenticated, isLoading } = useAuth();
  const { locale } = useLocale();
  const ar = locale === "ar";
  const [showPin, setShowPin] = useState(false);
  const [stats, setStats] = useState<AdminStatsData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    fetch("/api/admin/stats?days=30")
      .then((r) => (r.ok ? r.json() : r.json().then((b) => Promise.reject(new Error(b?.error ?? `HTTP ${r.status}`)))))
      .then((data) => {
        if (!cancelled) {
          setStats(data);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  const maxPageCount = useMemo(
    () => Math.max(1, ...(stats?.topPages ?? []).map((p) => p.count)),
    [stats]
  );

  const t = {
    title: ar ? "لوحة الإحصائيات" : "Stats Dashboard",
    subtitle: ar ? "من يزور موقعك، ومن أين يأتي، وماذا يفعل" : "Who visits, from where, and what they do",
    visits30: ar ? "زيارات آخر ٣٠ يوم" : "Visits (30d)",
    uniques30: ar ? "زوار فريدون (٣٠ يوم)" : "Uniques (30d)",
    visits7: ar ? "زيارات آخر ٧ أيام" : "Visits (7d)",
    today: ar ? "زوار اليوم" : "Today",
    returning: ar ? "عائدون" : "Returning",
    bots: ar ? "بوتات مستثناة" : "Bots filtered",
    avgTime: ar ? "متوسط وقت الصفحة" : "Avg. time on page",
    avgScroll: ar ? "متوسط التمرير" : "Avg. scroll depth",
    trend: ar ? "الاتجاه — آخر ٣٠ يوم" : "Trend — last 30 days",
    pages: ar ? "أكثر الصفحات زيارة" : "Most visited pages",
    referrers: ar ? "المصادر" : "Referrers",
    utm: ar ? "حملات UTM" : "UTM campaigns",
    countries: ar ? "الدول" : "Countries",
    devices: ar ? "الأجهزة" : "Devices",
    os: ar ? "الأنظمة" : "Operating systems",
    recent: ar ? "آخر الأحداث" : "Recent events",
    empty: ar ? "لا توجد بيانات بعد." : "No data yet.",
    locked: ar ? "أدخل رمز PIN لعرض الإحصائيات" : "Enter your PIN to view stats",
    vsPrev: ar ? "مقابل ال٣٠ يوم السابقة" : "vs prior 30 days",
  };

  if (isLoading || loading) {
    return (
      <main className="min-h-screen bg-[#013837] text-[#F6E5C6] p-8">
        <p className="text-[#F6E5C6]/60">{ar ? "جارٍ التحميل…" : "Loading…"}</p>
      </main>
    );
  }

  if (!isAuthenticated) {
    return (
      <main className="min-h-screen bg-[#013837] text-[#F6E5C6] flex flex-col items-center justify-center gap-4 p-8">
        <p className="text-[#F6E5C6]/80">{t.locked}</p>
        <button
          onClick={() => setShowPin(true)}
          className="rounded-lg bg-[#066D6A] px-5 py-3 text-sm font-bold text-white hover:bg-[#055959]"
        >
          {ar ? "تسجيل الدخول" : "Login"}
        </button>
        {showPin && <PinModal onClose={() => setShowPin(false)} />}
      </main>
    );
  }

  if (error || !stats) {
    return (
      <main className="min-h-screen bg-[#013837] text-[#F6E5C6] p-8">
        <h1 className="text-2xl font-bold">{t.title}</h1>
        <p className="mt-4 text-red-300">{error ?? t.empty}</p>
      </main>
    );
  }

  const { overview } = stats;
  const cards: Array<{ label: string; value: string; sub?: string }> = [
    { label: t.visits30, value: String(overview.visits30d), sub: `${delta(overview.visits30d, overview.visitsPrev30d)} ${t.vsPrev}` },
    { label: t.uniques30, value: String(overview.uniques30d), sub: `${delta(overview.uniques30d, overview.uniquesPrev30d)} ${t.vsPrev}` },
    { label: t.visits7, value: String(overview.visits7d) },
    { label: t.today, value: String(overview.visitorsToday) },
    { label: t.returning, value: String(overview.returningVisitors) },
    { label: t.bots, value: String(overview.botEvents) },
    { label: t.avgTime, value: fmtDuration(overview.avgTimeOnPageMs) },
    { label: t.avgScroll, value: overview.avgMaxScrollPct === null ? "—" : `${Math.round(overview.avgMaxScrollPct)}%` },
  ];

  const chartData = stats.series.map((d) => ({ ...d, day: d.day.slice(5) }));

  return (
    <main className="min-h-screen bg-[#013837] text-[#F6E5C6]">
      <div className="mx-auto max-w-6xl px-6 py-10 space-y-8">
        <header>
          <h1 className="text-3xl font-bold">{t.title}</h1>
          <p className="mt-1 text-[#F6E5C6]/60 text-sm">{t.subtitle}</p>
        </header>

        {/* Overview cards */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {cards.map((card) => (
            <div
              key={card.label}
              className="rounded-xl border border-[#F6E5C6]/10 bg-[#F6E5C6]/5 p-4"
            >
              <p className="text-[11px] uppercase tracking-wide text-[#F6E5C6]/50">{card.label}</p>
              <p className="mt-1 text-2xl font-bold text-[#FFB703]">{card.value}</p>
              {card.sub && <p className="mt-1 text-[11px] text-[#F6E5C6]/45">{card.sub}</p>}
            </div>
          ))}
        </section>

        {/* Trend chart */}
        <section className="rounded-xl border border-[#F6E5C6]/10 bg-[#F6E5C6]/5 p-4">
          <h2 className="text-sm font-bold text-[#F6E5C6]/80 mb-3">{t.trend}</h2>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid stroke="rgba(246,229,198,0.08)" vertical={false} />
                <XAxis dataKey="day" tick={{ fill: "rgba(246,229,198,0.45)", fontSize: 10 }} />
                <YAxis tick={{ fill: "rgba(246,229,198,0.45)", fontSize: 10 }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ background: "#013837", border: "1px solid rgba(246,229,198,0.2)", borderRadius: 8 }}
                  labelStyle={{ color: "#F6E5C6" }}
                  itemStyle={{ color: "#FFB703" }}
                />
                <Area type="monotone" dataKey="visits" name={ar ? "زيارات" : "Visits"} stroke="#FFB703" fill="rgba(255,183,3,0.18)" strokeWidth={2} />
                <Area type="monotone" dataKey="uniques" name={ar ? "فريدون" : "Uniques"} stroke="#F6E5C6" fill="rgba(246,229,198,0.08)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Top pages */}
          <section className="rounded-xl border border-[#F6E5C6]/10 bg-[#F6E5C6]/5 p-4">
            <h2 className="text-sm font-bold text-[#F6E5C6]/80 mb-3">{t.pages}</h2>
            <div className="space-y-2">
              {stats.topPages.length === 0 && <p className="text-xs text-[#F6E5C6]/40">{t.empty}</p>}
              {stats.topPages.map((page) => (
                <div key={page.label} className="flex items-center gap-2 text-xs">
                  <span className="w-40 truncate text-[#F6E5C6]/70" title={page.label}>{page.label}</span>
                  <div className="flex-1 h-2 rounded bg-[#F6E5C6]/10 overflow-hidden">
                    <div className="h-full bg-[#FFB703]/80" style={{ width: `${(page.count / maxPageCount) * 100}%` }} />
                  </div>
                  <span className="w-8 text-right text-[#F6E5C6]/60">{page.count}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Referrers + UTM */}
          <section className="rounded-xl border border-[#F6E5C6]/10 bg-[#F6E5C6]/5 p-4 space-y-4">
            <div>
              <h2 className="text-sm font-bold text-[#F6E5C6]/80 mb-2">{t.referrers}</h2>
              <div className="flex flex-wrap gap-1.5">
                {stats.topReferrers.length === 0 && <p className="text-xs text-[#F6E5C6]/40">{t.empty}</p>}
                {stats.topReferrers.map((r) => (
                  <span key={r.label} className="rounded-full border border-[#F6E5C6]/15 px-2.5 py-1 text-[11px] text-[#F6E5C6]/70">
                    {r.label} · <b className="text-[#FFB703]">{r.count}</b>
                  </span>
                ))}
              </div>
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#F6E5C6]/80 mb-2">{t.utm}</h2>
              <div className="flex flex-wrap gap-1.5">
                {stats.topUtm.length === 0 && <p className="text-xs text-[#F6E5C6]/40">{t.empty}</p>}
                {stats.topUtm.map((r) => (
                  <span key={r.label} className="rounded-full border border-[#FFB703]/20 px-2.5 py-1 text-[11px] text-[#F6E5C6]/70">
                    {r.label} · <b className="text-[#FFB703]">{r.count}</b>
                  </span>
                ))}
              </div>
            </div>
          </section>

          {/* Geo top bar chart */}
          <section className="rounded-xl border border-[#F6E5C6]/10 bg-[#F6E5C6]/5 p-4">
            <h2 className="text-sm font-bold text-[#F6E5C6]/80 mb-3">{t.countries}</h2>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.geoTop} layout="vertical" margin={{ left: 8, right: 8 }}>
                  <XAxis type="number" hide allowDecimals={false} />
                  <YAxis dataKey="label" type="category" width={56} tick={{ fill: "rgba(246,229,198,0.6)", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: "rgba(246,229,198,0.05)" }} contentStyle={{ background: "#013837", border: "1px solid rgba(246,229,198,0.2)", borderRadius: 8 }} />
                  <Bar dataKey="count" fill="#FFB703" radius={[0, 4, 4, 0]} barSize={12} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Devices + OS */}
          <section className="rounded-xl border border-[#F6E5C6]/10 bg-[#F6E5C6]/5 p-4 grid grid-cols-2 gap-4">
            <div>
              <h2 className="text-sm font-bold text-[#F6E5C6]/80 mb-2">{t.devices}</h2>
              <ul className="space-y-1 text-xs text-[#F6E5C6]/70">
                {stats.deviceTop.length === 0 && <li className="text-[#F6E5C6]/40">{t.empty}</li>}
                {stats.deviceTop.map((d) => (
                  <li key={d.label} className="flex justify-between gap-2">
                    <span>{d.label}</span>
                    <span className="text-[#FFB703]">{d.count}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#F6E5C6]/80 mb-2">{t.os}</h2>
              <ul className="space-y-1 text-xs text-[#F6E5C6]/70">
                {stats.osTop.length === 0 && <li className="text-[#F6E5C6]/40">{t.empty}</li>}
                {stats.osTop.map((d) => (
                  <li key={d.label} className="flex justify-between gap-2">
                    <span>{d.label}</span>
                    <span className="text-[#FFB703]">{d.count}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </div>

        {/* Recent events */}
        <section className="rounded-xl border border-[#F6E5C6]/10 bg-[#F6E5C6]/5 p-4 overflow-x-auto">
          <h2 className="text-sm font-bold text-[#F6E5C6]/80 mb-3">{t.recent}</h2>
          <table className="w-full text-xs text-[#F6E5C6]/70">
            <thead>
              <tr className="text-[#F6E5C6]/40 text-left">
                <th className="py-1.5 pr-4 font-medium">{ar ? "التوقيت" : "Time"}</th>
                <th className="py-1.5 pr-4 font-medium">{ar ? "الزائر" : "Visitor"}</th>
                <th className="py-1.5 pr-4 font-medium">{ar ? "المسار" : "Path"}</th>
                <th className="py-1.5 pr-4 font-medium">{ar ? "الدولة" : "Country"}</th>
                <th className="py-1.5 pr-4 font-medium">{ar ? "الجهاز" : "Device"}</th>
                <th className="py-1.5 font-medium">{ar ? "النوع" : "Kind"}</th>
              </tr>
            </thead>
            <tbody>
              {stats.recent.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-4 text-center text-[#F6E5C6]/40">{t.empty}</td>
                </tr>
              )}
              {stats.recent.map((row) => (
                <tr key={row.id} className="border-t border-[#F6E5C6]/5">
                  <td className="py-1.5 pr-4 whitespace-nowrap text-[#F6E5C6]/45">
                    {new Date(row.created_at).toLocaleString(ar ? "ar-SA" : "en-US", {
                      month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
                    })}
                  </td>
                  <td className="py-1.5 pr-4 font-mono">{row.visitor}{row.is_bot ? " 🤖" : ""}</td>
                  <td className="py-1.5 pr-4 max-w-48 truncate" title={row.path ?? ""}>{row.path ?? "—"}</td>
                  <td className="py-1.5 pr-4">{row.country ?? "—"}</td>
                  <td className="py-1.5 pr-4">{row.device ?? "—"}</td>
                  <td className="py-1.5">{row.kind}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </main>
  );
}
