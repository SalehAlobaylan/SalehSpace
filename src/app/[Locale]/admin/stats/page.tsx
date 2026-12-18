"use client";

import { useAuth } from "@/lib/authContext";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BarChart3, Bot, FolderGit2, HeartHandshake, LogOut, Mail, RefreshCw, Sparkles } from "lucide-react";
import PinModal from "@/components/admin/pinModal";
import { useLocale } from "@/lib/localeContext";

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
    activeClickers30d: number;
    totalClicks30d: number;
  };
  series: Array<{ day: string; visits: number; uniques: number }>;
  topPages: Array<{ label: string; count: number }>;
  topClicks: Array<{ label: string; count: number }>;
  activeVisitors: Array<{
    visitor: string;
    country: string | null;
    device: string | null;
    clicks: number;
    lastActive: string;
    actions: string[];
  }>;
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
    target: string | null;
    country: string | null;
    device: string | null;
    os: string | null;
    is_bot: boolean;
    created_at: string;
  }>;
  productInterest?: {
    totalAllTime: number;
    totalInRange: number;
    withContactAllTime: number;
    uniqueInterested: number;
    byProduct: Array<{
      productId: "wahb" | "silah" | "emad" | "dawha";
      total: number;
      inRange: number;
      withContact: number;
      intents: Record<"try" | "demo" | "partner" | "follow", number>;
    }>;
    recent: Array<{
      id: number;
      productId: "wahb" | "silah" | "emad" | "dawha";
      intent: "try" | "demo" | "partner" | "follow";
      visitor: string;
      locale: string;
      contact: string | null;
      note: string | null;
      country: string | null;
      device: string | null;
      created_at: string;
      updated_at: string;
    }>;
  };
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

/** Lightweight zero-dependency SVG area chart for 30-day visits & uniques */
function TrendAreaChart({
  data,
  ar,
}: {
  data: Array<{ day: string; visits: number; uniques: number }>;
  ar: boolean;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <p className="text-xs text-[#FDF4E3]/50 py-8 text-center">
        {ar ? "لا توجد بيانات بعد." : "No data yet."}
      </p>
    );
  }

  const width = 760;
  const height = 200;
  const padL = 32;
  const padR = 12;
  const padT = 14;
  const padB = 26;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxY = Math.max(1, ...data.map((d) => Math.max(d.visits, d.uniques)));
  const xAt = (i: number) =>
    padL + (data.length === 1 ? plotW / 2 : (i / (data.length - 1)) * plotW);
  const yAt = (v: number) => padT + plotH - (v / maxY) * plotH;

  const visitsLine = data.map((d, i) => `${i === 0 ? "M" : "L"}${xAt(i)},${yAt(d.visits)}`).join(" ");
  const visitsArea = `${visitsLine} L${xAt(data.length - 1)},${padT + plotH} L${xAt(0)},${padT + plotH} Z`;
  const uniquesLine = data.map((d, i) => `${i === 0 ? "M" : "L"}${xAt(i)},${yAt(d.uniques)}`).join(" ");

  const yTicks = [0, Math.round(maxY / 2), maxY];
  const hovered = hoveredIdx !== null ? data[hoveredIdx] : null;

  return (
    <div className="relative w-full">
      {hovered && (
        <div className="absolute top-1 right-2 px-2.5 py-1 rounded-md bg-[#064E4B]/95 border border-[#40E0D0]/35 text-[11px] font-mono text-[#FDF4E3] flex items-center gap-3">
          <span className="text-[#FDF4E3]/70">{hovered.day}</span>
          <span className="text-[#FFB703]">
            {ar ? "زيارات" : "Visits"}: {hovered.visits}
          </span>
          <span className="text-[#40E0D0]">
            {ar ? "فريدون" : "Uniques"}: {hovered.uniques}
          </span>
        </div>
      )}
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-52 overflow-visible"
        onMouseLeave={() => setHoveredIdx(null)}
      >
        <defs>
          <linearGradient id="visitsFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFB703" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#FFB703" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {yTicks.map((val, i) => (
          <g key={i}>
            <line
              x1={padL}
              x2={width - padR}
              y1={yAt(val)}
              y2={yAt(val)}
              stroke="rgba(253,244,227,0.1)"
              strokeDasharray="3 3"
            />
            <text
              x={padL - 8}
              y={yAt(val) + 3}
              textAnchor="end"
              fill="rgba(253,244,227,0.5)"
              fontSize="10"
            >
              {val}
            </text>
          </g>
        ))}

        <path d={visitsArea} fill="url(#visitsFill)" />
        <path d={visitsLine} fill="none" stroke="#FFB703" strokeWidth="2.2" />
        <path d={uniquesLine} fill="none" stroke="#40E0D0" strokeWidth="1.8" />

        {data.map((d, i) => {
          const x = xAt(i);
          const showLabel =
            data.length <= 8 || i === 0 || i === data.length - 1 || i % Math.ceil(data.length / 6) === 0;
          return (
            <g key={d.day}>
              {showLabel && (
                <text
                  x={x}
                  y={height - 6}
                  textAnchor="middle"
                  fill="rgba(253,244,227,0.5)"
                  fontSize="10"
                >
                  {d.day}
                </text>
              )}
              <rect
                x={x - plotW / Math.max(data.length * 2, 2)}
                y={padT}
                width={plotW / Math.max(data.length, 1)}
                height={plotH}
                fill="transparent"
                onMouseEnter={() => setHoveredIdx(i)}
              />
              {hoveredIdx === i && (
                <>
                  <line
                    x1={x}
                    x2={x}
                    y1={padT}
                    y2={padT + plotH}
                    stroke="rgba(64,224,208,0.4)"
                    strokeDasharray="2 2"
                  />
                  <circle cx={x} cy={yAt(d.visits)} r="4" fill="#FFB703" />
                  <circle cx={x} cy={yAt(d.uniques)} r="3.5" fill="#40E0D0" />
                </>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default function AdminStatsPage() {
  const { isAuthenticated, isLoading, logout } = useAuth();
  const { locale } = useLocale();
  const ar = locale === "ar";
  const [showPin, setShowPin] = useState(false);
  const [rangeDays, setRangeDays] = useState<7 | 30 | 90>(30);
  const [eventFilter, setEventFilter] = useState<"all" | "click" | "outbound" | "pageview">("all");
  const [interestProductFilter, setInterestProductFilter] = useState<"all" | "wahb" | "silah" | "emad" | "dawha">("all");
  const [hideBots, setHideBots] = useState(true);
  const [stats, setStats] = useState<AdminStatsData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadStats = useCallback(
    async (days: number, isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      try {
        const r = await fetch(`/api/admin/stats?days=${days}`, { cache: "no-store" });
        if (!r.ok) {
          const b = await r.json().catch(() => ({}));
          throw new Error(b?.error ?? `HTTP ${r.status}`);
        }
        const data = (await r.json()) as AdminStatsData;
        setStats(data);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    loadStats(rangeDays, false);
  }, [isAuthenticated, rangeDays, loadStats]);

  const filteredRecent = useMemo(() => {
    return (stats?.recent ?? []).filter((row) => {
      if (hideBots && row.is_bot) return false;
      if (eventFilter !== "all" && row.kind !== eventFilter) return false;
      return true;
    });
  }, [stats, hideBots, eventFilter]);

  const maxPageCount = useMemo(
    () => Math.max(1, ...(stats?.topPages ?? []).map((p) => p.count)),
    [stats]
  );

  const maxGeoCount = useMemo(
    () => Math.max(1, ...(stats?.geoTop ?? []).map((g) => g.count)),
    [stats]
  );

  const maxClickCount = useMemo(
    () => Math.max(1, ...(stats?.topClicks ?? []).map((c) => c.count)),
    [stats]
  );

  const maxProductInterest = useMemo(
    () => Math.max(1, ...(stats?.productInterest?.byProduct ?? []).map((p) => p.total)),
    [stats]
  );

  const filteredInterestRecent = useMemo(() => {
    const list = stats?.productInterest?.recent ?? [];
    if (interestProductFilter === "all") return list;
    return list.filter((row) => row.productId === interestProductFilter);
  }, [stats, interestProductFilter]);

  const t = {
    title: ar ? "لوحة الإحصائيات" : "Stats Dashboard",
    subtitle: ar
      ? "من يزور موقعك، وماذا ينقر فعلياً"
      : "Who visits, what they actually click, and how they use SalehSpace",
    visits30: ar ? "زيارات آخر ٣٠ يوم" : "Visits (30d)",
    uniques30: ar ? "زوار فريدون (٣٠ يوم)" : "Uniques (30d)",
    today: ar ? "زوار اليوم" : "Today",
    returning: ar ? "عائدون" : "Returning",
    bots: ar ? "بوتات مستثناة" : "Bots filtered",
    avgTime: ar ? "متوسط وقت الصفحة" : "Avg. time on page",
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

  const AdminNav = (
    <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 px-6 py-3 border-b border-[#40E0D0]/20 bg-[#096B67]/92 backdrop-blur-md">
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href={`/${locale}`}
          className="inline-flex items-center gap-1.5 text-xs font-mono text-[#FDF4E3]/80 hover:text-[#40E0D0] transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{ar ? "العودة للموقع" : "Back to Site"}</span>
        </Link>
        <span className="opacity-30">|</span>
        <nav className="flex items-center gap-1 bg-[#075B57] p-0.5 rounded-xl border border-[#40E0D0]/25">
          <Link
            href="/admin/clippings"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono text-[#FDF4E3]/80 hover:text-[#40E0D0] transition"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#FFB703]" />
            <span>{ar ? "استوديو القصاصات" : "Clippings Studio"}</span>
          </Link>
          <Link
            href="/admin/clippings?tab=repos"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono text-[#FDF4E3]/80 hover:text-[#40E0D0] transition"
          >
            <FolderGit2 className="w-3.5 h-3.5 text-[#40E0D0]" />
            <span>{ar ? "المستودعات" : "Repo Sources"}</span>
          </Link>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono bg-[#40E0D0] text-[#054A47] font-semibold shadow-sm">
            <BarChart3 className="w-3.5 h-3.5" />
            <span>{ar ? "الإحصائيات" : "Stats"}</span>
          </span>
        </nav>
      </div>

      {isAuthenticated && (
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-[#075B57] p-0.5 rounded-lg border border-[#40E0D0]/25">
            {([7, 30, 90] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setRangeDays(d)}
                className={`px-2.5 py-1 rounded-md text-xs font-mono transition cursor-pointer ${
                  rangeDays === d
                    ? "bg-[#40E0D0] text-[#054A47] font-semibold"
                    : "text-[#FDF4E3]/75 hover:text-[#FDF4E3]"
                }`}
              >
                {d}d
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => loadStats(rangeDays, true)}
            disabled={refreshing}
            title={ar ? "تحديث" : "Refresh stats"}
            className="p-1.5 rounded-lg border border-[#40E0D0]/25 bg-[#075B57] hover:border-[#40E0D0] text-[#40E0D0] cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
          </button>
          <button
            type="button"
            onClick={() => logout()}
            title={ar ? "تسجيل الخروج" : "Sign out"}
            className="p-1.5 rounded-lg border border-[#40E0D0]/20 hover:border-rose-300 text-[#FDF4E3]/70 hover:text-rose-200 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </header>
  );

  if (isLoading || loading) {
    return (
      <main className="h-dvh overflow-y-auto bg-gradient-to-br from-[#0B7A75] via-[#0D837E] to-[#086561] text-[#FDF4E3]">
        {AdminNav}
        <p className="p-8 text-[#FDF4E3]/70 font-mono text-sm">
          {ar ? "جارٍ التحميل…" : "Loading…"}
        </p>
      </main>
    );
  }

  if (!isAuthenticated) {
    return (
      <main className="h-dvh overflow-y-auto bg-gradient-to-br from-[#0B7A75] via-[#0D837E] to-[#086561] text-[#FDF4E3] flex flex-col">
        {AdminNav}
        <div className="flex-1 flex flex-col items-center justify-center gap-4 p-8">
          <p className="text-[#FDF4E3]/80">{t.locked}</p>
          <button
            onClick={() => setShowPin(true)}
            className="rounded-lg bg-[#40E0D0] px-5 py-2.5 text-sm font-semibold text-[#054A47] hover:opacity-90 cursor-pointer"
          >
            {ar ? "تسجيل الدخول" : "Login"}
          </button>
          {showPin && <PinModal onClose={() => setShowPin(false)} />}
        </div>
      </main>
    );
  }

  if (error || !stats) {
    return (
      <main className="h-dvh overflow-y-auto bg-gradient-to-br from-[#0B7A75] via-[#0D837E] to-[#086561] text-[#FDF4E3]">
        {AdminNav}
        <div className="p-8">
          <h1 className="text-2xl font-bold">{t.title}</h1>
          <p className="mt-4 text-rose-200">{error ?? t.empty}</p>
        </div>
      </main>
    );
  }

  const { overview } = stats;
  const engagePct =
    overview.uniques30d > 0
      ? Math.round((overview.activeClickers30d / overview.uniques30d) * 100)
      : 0;

  const pi = stats.productInterest ?? {
    totalAllTime: 0,
    totalInRange: 0,
    withContactAllTime: 0,
    uniqueInterested: 0,
    byProduct: [],
    recent: [],
  };

  const productMeta: Record<
    "wahb" | "silah" | "emad" | "dawha",
    { nameAr: string; nameEn: string; color: string; bg: string }
  > = {
    wahb: { nameAr: "منصة وهب", nameEn: "Wahb", color: "#ff8c94", bg: "rgba(230,57,70,0.2)" },
    silah: { nameAr: "صلة القانونية", nameEn: "Silah Legal", color: "#fdba74", bg: "rgba(217,119,6,0.22)" },
    emad: { nameAr: "عِماد · C4I", nameEn: "EMAD C4I", color: "#B7D36B", bg: "rgba(183,211,107,0.18)" },
    dawha: { nameAr: "دَوْحة", nameEn: "Dawha", color: "#E6C796", bg: "rgba(199,157,98,0.22)" },
  };

  const intentMeta: Record<
    "try" | "demo" | "partner" | "follow",
    { labelAr: string; labelEn: string }
  > = {
    follow: { labelAr: "مهتمّ", labelEn: "Interested" },
    try: { labelAr: "أريد تجربته", labelEn: "Want to try" },
    demo: { labelAr: "أحتاجه", labelEn: "Need it" },
    partner: { labelAr: "تعاون", labelEn: "Partner" },
  };

  const cards: Array<{ label: string; value: string; sub?: string }> = [
    {
      label: ar ? "اهتمام بالمنتجات" : "Product Interest",
      value: String(pi.totalAllTime),
      sub: `${pi.withContactAllTime} ${ar ? "بتواصل مباشر" : "with contact"} · ${pi.totalInRange} (${rangeDays}d)`,
    },
    {
      label: ar ? "مستخدمون فعليون (نقروا)" : "Real Users (Clicked)",
      value: String(overview.activeClickers30d),
      sub: `${engagePct}% ${ar ? "من الزوار" : "of uniques"}`,
    },
    {
      label: ar ? "إجمالي النقرات (٣٠ يوم)" : "Total Clicks (30d)",
      value: String(overview.totalClicks30d),
    },
    {
      label: t.visits30,
      value: String(overview.visits30d),
      sub: `${delta(overview.visits30d, overview.visitsPrev30d)} ${t.vsPrev}`,
    },
    {
      label: t.uniques30,
      value: String(overview.uniques30d),
      sub: `${delta(overview.uniques30d, overview.uniquesPrev30d)} ${t.vsPrev}`,
    },
    { label: t.today, value: String(overview.visitorsToday) },
    { label: t.returning, value: String(overview.returningVisitors) },
    { label: t.avgTime, value: fmtDuration(overview.avgTimeOnPageMs) },
  ];

  const chartData = stats.series.map((d) => ({ ...d, day: d.day.slice(5) }));

  return (
    <main className="h-dvh overflow-y-auto bg-gradient-to-br from-[#0B7A75] via-[#0D837E] to-[#086561] text-[#FDF4E3]">
      {AdminNav}
      <div className="mx-auto max-w-6xl px-6 py-8 space-y-6">
        <div>
          <h1 className="text-3xl font-bold serif">{t.title}</h1>
          <p className="mt-1 text-[#FDF4E3]/70 text-sm">{t.subtitle}</p>
        </div>

        {/* Overview cards */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {cards.map((card) => (
            <div
              key={card.label}
              className="rounded-xl border border-[#40E0D0]/20 bg-[#075B57]/60 p-4"
            >
              <p className="text-[11px] uppercase tracking-wide text-[#FDF4E3]/60 font-mono">
                {card.label}
              </p>
              <p className="mt-1 text-2xl font-bold text-[#FFB703]">{card.value}</p>
              {card.sub && (
                <p className="mt-1 text-[11px] text-[#FDF4E3]/55 font-mono">{card.sub}</p>
              )}
            </div>
          ))}
        </section>

        {/* Product Interest & Demand Section */}
        <section className="rounded-xl border border-[#40E0D0]/30 bg-[#075B57]/75 p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <HeartHandshake className="w-4 h-4 text-[#FFB703]" />
              <h2 className="text-sm font-bold text-[#FDF4E3]">
                {ar ? "اهتمام الزوار بالمنتجات والطلبات" : "Product Interest & Demand"}
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
              <span className="rounded-full border border-[#40E0D0]/25 bg-[#064E4B] px-2.5 py-1 text-[#40E0D0]">
                {pi.uniqueInterested} {ar ? "زائر مهتم" : "unique interested"}
              </span>
              <span className="rounded-full border border-[#FFB703]/30 bg-[#064E4B] px-2.5 py-1 text-[#FFB703] inline-flex items-center gap-1">
                <Mail className="w-3 h-3" />
                {pi.withContactAllTime} {ar ? "تركوا تواصل" : "leads with contact"}
              </span>
            </div>
          </div>

          {/* 4 per-product demand cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {pi.byProduct.map((prod) => {
              const pm = productMeta[prod.productId];
              const sharePct = pi.totalAllTime > 0 ? Math.round((prod.total / pi.totalAllTime) * 100) : 0;
              return (
                <div
                  key={prod.productId}
                  className="rounded-xl border border-[#40E0D0]/15 bg-[#064E4B]/75 p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                      style={{ backgroundColor: pm.bg, color: pm.color }}
                    >
                      {ar ? pm.nameAr : pm.nameEn}
                    </span>
                    <span className="text-xl font-bold font-mono text-[#FFB703]">
                      {prod.total}
                    </span>
                  </div>

                  <div className="h-1.5 w-full rounded-full bg-[#FDF4E3]/10 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${(prod.total / maxProductInterest) * 100}%`,
                        backgroundColor: pm.color,
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[10px] font-mono text-[#FDF4E3]/60">
                    <span>{sharePct}% {ar ? "من الإجمالي" : "of total"}</span>
                    <span>{prod.withContact} {ar ? "تواصل" : "contacts"}</span>
                  </div>

                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {(["follow", "try", "demo"] as const).map((intentKey) => (
                      <span
                        key={intentKey}
                        className="rounded bg-[#075B57] px-1.5 py-0.5 text-[10px] font-mono text-[#FDF4E3]/80"
                      >
                        {ar ? intentMeta[intentKey].labelAr : intentMeta[intentKey].labelEn}:{" "}
                        <b className="text-[#40E0D0]">{prod.intents[intentKey]}</b>
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Filterable Recent Interest Signals & Leads table */}
          <div className="space-y-2.5 overflow-x-auto">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wide text-[#FDF4E3]/75 font-mono">
                {ar ? "أحدث إشارات الاهتمام والتواصل" : "Recent Interest Signals & Leads"} ({filteredInterestRecent.length})
              </h3>
              <div className="flex flex-wrap items-center gap-1">
                {(["all", "wahb", "silah", "emad", "dawha"] as const).map((pid) => (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => setInterestProductFilter(pid)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-mono transition cursor-pointer ${
                      interestProductFilter === pid
                        ? "bg-[#40E0D0] text-[#054A47] font-semibold"
                        : "bg-[#064E4B] text-[#FDF4E3]/70 hover:text-[#FDF4E3] border border-[#40E0D0]/15"
                    }`}
                  >
                    {pid === "all" ? (ar ? "الكل" : "All") : ar ? productMeta[pid].nameAr : productMeta[pid].nameEn}
                  </button>
                ))}
              </div>
            </div>

            <table className="w-full text-xs text-[#FDF4E3]/85">
              <thead>
                <tr className="text-[#FDF4E3]/50 text-left">
                  <th className="py-1.5 pr-4 font-medium">{ar ? "التوقيت" : "Time"}</th>
                  <th className="py-1.5 pr-4 font-medium">{ar ? "المنتج" : "Product"}</th>
                  <th className="py-1.5 pr-4 font-medium">{ar ? "نوع الاهتمام" : "Intent"}</th>
                  <th className="py-1.5 pr-4 font-medium">{ar ? "الزائر" : "Visitor"}</th>
                  <th className="py-1.5 pr-4 font-medium">{ar ? "وسيلة التواصل" : "Contact"}</th>
                  <th className="py-1.5 font-medium">{ar ? "الملاحظة" : "Note"}</th>
                </tr>
              </thead>
              <tbody>
                {filteredInterestRecent.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-4 text-center text-[#FDF4E3]/50">
                      {ar ? "لا توجد إشارات اهتمام بعد." : "No product interest signals yet."}
                    </td>
                  </tr>
                )}
                {filteredInterestRecent.map((row) => {
                  const pm = productMeta[row.productId];
                  return (
                    <tr key={row.id} className="border-t border-[#40E0D0]/10">
                      <td className="py-2 pr-4 whitespace-nowrap text-[#FDF4E3]/55 font-mono">
                        {new Date(row.updated_at).toLocaleString(ar ? "ar-SA" : "en-US", {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                      <td className="py-2 pr-4 whitespace-nowrap">
                        <span
                          className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                          style={{ backgroundColor: pm.bg, color: pm.color }}
                        >
                          {ar ? pm.nameAr : pm.nameEn}
                        </span>
                      </td>
                      <td className="py-2 pr-4 whitespace-nowrap">
                        <span className="rounded bg-[#0E8B85]/50 px-2 py-0.5 font-mono text-[10px] text-[#40E0D0]">
                          {ar ? intentMeta[row.intent].labelAr : intentMeta[row.intent].labelEn}
                        </span>
                      </td>
                      <td className="py-2 pr-4 whitespace-nowrap font-mono text-[#FDF4E3]/70">
                        #{row.visitor}
                        {row.country ? ` · ${row.country}` : ""}
                      </td>
                      <td className="py-2 pr-4 max-w-48 truncate font-mono text-[#FFB703]" title={row.contact ?? ""}>
                        {row.contact ?? "—"}
                      </td>
                      <td className="py-2 max-w-64 truncate text-[#FDF4E3]/80" title={row.note ?? ""}>
                        {row.note ?? "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Zero-dependency SVG Trend chart */}
        <section className="rounded-xl border border-[#40E0D0]/20 bg-[#075B57]/60 p-4">
          <h2 className="text-sm font-bold text-[#FDF4E3]/90 mb-3">{t.trend}</h2>
          <TrendAreaChart data={chartData} ar={ar} />
        </section>

        {/* Real Usage: Top Clicks + Active Visitors */}
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-xl border border-[#40E0D0]/25 bg-[#075B57]/70 p-4">
            <h2 className="text-sm font-bold text-[#40E0D0] mb-3">
              {ar ? "أكثر العناصر نقراً (٣٠ يوم)" : "Top Clicks & Interactions (30d)"}
            </h2>
            <div className="space-y-2">
              {(stats.topClicks ?? []).length === 0 && (
                <p className="text-xs text-[#FDF4E3]/50">{t.empty}</p>
              )}
              {(stats.topClicks ?? []).map((item) => (
                <div key={item.label} className="flex items-center gap-2 text-xs">
                  <span
                    className="w-48 truncate text-[#FDF4E3]/85 font-mono"
                    title={item.label}
                  >
                    {item.label}
                  </span>
                  <div className="flex-1 h-2 rounded bg-[#FDF4E3]/10 overflow-hidden">
                    <div
                      className="h-full bg-[#40E0D0]"
                      style={{ width: `${(item.count / maxClickCount) * 100}%` }}
                    />
                  </div>
                  <span className="w-8 text-right text-[#FFB703] font-mono font-semibold">
                    {item.count}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-[#40E0D0]/25 bg-[#075B57]/70 p-4">
            <h2 className="text-sm font-bold text-[#FFB703] mb-3">
              {ar ? "الزوار الأكثر تفاعلاً" : "Most Active Visitors (Real Usage)"}
            </h2>
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {(stats.activeVisitors ?? []).length === 0 && (
                <p className="text-xs text-[#FDF4E3]/50">{t.empty}</p>
              )}
              {(stats.activeVisitors ?? []).map((v) => (
                <div
                  key={v.visitor}
                  className="rounded-lg border border-[#40E0D0]/15 bg-[#064E4B]/70 px-3 py-2 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[#FDF4E3] font-semibold">
                      #{v.visitor}
                      <span className="ml-2 font-normal text-[#FDF4E3]/55">
                        {[v.country, v.device].filter(Boolean).join(" · ") || "Unknown"}
                      </span>
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#40E0D0]/20 text-[#40E0D0] font-mono text-[10px] font-semibold">
                      {v.clicks} {ar ? "نقرة" : "clicks"}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {v.actions.map((act) => (
                      <span
                        key={act}
                        className="px-1.5 py-0.5 rounded bg-[#0E8B85]/50 text-[#FDF4E3]/80 font-mono text-[10px] truncate max-w-[180px]"
                        title={act}
                      >
                        {act}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Top pages */}
          <section className="rounded-xl border border-[#40E0D0]/20 bg-[#075B57]/60 p-4">
            <h2 className="text-sm font-bold text-[#FDF4E3]/90 mb-3">{t.pages}</h2>
            <div className="space-y-2">
              {stats.topPages.length === 0 && (
                <p className="text-xs text-[#FDF4E3]/50">{t.empty}</p>
              )}
              {stats.topPages.map((page) => (
                <div key={page.label} className="flex items-center gap-2 text-xs">
                  <span
                    className="w-40 truncate text-[#FDF4E3]/80 font-mono"
                    title={page.label}
                  >
                    {page.label}
                  </span>
                  <div className="flex-1 h-2 rounded bg-[#FDF4E3]/10 overflow-hidden">
                    <div
                      className="h-full bg-[#FFB703]"
                      style={{ width: `${(page.count / maxPageCount) * 100}%` }}
                    />
                  </div>
                  <span className="w-8 text-right text-[#FDF4E3]/70 font-mono">
                    {page.count}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Referrers + UTM */}
          <section className="rounded-xl border border-[#40E0D0]/20 bg-[#075B57]/60 p-4 space-y-4">
            <div>
              <h2 className="text-sm font-bold text-[#FDF4E3]/90 mb-2">{t.referrers}</h2>
              <div className="flex flex-wrap gap-1.5">
                {stats.topReferrers.length === 0 && (
                  <p className="text-xs text-[#FDF4E3]/50">{t.empty}</p>
                )}
                {stats.topReferrers.map((r) => (
                  <span
                    key={r.label}
                    className="rounded-full border border-[#40E0D0]/25 bg-[#0E8B85]/40 px-2.5 py-1 text-[11px] text-[#FDF4E3]/85"
                  >
                    {r.label} · <b className="text-[#FFB703]">{r.count}</b>
                  </span>
                ))}
              </div>
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#FDF4E3]/90 mb-2">{t.utm}</h2>
              <div className="flex flex-wrap gap-1.5">
                {stats.topUtm.length === 0 && (
                  <p className="text-xs text-[#FDF4E3]/50">{t.empty}</p>
                )}
                {stats.topUtm.map((r) => (
                  <span
                    key={r.label}
                    className="rounded-full border border-[#FFB703]/30 bg-[#0E8B85]/40 px-2.5 py-1 text-[11px] text-[#FDF4E3]/85"
                  >
                    {r.label} · <b className="text-[#FFB703]">{r.count}</b>
                  </span>
                ))}
              </div>
            </div>
          </section>

          {/* Countries horizontal bars */}
          <section className="rounded-xl border border-[#40E0D0]/20 bg-[#075B57]/60 p-4">
            <h2 className="text-sm font-bold text-[#FDF4E3]/90 mb-3">{t.countries}</h2>
            <div className="space-y-2">
              {stats.geoTop.length === 0 && (
                <p className="text-xs text-[#FDF4E3]/50">{t.empty}</p>
              )}
              {stats.geoTop.map((geo) => (
                <div key={geo.label} className="flex items-center gap-2 text-xs">
                  <span className="w-24 truncate text-[#FDF4E3]/80 font-mono">
                    {geo.label}
                  </span>
                  <div className="flex-1 h-2.5 rounded bg-[#FDF4E3]/10 overflow-hidden">
                    <div
                      className="h-full bg-[#40E0D0]"
                      style={{ width: `${(geo.count / maxGeoCount) * 100}%` }}
                    />
                  </div>
                  <span className="w-8 text-right text-[#FDF4E3]/70 font-mono">
                    {geo.count}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Devices + OS */}
          <section className="rounded-xl border border-[#40E0D0]/20 bg-[#075B57]/60 p-4 grid grid-cols-2 gap-4">
            <div>
              <h2 className="text-sm font-bold text-[#FDF4E3]/90 mb-2">{t.devices}</h2>
              <ul className="space-y-1 text-xs text-[#FDF4E3]/80">
                {stats.deviceTop.length === 0 && (
                  <li className="text-[#FDF4E3]/50">{t.empty}</li>
                )}
                {stats.deviceTop.map((d) => (
                  <li key={d.label} className="flex justify-between gap-2">
                    <span>{d.label}</span>
                    <span className="text-[#FFB703] font-mono">{d.count}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#FDF4E3]/90 mb-2">{t.os}</h2>
              <ul className="space-y-1 text-xs text-[#FDF4E3]/80">
                {stats.osTop.length === 0 && (
                  <li className="text-[#FDF4E3]/50">{t.empty}</li>
                )}
                {stats.osTop.map((d) => (
                  <li key={d.label} className="flex justify-between gap-2">
                    <span>{d.label}</span>
                    <span className="text-[#FFB703] font-mono">{d.count}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </div>

        {/* Recent events */}
        <section className="rounded-xl border border-[#40E0D0]/20 bg-[#075B57]/60 p-4 overflow-x-auto">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="text-sm font-bold text-[#FDF4E3]/90">
              {t.recent} ({filteredRecent.length})
            </h2>
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "all" as const, label: ar ? "الكل" : "All" },
                  { id: "click" as const, label: ar ? "نقرات" : "Clicks" },
                  { id: "outbound" as const, label: ar ? "روابط خارجية" : "Outbound" },
                  { id: "pageview" as const, label: ar ? "زيارات" : "Pageviews" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setEventFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-mono transition cursor-pointer ${
                    eventFilter === tab.id
                      ? "bg-[#40E0D0] text-[#054A47] font-semibold"
                      : "bg-[#064E4B] text-[#FDF4E3]/70 hover:text-[#FDF4E3] border border-[#40E0D0]/15"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setHideBots((v) => !v)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-mono border transition cursor-pointer ${
                  hideBots
                    ? "bg-[#FFB703]/15 border-[#FFB703]/45 text-[#FFB703]"
                    : "bg-[#064E4B] border-[#40E0D0]/15 text-[#FDF4E3]/65"
                }`}
              >
                <Bot className="w-3 h-3" />
                <span>{hideBots ? (ar ? "البوتات مخفية" : "Bots Hidden") : (ar ? "إظهار البوتات" : "Showing Bots")}</span>
              </button>
            </div>
          </div>
          <table className="w-full text-xs text-[#FDF4E3]/80">
            <thead>
              <tr className="text-[#FDF4E3]/50 text-left">
                <th className="py-1.5 pr-4 font-medium">{ar ? "التوقيت" : "Time"}</th>
                <th className="py-1.5 pr-4 font-medium">{ar ? "الزائر" : "Visitor"}</th>
                <th className="py-1.5 pr-4 font-medium">{ar ? "المسار" : "Path"}</th>
                <th className="py-1.5 pr-4 font-medium">{ar ? "الدولة" : "Country"}</th>
                <th className="py-1.5 pr-4 font-medium">{ar ? "الجهاز" : "Device"}</th>
                <th className="py-1.5 pr-4 font-medium">{ar ? "النوع" : "Kind"}</th>
                <th className="py-1.5 font-medium">{ar ? "النقرة / الهدف" : "Action / Target"}</th>
              </tr>
            </thead>
            <tbody>
              {filteredRecent.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-4 text-center text-[#FDF4E3]/50">
                    {t.empty}
                  </td>
                </tr>
              )}
              {filteredRecent.map((row) => (
                <tr key={row.id} className="border-t border-[#40E0D0]/10">
                  <td className="py-1.5 pr-4 whitespace-nowrap text-[#FDF4E3]/55 font-mono">
                    {new Date(row.created_at).toLocaleString(ar ? "ar-SA" : "en-US", {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </td>
                  <td className="py-1.5 pr-4 font-mono">
                    {row.visitor}
                    {row.is_bot ? " 🤖" : ""}
                  </td>
                  <td className="py-1.5 pr-4 max-w-40 truncate" title={row.path ?? ""}>
                    {row.path ?? "—"}
                  </td>
                  <td className="py-1.5 pr-4">{row.country ?? "—"}</td>
                  <td className="py-1.5 pr-4">{row.device ?? "—"}</td>
                  <td className="py-1.5 pr-4">
                    <span
                      className={`px-1.5 py-0.5 rounded font-mono text-[10px] ${
                        row.kind === "click"
                          ? "bg-[#40E0D0]/20 text-[#40E0D0]"
                          : row.kind === "outbound"
                            ? "bg-[#FFB703]/20 text-[#FFB703]"
                            : "bg-[#FDF4E3]/10 text-[#FDF4E3]/70"
                      }`}
                    >
                      {row.kind}
                    </span>
                  </td>
                  <td
                    className="py-1.5 max-w-56 truncate font-mono text-[#FDF4E3]/85"
                    title={row.target ?? ""}
                  >
                    {row.target ?? "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </main>
  );
}
