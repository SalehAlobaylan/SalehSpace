"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  FileScan,
  FileText,
  Gavel,
  History,
  Maximize2,
  Monitor,
  Scale,
  Sparkles,
  X,
} from "lucide-react";


interface SilahShowcaseProps {
  isRTL: boolean;
  onSwitchToNext: () => void;
  interestBar?: React.ReactNode;
}

export default function SilahShowcase({ isRTL, onSwitchToNext, interestBar }: SilahShowcaseProps) {
  const [activeCapture, setActiveCapture] = useState<"case" | "regulations">("case");
  const [lightboxSrc, setLightboxSrc] = useState<{
    src: string;
    alt: string;
    title: string;
  } | null>(null);
  const [diffOpen, setDiffOpen] = useState<boolean>(true);
  const [docMode, setDocMode] = useState<"digital" | "ocr">("digital");
  const [isScanning, setIsScanning] = useState<boolean>(false);

  useEffect(() => {
    if (!lightboxSrc) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxSrc(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxSrc]);

  useEffect(() => {
    if (!isScanning) return;
    const id = window.setTimeout(() => setIsScanning(false), 520);
    return () => window.clearTimeout(id);
  }, [isScanning]);

  const handleDocModeSwitch = (next: "digital" | "ocr") => {
    if (next === docMode) return;
    setDocMode(next);
    setIsScanning(true);
  };

  const copy = isRTL
    ? {
        eyebrow: "مدعومة بالذكاء الاصطناعي · السعودية",
        titleLine1: "منظومة قانونية سعودية",
        titleAccent: "لإدارة القضايا وربطها بالأنظمة.",
        sub: "صلة تربط قضاياك بالأنظمة السعودية والسوابق القضائية التي تحكمها عبر المطابقة الدلالية، وتنبهك في اللحظة التي يتغير فيها النص النظامي.",
        ctaPrimary: "زيارة صلة القانونية",
        ctaSecondary: "استكشف المنصة",
        trust: "مطابقة دلالية BGE-M3 · مزامنة أنظمة وزارة العدل · تحليل ذكي للمستندات العربية",
        heroBadge: "ثقة ٩٤٪ · نظام العمل — المادة ٧٧",
        heroWindowTitle: "صلة القانونية · ملف القضية والتحليل الذكي",
        liveTour: {
          eyebrow: "٠١ — جولة داخل المنصة · LIVE PLATFORM",
          title: "بيئة عمل قانونية متكاملة، مصممة للعربية من الأساس.",
          body: "لقطات فعلية عالية الدقة من تطبيق صلة القانونية — تنقل بين ملف القضية والمطابقة الدلالية وبين مكتبة الأنظمة السعودية المحدثة لحظياً.",
          expand: "تكبير الواجهة",
          close: "إغلاق",
          tabs: [
            {
              id: "case" as const,
              label: "مساحة القضية والتحليل الذكي",
              windowTitle: "صلة القانونية · ملف القضية ومطابقة الأنظمة",
              src: "/brands/silah-case-ai-workspace.png",
              alt: "لقطة فعلية لملف القضية والتحليل الذكي ومطابقة الأنظمة في صلة القانونية",
              highlights: [
                {
                  title: "مطابقة دلالية (BGE-M3)",
                  desc: "ربط تلقائي لوقائع القضية ومستنداتها بالمواد النظامية السعودية مع إبراز المقتطف الدقيق ونسبة الثقة (٩٤٪).",
                },
                {
                  title: "تحليل استراتيجي فوري",
                  desc: "إعداد منظم لملخص القضية، ونقاط القوة والضعف، والمخاطر، والتوصيات العملية قبل موعد الجلسة.",
                },
                {
                  title: "تعدد المصادر في شاشة واحدة",
                  desc: "جمع الأنظمة السعودية والسوابق القضائية والمستندات المرفقة في عرض متجاور يسهل المراجعة.",
                },
              ],
            },
            {
              id: "regulations" as const,
              label: "مكتبة الأنظمة السعودية",
              windowTitle: "صلة القانونية · مكتبة الأنظمة وتتبع الإصدارات",
              src: "/brands/silah-regulations-library.png",
              alt: "لقطة فعلية لمكتبة الأنظمة السعودية وتتبع الإصدارات في صلة القانونية",
              highlights: [
                {
                  title: "رصد مستمر للتعديلات",
                  desc: "مزامنة مباشرة مع بوابة وزارة العدل وهيئة الخبراء لتمييز الأنظمة السارية والمعدلة فور صدورها.",
                },
                {
                  title: "تتبع الإصدارات والأثر",
                  desc: "أرشفة تاريخ النسخ النظامية ومقارنة التعديلات مع تنبيه تلقائي للقضايا النشطة المتأثرة.",
                },
                {
                  title: "بحث وتصفية فورية",
                  desc: "تصفية لحظية حسب التصنيف (عمالية، تجارية، مدنية، جزائية، إدارية) وحالة السريان.",
                },
              ],
            },
          ],
        },
        bento: {
          eyebrow: "٠٢ — قدرات المنصة في العمق · UNDER THE HOOD",
          title: "رصد التعديل التشريعي، واستخراج ذكي للمستندات العربية.",
          regs: {
            eyebrow: "تتبع التعديلات والمقارنة",
            title: "حين يتغير النظام، تعرف أثره فوراً.",
            panelTitle: "تنبيهات نظامية",
            panelTime: "اليوم ٩:٤١",
            diffToggle: "مقارنة النص قبل وبعد التعديل",
            diffOld: "«أجر ١٥ يوماً عن كل سنة من سنوات الخدمة…»",
            diffNew: "«تعويض لا يقل عن أجر شهرين مع مراعاة مدة العقد المتبقية…»",
            items: [
              {
                name: "نظام العمل — المادة ٧٧",
                meta: "الآن",
                desc: "تعديل على صياغة التعويض",
                tag: "٣ قضايا متأثرة",
                hot: true,
                tone: "accent" as const,
              },
              {
                name: "لائحة المنافسات والمشتريات",
                meta: "منذ ساعتين",
                desc: "إصدار نسخة جديدة",
                tag: "نسخة جديدة",
                hot: false,
                tone: "warning" as const,
              },
              {
                name: "نظام المعاملات المدنية",
                meta: "أمس",
                desc: "مقارنة جاهزة للمراجعة",
                tag: "المقارنة جاهزة",
                hot: false,
                tone: "info" as const,
              },
            ],
          },
          docIntel: {
            eyebrow: "تحليل المستندات العربية",
            title: "من ملف ممسوح إلى ملخص قانوني جاهز.",
            scanningLabel: "جارٍ الاستخراج بالعربية…",
            modes: [
              { id: "digital" as const, label: "ملف رقمي · PDF / DOCX" },
              { id: "ocr" as const, label: "مستند ممسوح · Arabic OCR" },
            ],
            digital: {
              fileName: "عقد_توريد_الأفق_٢٠٢٦.docx",
              badge: "استخراج مباشر · ٠٫٤ ثانية",
              fields: [
                { label: "الأطراف", value: "شركة الأفق ↔ مؤسسة البيان" },
                { label: "قيمة العقد", value: "١٬٨٥٠٬٠٠٠ ر.س" },
                { label: "النظام الحاكم", value: "نظام المعاملات المدنية" },
                { label: "شرط الإنهاء", value: "إشعار ٣٠ يوماً" },
              ],
              calloutLabel: "بند يحتاج مراجعة",
              calloutText: "البند ١٤ يفرض غرامة تأخير ١٥٪ دون سقف زمني — راجعه قبل التوقيع.",
            },
            ocr: {
              fileName: "صك_حكم_ابتدائي_ممسوح.pdf",
              badge: "Arabic OCR · دقة ٩٨٫٤٪",
              fields: [
                { label: "المحكمة", value: "المحكمة العمالية بالرياض" },
                { label: "رقم الصك", value: "٤٦٣٠٩١٨٢٤" },
                { label: "النتيجة", value: "إلزام بتعويض المادة ٧٧" },
                { label: "مهلة الاعتراض", value: "متبقٍ ١٨ يوماً" },
              ],
              calloutLabel: "موعد نظامي مضاف تلقائياً",
              calloutText: "تمت إضافة آخر موعد لتقديم لائحة الاعتراض إلى تقويم القضية وتنبيهات الفريق.",
            },
          },
        },
        stackLabel: "البنية التقنية",
        stack: ["Next.js", "Fastify", "FastAPI", "BGE-M3 Arabic AI", "Arabic OCR", "Socket.IO"],
        switchPrompt: "العودة للبداية",
        switchCta: "استكشف منصة وهب",
      }
    : {
        eyebrow: "POWERED BY AI · SAUDI ARABIA",
        titleLine1: "Saudi legal workspace,",
        titleAccent: "linking cases to live regulations.",
        sub: "Silah connects your cases to the Saudi regulations and judicial precedents that govern them via semantic matching—and alerts you the moment statutory text changes.",
        ctaPrimary: "Visit Silah Legal",
        ctaSecondary: "Explore Live Interface",
        trust: "BGE-M3 Semantic Matching · MOJ Regulation Sync · Arabic Document Intelligence",
        heroBadge: "94% Match · Labor Law Art. 77",
        heroWindowTitle: "Silah Legal · Case AI Workspace",
        liveTour: {
          eyebrow: "01 — LIVE PLATFORM TOUR",
          title: "A complete legal workspace, built Arabic-first.",
          body: "High-DPI captures from the live Silah Legal web application—switch between the split-screen Case AI Workspace and the version-tracked Saudi Regulations Library.",
          expand: "Expand View",
          close: "Close",
          tabs: [
            {
              id: "case" as const,
              label: "Case AI Workspace",
              windowTitle: "Silah Legal · Case Workspace & Legal Source Matcher",
              src: "/brands/silah-case-ai-workspace.png",
              alt: "Live capture of Silah Legal Case AI Workspace and Saudi regulation matching",
              highlights: [
                {
                  title: "BGE-M3 Semantic Matching",
                  desc: "Automatically links case facts and uploaded filings to governing Saudi articles with line-level evidence and 94% confidence.",
                },
                {
                  title: "Instant Case Strategy",
                  desc: "Structured AI synthesis covering summary, strengths, weaknesses, risks, and actionable recommendations before hearings.",
                },
                {
                  title: "Multi-Source Split View",
                  desc: "Unifies Saudi regulations, Supreme Court precedents, and case documents inside one focused Arabic-first workspace.",
                },
              ],
            },
            {
              id: "regulations" as const,
              label: "Saudi Regulations Library",
              windowTitle: "Silah Legal · Regulations Library & Version Tracking",
              src: "/brands/silah-regulations-library.png",
              alt: "Live capture of Silah Legal Saudi Regulations Library with status and category filters",
              highlights: [
                {
                  title: "Continuous Amendment Watch",
                  desc: "Syncs with Ministry of Justice and Bureau of Experts feeds to surface active and amended statutes the moment they land.",
                },
                {
                  title: "Version History & Impact",
                  desc: "Tracks every statutory revision, generates side-by-side diffs, and flags active office cases impacted by amendments.",
                },
                {
                  title: "Instant Filtering & Search",
                  desc: "Filter immediately by domain (Labor, Commercial, Civil, Criminal, Administrative) and active status.",
                },
              ],
            },
          ],
        },
        bento: {
          eyebrow: "02 — UNDER THE HOOD",
          title: "Statutory change tracking & Arabic document intelligence.",
          regs: {
            eyebrow: "STATUTORY DIFF & IMPACT",
            title: "When a law changes, know its impact at once.",
            panelTitle: "Regulation Alerts",
            panelTime: "Today 9:41",
            diffToggle: "Before / After Statutory Diff",
            diffOld: "“15 days' wage for each year of service…”",
            diffNew: "“Minimum 2 months' compensation accounting for remaining term…”",
            items: [
              {
                name: "Labor Law — Article 77",
                meta: "now",
                desc: "Compensation wording amended",
                tag: "3 cases affected",
                hot: true,
                tone: "accent" as const,
              },
              {
                name: "Procurement Bylaw",
                meta: "2h",
                desc: "New version issued",
                tag: "New version",
                hot: false,
                tone: "warning" as const,
              },
              {
                name: "Civil Transactions Law",
                meta: "yesterday",
                desc: "Comparison ready to review",
                tag: "Comparison ready",
                hot: false,
                tone: "info" as const,
              },
            ],
          },
          docIntel: {
            eyebrow: "ARABIC DOCUMENT INTELLIGENCE",
            title: "From scanned filing to structured brief.",
            scanningLabel: "Parsing Arabic document…",
            modes: [
              { id: "digital" as const, label: "Digital File · PDF / DOCX" },
              { id: "ocr" as const, label: "Scanned Filing · Arabic OCR" },
            ],
            digital: {
              fileName: "Ufuq_Supply_Contract_2026.docx",
              badge: "Native Parse · 0.4s",
              fields: [
                { label: "Parties", value: "Ufuq Co. ↔ Bayan Est." },
                { label: "Contract Value", value: "SAR 1,850,000" },
                { label: "Governing Law", value: "Civil Transactions Law" },
                { label: "Termination", value: "30-day written notice" },
              ],
              calloutLabel: "Flagged Clause",
              calloutText: "Clause 14 imposes a 15% delay penalty with no cap—review before signing.",
            },
            ocr: {
              fileName: "Labor_Court_Judgment_Scan.pdf",
              badge: "Arabic OCR · 98.4% accuracy",
              fields: [
                { label: "Court", value: "Riyadh Labor Court" },
                { label: "Deed No.", value: "463091824" },
                { label: "Ruling", value: "Article 77 award granted" },
                { label: "Appeal Window", value: "18 days remaining" },
              ],
              calloutLabel: "Statutory Deadline Synced",
              calloutText:
                "Appeal filing cutoff was automatically added to the case calendar and team alerts.",
            },
          },
        },
        stackLabel: "CORE STACK",
        stack: ["Next.js", "Fastify", "FastAPI", "BGE-M3 Arabic AI", "Arabic OCR", "Socket.IO"],
        switchPrompt: "BACK TO START",
        switchCta: "Explore Wahb",
      };

  const badgeColors = {
    accent: "bg-[#D97706]/15 text-[#B45309]",
    warning: "bg-[#fef3c7] text-[#B45309]",
    info: "bg-[#dbeafe] text-[#1d4ed8]",
  };

  const currentCapture =
    copy.liveTour.tabs.find((t) => t.id === activeCapture) ?? copy.liveTour.tabs[0];
  const activeDoc = docMode === "digital" ? copy.bento.docIntel.digital : copy.bento.docIntel.ocr;

  return (
    <div
      className="mx-auto max-w-[1200px] px-5 pt-20 pb-14 text-[#FDF4E3] md:px-10 md:pt-24 md:pb-20"
      style={{
        fontFamily: isRTL
          ? 'var(--font-somar), "Geeza Pro", "SF Arabic", sans-serif'
          : "var(--font-inter), system-ui, sans-serif",
      }}
    >
      {/* ── HERO SPREAD (ANCHORED BY REAL SILAH LIVE UI PREVIEW) ── */}
      <section className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-8">
        {/* Copy Column */}
        <div className="lg:col-span-5">
          <div className="mb-5 flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white p-1.5 shadow-md">
              <img
                src="/silah-logo.svg"
                alt="Silah Legal"
                className="h-full w-full object-contain"
              />
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-[#fb923c]/40 bg-[#0F2942]/80 px-3 py-1 text-[11px] font-semibold tracking-wider text-[#fb923c]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#D97706]" />
              {copy.eyebrow}
            </span>
          </div>

          <h1
            className="mb-5 text-4xl font-bold leading-[1.1] tracking-tight text-[#FDF4E3] sm:text-5xl lg:text-[54px]"
            style={{
              fontFamily: isRTL
                ? 'var(--font-somar), "Geeza Pro", sans-serif'
                : "var(--font-playfair), Georgia, serif",
            }}
          >
            <span className="block">{copy.titleLine1}</span>
            <span className="block text-[#fb923c]">{copy.titleAccent}</span>
          </h1>

          <p className="mb-7 max-w-[46ch] text-base leading-relaxed text-[#FDF4E3]/82 md:text-[17px]">
            {copy.sub}
          </p>

          <div className="mb-6 flex flex-wrap items-center gap-3">
            <a
              href="https://silah.salehspace.dev"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-[#D97706] px-6 py-3 text-sm font-bold text-white shadow-[0_12px_28px_rgba(146,64,14,0.42)] transition-all hover:-translate-y-0.5 hover:bg-[#B45309]"
            >
              <span>{copy.ctaPrimary}</span>
              <ArrowUpRight className="h-4 w-4" />
            </a>
            <a
              href="#silah-live-tour"
              className="inline-flex items-center gap-2 rounded-xl border border-[#FDF4E3]/25 bg-[#0F2942]/60 px-5 py-3 text-sm font-semibold text-[#FDF4E3] transition-all hover:border-[#fb923c]/60 hover:bg-[#0F2942]/90"
            >
              <span>{copy.ctaSecondary}</span>
              <ArrowDown className="h-4 w-4 text-[#fb923c]" />
            </a>
          </div>

          <div className="flex items-center gap-2 text-xs font-medium text-[#FDF4E3]/75">
            <Check className="h-4 w-4 shrink-0 text-[#40E0D0]" />
            <span>{copy.trust}</span>
          </div>

          {interestBar}
        </div>

        {/* Hero Visual: Real Live Silah Case AI Workspace Frame (Zero Clipping) */}
        <div className="lg:col-span-7">
          <div className="relative">
            {/* Subtle Connected Geometry Accent */}
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute -top-7 -end-4 h-20 w-40 opacity-55"
              viewBox="0 0 180 96"
              fill="none"
            >
              <line
                x1="16"
                y1="68"
                x2="88"
                y2="24"
                stroke="#fb923c"
                strokeWidth="1.2"
                strokeDasharray="4 4"
              />
              <line
                x1="88"
                y1="24"
                x2="158"
                y2="54"
                stroke="#FDF4E3"
                strokeWidth="1.2"
                strokeDasharray="4 4"
              />
              <circle cx="16" cy="68" r="4" fill="#D97706" />
              <circle cx="88" cy="24" r="3.5" fill="#FDF4E3" />
              <circle cx="158" cy="54" r="5" fill="#fb923c" />
            </svg>

            <div
              role="button"
              tabIndex={0}
              onClick={() =>
                setLightboxSrc({
                  src: "/brands/silah-case-ai-workspace.png",
                  alt: copy.liveTour.tabs[0].alt,
                  title: copy.heroWindowTitle,
                })
              }
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setLightboxSrc({
                    src: "/brands/silah-case-ai-workspace.png",
                    alt: copy.liveTour.tabs[0].alt,
                    title: copy.heroWindowTitle,
                  });
                }
              }}
              className="group relative z-10 cursor-zoom-in overflow-hidden rounded-[22px] border border-white/18 bg-[#0b2035] shadow-[0_32px_70px_rgba(0,0,0,0.4)] transition-transform duration-300 hover:-translate-y-0.5"
            >
              {/* Navy Window Chrome */}
              <div className="flex h-10 items-center justify-between border-b border-white/10 bg-[#0F2942] px-4">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#ef4444]/85" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#f59e0b]/85" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#22c55e]/85" />
                </div>
                <span className="truncate text-[11px] font-bold tracking-wide text-white/85">
                  {copy.heroWindowTitle}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#fb923c]/35 bg-[#D97706]/15 px-2 py-0.5 font-mono text-[10px] font-bold text-[#fb923c]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#22c55e]" />
                  LIVE
                </span>
              </div>

              {/* Natural Aspect-Ratio Full Capture (No Cropping!) */}
              <div className="bg-[#f9fafb]">
                <img
                  src="/brands/silah-case-ai-workspace.png"
                  alt={copy.liveTour.tabs[0].alt}
                  className="block h-auto w-full"
                />
              </div>
            </div>

            {/* Floating Live Semantic Match Pill */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#fb923c]/35 bg-[#0F2942]/90 px-3.5 py-1.5 text-xs font-bold text-[#FDF4E3] shadow-md">
                <Sparkles className="h-3.5 w-3.5 text-[#fb923c]" />
                <span>{copy.heroBadge}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#FDF4E3]/70">
                <Scale className="h-3.5 w-3.5 text-[#40E0D0]" />
                <span>{isRTL ? "اضغط على الواجهة للتكبير" : "Click capture to expand"}</span>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ── 01 LIVE PLATFORM TOUR (FULL-WIDTH UNCROPPED CAPTURES + SYNCHRONIZED CALLOUTS) ── */}
      <section
        id="silah-live-tour"
        className="mt-16 scroll-mt-24 rounded-3xl border border-white/12 bg-[#0F2942]/94 p-6 text-white shadow-[0_24px_60px_rgba(0,0,0,0.32)] md:p-8"
      >
        <div className="mb-6 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <div className="mb-2 inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.14em] uppercase text-[#fb923c]">
              <Monitor className="h-3.5 w-3.5" />
              <span>{copy.liveTour.eyebrow}</span>
            </div>
            <h2
              className="mb-2.5 text-2xl font-bold text-white md:text-3xl"
              style={{
                fontFamily: isRTL
                  ? 'var(--font-somar), "Geeza Pro", sans-serif'
                  : "var(--font-playfair), Georgia, serif",
              }}
            >
              {copy.liveTour.title}
            </h2>
            <p className="text-sm leading-relaxed text-white/75">{copy.liveTour.body}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {copy.liveTour.tabs.map((tab) => {
              const selected = tab.id === activeCapture;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveCapture(tab.id)}
                  className={`cursor-pointer rounded-xl px-4 py-2.5 text-xs font-bold transition-all ${
                    selected
                      ? "bg-[#D97706] text-white shadow-[0_6px_18px_rgba(217,119,6,0.38)]"
                      : "border border-white/15 bg-white/5 text-white/75 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() =>
                setLightboxSrc({
                  src: currentCapture.src,
                  alt: currentCapture.alt,
                  title: currentCapture.windowTitle,
                })
              }
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/20 bg-white/5 px-3.5 py-2.5 text-xs font-semibold text-white/90 transition-colors hover:border-[#fb923c]/60 hover:bg-white/10"
            >
              <Maximize2 className="h-3.5 w-3.5 text-[#fb923c]" />
              <span>{copy.liveTour.expand}</span>
            </button>
          </div>
        </div>

        {/* Full-Width Uncropped Window Frame */}
        <div
          role="button"
          tabIndex={0}
          onClick={() =>
            setLightboxSrc({
              src: currentCapture.src,
              alt: currentCapture.alt,
              title: currentCapture.windowTitle,
            })
          }
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setLightboxSrc({
                src: currentCapture.src,
                alt: currentCapture.alt,
                title: currentCapture.windowTitle,
              });
            }
          }}
          className="group cursor-zoom-in overflow-hidden rounded-2xl border border-white/15 bg-[#091b2c] shadow-[0_24px_60px_rgba(0,0,0,0.42)] transition-transform duration-300 hover:-translate-y-0.5"
        >
          <div className="flex h-10 items-center justify-between border-b border-white/10 bg-[#0b2035] px-4">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#ef4444]/85" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#f59e0b]/85" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#22c55e]/85" />
            </div>
            <span className="truncate text-[11px] font-semibold tracking-wide text-white/85">
              {currentCapture.windowTitle}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#fb923c]/35 bg-[#D97706]/15 px-2 py-0.5 font-mono text-[10px] font-bold text-[#fb923c]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#22c55e]" />
              LIVE UI
            </span>
          </div>

          {/* Natural full-width rendering: zero left/right clipping */}
          <div className="w-full overflow-hidden bg-[#f9fafb]">
            <img
              src={currentCapture.src}
              alt={currentCapture.alt}
              className="block h-auto w-full"
            />
          </div>
        </div>

        {/* Synchronized 3-Column Feature Breakdown */}
        <div className="mt-6 grid grid-cols-1 gap-3.5 md:grid-cols-3">
          {currentCapture.highlights.map((item, idx) => (
            <div
              key={item.title}
              className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 transition-colors hover:border-[#fb923c]/35"
            >
              <div className="mb-1.5 flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-md bg-[#D97706]/20 font-mono text-[10px] font-bold text-[#fb923c]">
                  {isRTL ? ["٠١", "٠٢", "٠٣"][idx] : `0${idx + 1}`}
                </span>
                <h3 className="text-xs font-bold text-white">{item.title}</h3>
              </div>
              <p className="text-xs leading-relaxed text-white/70">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── 02 INTERACTIVE LEGAL INTELLIGENCE BENTO (STATUTORY DIFF + ARABIC OCR) ── */}
      <section className="mt-10">
        <div className="mb-5">
          <div className="mb-1.5 text-[11px] font-bold tracking-[0.14em] uppercase text-[#fb923c]">
            {copy.bento.eyebrow}
          </div>
          <h2
            className="text-2xl font-bold text-[#FDF4E3] md:text-3xl"
            style={{
              fontFamily: isRTL
                ? 'var(--font-somar), "Geeza Pro", sans-serif'
                : "var(--font-playfair), Georgia, serif",
            }}
          >
            {copy.bento.title}
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Card A: Statutory Diff & Amendment Impact */}
          <div className="flex flex-col justify-between rounded-3xl border border-white/12 bg-gradient-to-br from-[#0F2942] to-[#0a1c2e] p-6 text-white shadow-[0_20px_50px_rgba(0,0,0,0.28)]">
            <div className="mb-5">
              <div className="mb-1.5 text-[10.5px] font-bold tracking-[0.14em] uppercase text-[#fb923c]">
                {copy.bento.regs.eyebrow}
              </div>
              <h3 className="text-lg font-bold text-white">{copy.bento.regs.title}</h3>
            </div>

            <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white text-[#0F2942] shadow-lg">
              <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
                <span className="text-xs font-extrabold text-[#0F2942]">
                  {copy.bento.regs.panelTitle}
                </span>
                <span className="font-mono text-[11px] text-gray-400">
                  {copy.bento.regs.panelTime}
                </span>
              </div>
              <div className="space-y-1.5 p-2.5">
                {copy.bento.regs.items.map((it, idx) => {
                  const Icons = [Gavel, BookOpen, History];
                  const RowIcon = Icons[idx % Icons.length];
                  return (
                    <div
                      key={it.name}
                      className={`rounded-xl transition-all ${
                        it.hot
                          ? "border border-[#D97706]/30 bg-[#D97706]/[0.06]"
                          : "border border-transparent"
                      }`}
                    >
                      <div
                        onClick={it.hot ? () => setDiffOpen((o) => !o) : undefined}
                        role={it.hot ? "button" : undefined}
                        tabIndex={it.hot ? 0 : undefined}
                        onKeyDown={
                          it.hot
                            ? (e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                  e.preventDefault();
                                  setDiffOpen((o) => !o);
                                }
                              }
                            : undefined
                        }
                        className={`flex items-center gap-3 p-2.5 ${it.hot ? "cursor-pointer" : ""}`}
                      >
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                            it.hot ? "bg-[#D97706] text-white" : "bg-gray-100 text-[#0F2942]"
                          }`}
                        >
                          <RowIcon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-xs font-bold text-[#0F2942]">
                              {it.name}
                            </span>
                            <span className="shrink-0 text-[10px] text-gray-400">{it.meta}</span>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                            <span
                              className={`inline-block rounded-md px-2 py-0.5 text-[10px] font-bold ${badgeColors[it.tone]}`}
                            >
                              {it.tag}
                            </span>
                            {it.hot && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#B45309]">
                                <span>{copy.bento.regs.diffToggle}</span>
                                <ChevronDown
                                  className={`h-3 w-3 transition-transform ${
                                    diffOpen ? "rotate-180" : ""
                                  }`}
                                />
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {it.hot && diffOpen && (
                        <div className="mx-2.5 mb-2.5 space-y-1.5 rounded-xl border border-[#D97706]/20 bg-white p-2.5 text-[11px]">
                          <div className="rounded-md bg-red-50 px-2 py-1 text-red-700 line-through">
                            {copy.bento.regs.diffOld}
                          </div>
                          <div className="rounded-md bg-emerald-50 px-2 py-1 font-semibold text-emerald-800">
                            {copy.bento.regs.diffNew}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Card B: Arabic Document Intelligence & OCR */}
          <div className="flex flex-col justify-between rounded-3xl border border-white/12 bg-gradient-to-br from-[#0F2942] to-[#0a1c2e] p-6 text-white shadow-[0_20px_50px_rgba(0,0,0,0.28)]">
            <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <div className="mb-1.5 text-[10.5px] font-bold tracking-[0.14em] uppercase text-[#fb923c]">
                  {copy.bento.docIntel.eyebrow}
                </div>
                <h3 className="text-lg font-bold text-white">{copy.bento.docIntel.title}</h3>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {copy.bento.docIntel.modes.map((m) => {
                  const active = docMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleDocModeSwitch(m.id)}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-all ${
                        active
                          ? "bg-[#D97706] text-white shadow-sm"
                          : "border border-white/15 bg-white/[0.06] text-white/75 hover:bg-white/10"
                      }`}
                    >
                      {m.id === "digital" ? (
                        <FileText className="h-3 w-3" />
                      ) : (
                        <FileScan className="h-3 w-3" />
                      )}
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="relative overflow-hidden rounded-2xl border border-gray-100 bg-white text-[#0F2942] shadow-lg">
              {isScanning && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-20 animate-pulse bg-gradient-to-b from-[#D97706]/20 via-[#fb923c]/10 to-transparent"
                />
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 bg-gray-50/70 px-4 py-2.5">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0F2942] text-white">
                    {docMode === "digital" ? (
                      <FileText className="h-3.5 w-3.5" />
                    ) : (
                      <FileScan className="h-3.5 w-3.5" />
                    )}
                  </span>
                  <span className="truncate font-mono text-[11px] font-bold text-[#0F2942]">
                    {activeDoc.fileName}
                  </span>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                    isScanning ? "bg-[#fef3c7] text-[#B45309]" : "bg-[#dcfce7] text-[#15803d]"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isScanning ? "animate-ping bg-[#D97706]" : "bg-[#16a34a]"
                    }`}
                  />
                  {isScanning ? copy.bento.docIntel.scanningLabel : activeDoc.badge}
                </span>
              </div>

              <div
                className={`grid grid-cols-2 gap-2 p-3.5 transition-opacity duration-300 ${
                  isScanning ? "opacity-55" : "opacity-100"
                }`}
              >
                {activeDoc.fields.map((field) => (
                  <div
                    key={field.label}
                    className="rounded-xl border border-gray-100 bg-gray-50/60 p-2.5"
                  >
                    <div className="text-[10px] font-semibold text-gray-400">{field.label}</div>
                    <div className="mt-0.5 text-xs font-bold text-[#0F2942]">{field.value}</div>
                  </div>
                ))}
              </div>

              <div
                className={`px-3.5 pb-3.5 transition-opacity duration-300 ${
                  isScanning ? "opacity-55" : "opacity-100"
                }`}
              >
                <div className="flex items-start gap-2.5 rounded-xl border border-[#D97706]/25 bg-[#fffbeb] p-2.5">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#D97706] text-white">
                    <AlertTriangle className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[11px] font-extrabold text-[#92400e]">
                      {activeDoc.calloutLabel}
                    </div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-[#78350f]">
                      {activeDoc.calloutText}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── COMPACT FOOTER STRIP ── */}
      <footer className="mt-10 flex flex-col justify-between gap-5 border-t border-[#FDF4E3]/15 pt-7 md:flex-row md:items-center">
        <div>
          <div className="mb-2 text-[10px] font-bold tracking-[0.16em] uppercase text-[#FDF4E3]/55">
            {copy.stackLabel}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {copy.stack.map((tech) => (
              <span
                key={tech}
                className="rounded-md border border-[#FDF4E3]/15 bg-[#054A47]/65 px-2.5 py-1 font-mono text-[11px] text-[#FDF4E3]/90"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <a
            href="https://silah.salehspace.dev"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#D97706] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#B45309]"
          >
            <span>{copy.ctaPrimary}</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
          <button
            type="button"
            onClick={onSwitchToNext}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#FDF4E3]/25 bg-[#054A47]/70 px-4 py-2 text-xs font-semibold text-[#FDF4E3] transition-colors hover:border-[#e63946] hover:text-white"
          >
            <span className="text-[#FDF4E3]/60">{copy.switchPrompt}:</span>
            <span>{copy.switchCta}</span>
          </button>
        </div>
      </footer>

      {/* ── FULLSCREEN LIGHTBOX (SHARED BY HERO & LIVE TOUR) ── */}
      {lightboxSrc && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxSrc(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm md:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[92vh] w-full max-w-6xl overflow-hidden rounded-2xl border border-white/20 bg-[#0b2035] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <span className="text-xs font-bold text-white/90">{lightboxSrc.title}</span>
              <button
                type="button"
                onClick={() => setLightboxSrc(null)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-semibold text-white/85 hover:bg-white/15"
              >
                <X className="h-3.5 w-3.5" />
                <span>{copy.liveTour.close}</span>
              </button>
            </div>
            <div className="max-h-[82vh] overflow-auto bg-[#f9fafb]">
              <img src={lightboxSrc.src} alt={lightboxSrc.alt} className="block h-auto w-full" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
