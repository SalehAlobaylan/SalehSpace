"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  BookOpen,
  Check,
  Compass,
  Cpu,
  FileScan,
  FileText,
  GitBranch,
  Layers,
  Lightbulb,
  Maximize2,
  MessageCircleQuestion,
  Monitor,
  Network,
  ScanSearch,
  ShieldCheck,
  X,
} from "lucide-react";

export type DawhaCaptureId = "tree" | "sources" | "home";
export type DawhaEpistemicId =
  | "source"
  | "claim"
  | "interpretation"
  | "finding"
  | "question"
  | "disputed";

export interface DawhaAtmosphereState {
  activeCapture: DawhaCaptureId;
  activeTone: DawhaEpistemicId;
}

interface DawhaShowcaseProps {
  isRTL: boolean;
  onSwitchToWahb: () => void;
  interestBar?: React.ReactNode;
  onAtmosphereChange?: (state: DawhaAtmosphereState) => void;
}

type CaptureId = DawhaCaptureId;
type EpistemicId = DawhaEpistemicId;

export default function DawhaShowcase({
  isRTL,
  onSwitchToWahb,
  interestBar,
  onAtmosphereChange,
}: DawhaShowcaseProps) {
  const [activeCapture, setActiveCapture] = useState<CaptureId>("tree");
  const [activeTone, setActiveTone] = useState<EpistemicId>("disputed");

  useEffect(() => {
    onAtmosphereChange?.({ activeCapture, activeTone });
  }, [activeCapture, activeTone, onAtmosphereChange]);
  const [lightboxSrc, setLightboxSrc] = useState<{
    src: string;
    alt: string;
    title: string;
  } | null>(null);

  useEffect(() => {
    if (!lightboxSrc) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxSrc(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxSrc]);

  const copy = isRTL
    ? {
        eyebrow: "منصة تحقيق الأنساب والتوثيق التاريخي",
        titleLine1: "منصة تحقيق للأنساب العربية",
        titleAccent: "بالمصادر والمشجرات والخرائط.",
        sub: "دَوْحة بيئة بحث عربية تعيد بناء شجرة العائلة والقبيلة على أصلها الصحيح: المخطوط والكتاب والوثيقة. لا تفرض روايةً واحدة على التاريخ، بل تحفظ تعدد الروايات وتخضع كل صلة للسند والمراجعة، مع إصدارات متتالية للأشجار وخرائط تاريخية لجزيرة العرب.",
        ctaPrimary: "استكشف بيئة العمل",
        ctaSecondary: "المنهجية والمحرك",
        trust: "تحقيق مصدري خالص بلا تخمين جيني · كشف المصادر المنسوخة · تفريع الأشجار ومقارنة إصداراتها",
        heroWindowTitle: "دَوْحة · مساحة المشجر التفاعلي والصلات غير المحسومة",
        heroCaption: "مشجر مؤرخ بالإصدار (v3) · فصل صريح للصلات المتنازعة وغير المحسومة",
        heroExpandHint: "اضغط على الواجهة للتكبير",
        liveTour: {
          eyebrow: "٠١ — داخل بيئة العمل · جولة في المنصة",
          title: "من المخطوط إلى المشجر، كل خطوة موثقة بسندها.",
          body: "لقطات حقيقية من واجهة دَوْحة — تجمع مساحة التحرير الشجري بإصداراتها، ومكتبة المصادر وسلاسل الاعتماد النصي، ودفتر البحث اليومي في تجربة عربية متكاملة.",
          expand: "تكبير الواجهة",
          close: "إغلاق",
          tabs: [
            {
              id: "tree" as const,
              label: "المشجر والإصدارات",
              windowTitle: "دَوْحة · شجرة النسب والإصدارات والصلات المتنازعة",
              src: "/brands/dawha-tree-and-atlas.png",
              alt: "لقطة فعلية لمساحة شجرة النسب والعلاقات المتنازعة وغير المحسومة في منصة دَوْحة",
              highlights: [
                {
                  title: "إصدارات وتفريع للأشجار",
                  desc: "تصدر كل شجرة في نسخة موثقة (v1 / v2 / v3) قابلة للتفريع والمقارنة بين الإصدارات، مع تتبع أثر أي تعديل على الفروع التابعة.",
                },
                {
                  title: "إبقاء الخلاف ظاهراً على الشجرة",
                  desc: "ترسم الصلات المتنازعة أو غير المحسومة بخطوط متقطعة وإشارات صريحة بدلاً من طمسها أو تغليب رواية بلا سند.",
                },
                {
                  title: "مقترحات عامة خاضعة للمراجعة",
                  desc: "يتيح النظام اقتراح تعديل أو إضافة على أي عقدة بنص عربي مباشر، على أن يراجع كل مقترح ضمن سجل تغييرات قابل للتدقيق قبل اعتماده.",
                },
              ],
            },
            {
              id: "sources" as const,
              label: "مكتبة المصادر والاعتماد",
              windowTitle: "دَوْحة · أرشيف المصادر وسلاسل الاعتماد النصي",
              src: "/brands/dawha-sources-archive.png",
              alt: "لقطة فعلية لمكتبة المصادر والمخطوطات وسلاسل الاعتماد في منصة دَوْحة",
              highlights: [
                {
                  title: "المصدر أولاً قبل أي استنتاج",
                  desc: "يحتفظ كل كتاب أو مخطوط أو مشجر مصور بملفاته ومقاطعه الحرفية وتراخيصه، مستقلاً تماماً عن آراء الباحثين وتفسيراتهم.",
                },
                {
                  title: "تمييز المصادر المنقولة عن المستقلة",
                  desc: "يرصد المحرك الكتب التي تنقل عن أصل واحد ويجمعها في سلسلة اعتماد واحدة، حتى لا تحسب ثلاثة كتب منقولة ثلاثة أدلة مستقلة.",
                },
                {
                  title: "قراءة محلية للمشجرات الضخمة",
                  desc: "يفكك المشجرات والمخطوطات المصورة حتى ١٢٨ ميجابايت عبر تقطيع عالي الدقة (240 DPI) وقراءة عربية محلية بلا خوادم خارجية.",
                },
              ],
            },
            {
              id: "home" as const,
              label: "دفتر البحث والهوية العربية",
              windowTitle: "دَوْحة · دفتر البحث الرئيسي وفهرس الأسئلة المفتوحة",
              src: "/brands/dawha-research-home.png",
              alt: "لقطة فعلية لدفتر البحث الرئيسي والمدخل البحثي في منصة دَوْحة",
              highlights: [
                {
                  title: "تمثيل دقيق للاسم العربي",
                  desc: "يدعم الاسم الكامل والكنية واللقب والنسبة والأسماء البديلة، مع توحيد التاء المربوطة والهاء (ة/ه) عبر ٩ فهارس بحثية متطابقة.",
                },
                {
                  title: "كشف التكرار بلا دمج قسري",
                  desc: "يلتقط السجلات المتشابهة ويعرضها لمراجعة بشرية قابلة للتراجع، دون دمج آلي يخلط بين متشابهي الأسماء والأنساب.",
                },
                {
                  title: "مكتب الأسئلة المفتوحة",
                  desc: "يحول الثغرات التاريخية غير المحسومة إلى ملفات بحث مستقلة مربوطة بالمصادر والادعاءات لتستكمل عبر الزمن.",
                },
              ],
            },
          ],
        },
        bento: {
          eyebrow: "٠٢ — المنهجية والهندسة الخلفية · CORE ENGINE",
          title: "هندسة صممت لتستوعب تعقيد علم الأنساب العربي، لا لتقليد قوالب الأشجار الجاهزة.",
          epistemic: {
            eyebrow: "بنية البيانات المعرفية",
            title: "٦ طبقات منفصلة لا تختلط في السجل",
            sub: "اختر أي طبقة لترى كيف تفصل دَوْحة بين النص المصدري واجتهاد الباحث وقرار المراجع:",
            ruleLabel: "القاعدة في النظام",
            exampleLabel: "مثال تطبيقي",
            tones: [
              {
                id: "source" as const,
                label: "نص المصدر",
                rule: "يحفظ الاقتباس كما ورد في الكتاب أو المخطوط أو الصك الشرعي، مقروناً برقم الصفحة وسلسلة الاعتماد النصي دون تصرف.",
                example: "«تفرع آل العنبر في الوشم قبل انتقال طائفة منهم إلى الزبير» — جمهرة أنساب نجد، ج ١، ص ٤١٢.",
                badgeBg: "rgba(116, 113, 83, 0.14)",
                badgeBorder: "rgba(116, 113, 83, 0.38)",
                badgeText: "#5f5c42",
              },
              {
                id: "claim" as const,
                label: "الادعاء البحثي",
                rule: "كل استنتاج يقدمه الباحث يسجل بصفته ادعاءً مستقلاً موثقاً بمصادره، ويبقى قيد المراجعة ولا يعتمد حقيقةً مسلماً بها تلقائياً.",
                example: "ادعاء يربط فرع الشعبة بالجد عبد الله استناداً إلى وثيقة ديوانية مؤرخة عام ١٩٤٨م.",
                badgeBg: "rgba(182, 111, 77, 0.14)",
                badgeBorder: "rgba(182, 111, 77, 0.42)",
                badgeText: "#955234",
              },
              {
                id: "interpretation" as const,
                label: "تفسير المشجر",
                rule: "الشجرة المنشورة تمثل قراءةً مؤرخة قابلة للتحديث والتفريع والمقارنة (v1, v2, v3)، لا حكماً نهائياً مغلقاً.",
                example: "شجرة بيت العنبر (الإصدار v3) — ٤٨ شخصاً، ٥٧ صلة، و٤ صلات موثقة بأنها لم تحسم بعد.",
                badgeBg: "rgba(45, 37, 32, 0.09)",
                badgeBorder: "rgba(45, 37, 32, 0.25)",
                badgeText: "#2D2520",
              },
              {
                id: "finding" as const,
                label: "تنبيه المحرك",
                rule: "يرصد محرك التدقيق فجوات الأجيال وتضارب التواريخ أو تشابه الهويات، ويعرضها للمراجع البشري دون تعديل تلقائي.",
                example: "تضارب في الفاصل الزمني بين جيلين متتاليين مع تواريخ تقريبية يستدعي مراجعة أصل المخطوط.",
                badgeBg: "rgba(153, 68, 56, 0.10)",
                badgeBorder: "rgba(153, 68, 56, 0.30)",
                badgeText: "#994438",
              },
              {
                id: "question" as const,
                label: "السؤال المفتوح",
                rule: "الثغرات التي لم يقم عليها دليل قاطع تحفظ في ملف بحثي مستقل يجمع الروايات والمصادر المرتبطة بها.",
                example: "من هو والد عبد الله في روايتي الوشم والأحساء؟ — أولوية عالية · ٤ مصادر قيد المقارنة.",
                badgeBg: "rgba(153, 68, 56, 0.10)",
                badgeBorder: "rgba(153, 68, 56, 0.32)",
                badgeText: "#994438",
              },
              {
                id: "disputed" as const,
                label: "رواية متنازعة",
                rule: "عند تعارض مصدرين مستقلين، توسم الصلة صراحةً بأنها متنازع عليها وتبقى الروايتان ظاهرتين جنباً إلى جنب.",
                example: "روايتان مستقلتان حول اتصال فرع سعد بن عامر — محفوظتان معاً بسند كل منهما دون ترجيح قسري.",
                badgeBg: "rgba(153, 68, 56, 0.16)",
                badgeBorder: "rgba(126, 51, 44, 0.45)",
                badgeText: "#7E332C",
              },
            ],
          },
          engine: {
            eyebrow: "القدرات التحليلية والجغرافية",
            title: "أربع ركائز هندسية خلف الواجهة",
            sub: "لا تقتصر دَوْحة على رسم الشجرة فحسب، بل تدير منظومة تحقيق متكاملة على قاعدة بيانات جغرافية ومتجهية:",
            pillars: [
              {
                id: "independence",
                title: "ضبط استقلالية المصادر المنقولة",
                desc: "بناء شبكة اعتماد بين المخطوطات والمطبوعات لجمع الكتب الناقلة عن أصل واحد، وحساب الشهادات المستقلة فعلاً.",
              },
              {
                id: "chronology",
                title: "التدقيق الزمني وتطابق الهويات",
                desc: "كشف شذوذ فواصل الأجيال والتواريخ الهجرية والميلادية التقريبية دون اختلاق أيام وهمية، مع فهرسة عربية موحدة (ة/ه) عبر ٩ فهارس.",
              },
              {
                id: "geo",
                title: "أطلس تاريخي لجزيرة العرب (PostGIS)",
                desc: "١٣ إقليماً تاريخياً (نجد، الحجاز، الأحساء، القصيم، حائل، عسير، تهامة وغيرها) مع تتبع مسارات الهجرة بدرجات يقين صريحة ودون حدود مصطنعة.",
              },
              {
                id: "ocr",
                title: "قراءة محلية ومساعد ذكي منضبط",
                desc: "تقطيع المشجرات المصورة محلياً بدقة 240 DPI عبر Poppler وArabic Tesseract، مع نموذج استشاري محلي (Liquid d1:3b) لا يعتمد اسماً ولا يعدل شجرةً من تلقاء نفسه.",
              },
            ],
            guardrail:
              "١٨ مساراً أساسياً تم اختبارها على PostgreSQL 16 + PostGIS — والقرار النهائي دائماً بيد الباحث.",
          },
        },
        stackLabel: "البنية التقنية",
        stack: [
          "Go 1.25",
          "PostgreSQL 16 + PostGIS + pgvector",
          "React 19 + TanStack",
          "MapLibre GL",
          "FastAPI AI Research",
          "Local Arabic OCR",
        ],
        switchPrompt: "المنتج التالي",
        switchCta: "استكشف صلة القانونية",
      }
    : {
        eyebrow: "ARABIC GENEALOGY & DOCUMENTARY RESEARCH",
        titleLine1: "Arabic genealogy research platform,",
        titleAccent: "grounded in sources, trees & maps.",
        sub: "Dawha is an Arabic-first historical genealogy platform built for manuscripts, books, and primary records. Instead of flattening contested history into one tree, it preserves competing accounts, tracks source dependency, versions family trees like code, and maps Arabian Peninsula migrations.",
        ctaPrimary: "Explore Workspace",
        ctaSecondary: "Methodology & Engine",
        trust: "Purely documentary (zero DNA guesswork) · Reuse-cluster source collapse · Forkable versioned trees",
        heroWindowTitle: "Dawha · Interactive Lineage Tree & Disputed Relations",
        heroCaption: "Versioned tree (v3) · Explicit disputed and unresolved links",
        heroExpandHint: "Click capture to expand",
        liveTour: {
          eyebrow: "01 — LIVE WORKSPACE TOUR",
          title: "From primary manuscript to versioned tree, every link stays traceable.",
          body: "Real 2x retina captures from the live Dawha application—uniting versioned tree authoring, source dependency graphs, and Arabic-first archival research.",
          expand: "Expand View",
          close: "Close",
          tabs: [
            {
              id: "tree" as const,
              label: "Tree & Versions",
              windowTitle: "Dawha · Lineage Tree, Versions & Contested Links",
              src: "/brands/dawha-tree-and-atlas.png",
              alt: "Live capture of Dawha interactive lineage tree with disputed and unresolved relations",
              highlights: [
                {
                  title: "Versioned & Forkable Trees",
                  desc: "Publish immutable revisions (v1 / v2 / v3), fork public trees with semantic lineage diffs, and trace downstream impact before merging changes.",
                },
                {
                  title: "Keeping Disagreement Visible",
                  desc: "Disputed and unresolved links render with explicit dashed paths and archival markers rather than forcing false consensus.",
                },
                {
                  title: "Auditable Public Suggestions",
                  desc: "Contributors submit plain-text Arabic node corrections or additions that pass through collaborator review and auditable change-sets.",
                },
              ],
            },
            {
              id: "sources" as const,
              label: "Sources & Dependency",
              windowTitle: "Dawha · Primary Sources & Textual Dependency Graph",
              src: "/brands/dawha-sources-archive.png",
              alt: "Live capture of Dawha primary sources archive and dependency network",
              highlights: [
                {
                  title: "Source First, Inference Second",
                  desc: "Every book, manuscript, and scanned chart retains its files, verbatim passages, license rules, and citation chain separate from researcher claims.",
                },
                {
                  title: "Reuse-Cluster Collapse",
                  desc: "Maps derivative books copying a single earlier manuscript so three copies are counted as one independent lineage, not inflated corroboration.",
                },
                {
                  title: "Local 240-DPI Chart Reading",
                  desc: "Processes scanned family charts up to 128 MiB locally via tiled Poppler + Arabic Tesseract OCR without uploading private documents externally.",
                },
              ],
            },
            {
              id: "home" as const,
              label: "Research Ledger & Arabic Identity",
              windowTitle: "Dawha · Research Ledger & Open Questions Hub",
              src: "/brands/dawha-research-home.png",
              alt: "Live capture of Dawha editorial research ledger and open questions hub",
              highlights: [
                {
                  title: "First-Class Arabic Naming",
                  desc: "Models canonical names, kunya, laqab, nisba, and aliases with verified ة/ه normalization parity across all 9 people-facing search indexes.",
                },
                {
                  title: "Reversible Entity Resolution",
                  desc: "Surfaces potential duplicate records for human review with reversible links—never silently auto-merging distinct historical individuals.",
                },
                {
                  title: "Open Questions Workspace",
                  desc: "Treats unresolved lineage gaps as first-class research threads linked directly to competing claims and cited passages.",
                },
              ],
            },
          ],
        },
        bento: {
          eyebrow: "02 — METHODOLOGY & CORE ENGINE",
          title: "Engineered for Arabic archival complexity, not generic tree templates.",
          epistemic: {
            eyebrow: "EPISTEMIC DATA MODEL",
            title: "6 layers Dawha never conflates",
            sub: "Select any layer to inspect how Dawha separates primary text from researcher inference and review:",
            ruleLabel: "System Rule",
            exampleLabel: "Applied Example",
            tones: [
              {
                id: "source" as const,
                label: "Source Passage",
                rule: "Records verbatim text from books, manuscripts, or deeds with exact page citation, license status, and textual dependency.",
                example: "“The Al-Anbar branch originated in Al-Washm before migrating toward Al-Zubair.” — Vol. 1, p. 412.",
                badgeBg: "rgba(116, 113, 83, 0.14)",
                badgeBorder: "rgba(116, 113, 83, 0.38)",
                badgeText: "#5f5c42",
              },
              {
                id: "claim" as const,
                label: "Research Claim",
                rule: "Every researcher inference is stored as a traceable claim tied to its cited sources and gated behind explicit review.",
                example: "Claim linking the Shu'bah branch to Abdullah based on a 1948 private family scroll.",
                badgeBg: "rgba(182, 111, 77, 0.14)",
                badgeBorder: "rgba(182, 111, 77, 0.42)",
                badgeText: "#955234",
              },
              {
                id: "interpretation" as const,
                label: "Tree Interpretation",
                rule: "A published tree is a versioned interpretation (v1, v2, v3) open to forking and semantic diffing rather than absolute truth.",
                example: "House of Al-Anbar Tree (v3) — 48 people, 57 relations, and 4 explicitly unresolved links.",
                badgeBg: "rgba(45, 37, 32, 0.09)",
                badgeBorder: "rgba(45, 37, 32, 0.25)",
                badgeText: "#2D2520",
              },
              {
                id: "finding" as const,
                label: "Engine Finding",
                rule: "Deterministic and statistical checks flag generation-interval anomalies or duplicate candidates for human review without auto-editing.",
                example: "Chronological gap between adjacent generations conflicts with approximate dates and flags the manuscript for re-check.",
                badgeBg: "rgba(153, 68, 56, 0.10)",
                badgeBorder: "rgba(153, 68, 56, 0.30)",
                badgeText: "#994438",
              },
              {
                id: "question" as const,
                label: "Open Question",
                rule: "Unresolved historical gaps persist as first-class research entities linked to competing claims and sources over time.",
                example: "Who was Abdullah's father across the Al-Washm and Al-Ahsa accounts? — High priority · 4 sources.",
                badgeBg: "rgba(153, 68, 56, 0.10)",
                badgeBorder: "rgba(153, 68, 56, 0.32)",
                badgeText: "#994438",
              },
              {
                id: "disputed" as const,
                label: "Disputed Account",
                rule: "When independent sources conflict, the relation is explicitly marked disputed and both accounts remain visible side by side.",
                example: "Two independent primary accounts on Sa'd bin Amir's branch—preserved together with full provenance.",
                badgeBg: "rgba(153, 68, 56, 0.16)",
                badgeBorder: "rgba(126, 51, 44, 0.45)",
                badgeText: "#7E332C",
              },
            ],
          },
          engine: {
            eyebrow: "ANALYTICAL & GEOSPATIAL ENGINE",
            title: "Four engineering pillars under the hood",
            sub: "Behind the archival interface sits a full documentary, temporal, and geospatial verification stack:",
            pillars: [
              {
                id: "independence",
                title: "Source Dependency & Reuse Collapse",
                desc: "Tracks textual derivation across manuscripts and printed volumes so copied accounts collapse into a single independent lineage.",
              },
              {
                id: "chronology",
                title: "Chronology & Arabic Entity Resolution",
                desc: "Detects generation-gap contradictions on approximate Hijri/Gregorian periods without inventing fake days, backed by 9 normalized Arabic indexes.",
              },
              {
                id: "geo",
                title: "PostGIS Arabian Historical Atlas",
                desc: "13 smoothed historical regions (Najd, Hijaz, Al-Ahsa, Qassim, Hail, Asir, Tihamah & more) with migration routes and explicit uncertainty layers.",
              },
              {
                id: "ocr",
                title: "Local Tiled OCR & Fail-Closed AI",
                desc: "240-DPI tiled Poppler + Arabic Tesseract reading for charts up to 128 MiB, paired with an advisory Liquid d1:3b judge that never auto-accepts.",
              },
            ],
            guardrail:
              "18/18 core V1 journeys verified against PostgreSQL 16 + PostGIS — human judgment always stays final.",
          },
        },
        stackLabel: "CORE ARCHITECTURE",
        stack: [
          "Go 1.25",
          "PostgreSQL 16 + PostGIS + pgvector",
          "React 19 + TanStack",
          "MapLibre GL",
          "FastAPI AI Research",
          "Local Arabic OCR",
        ],
        switchPrompt: "NEXT PRODUCT",
        switchCta: "Explore Silah Legal",
      };

  const currentCapture =
    copy.liveTour.tabs.find((t) => t.id === activeCapture) ?? copy.liveTour.tabs[0];
  const currentTone =
    copy.bento.epistemic.tones.find((t) => t.id === activeTone) ?? copy.bento.epistemic.tones[0];

  const toneIconMap: Record<EpistemicId, typeof FileText> = {
    source: FileText,
    claim: ScanSearch,
    interpretation: GitBranch,
    finding: Lightbulb,
    question: MessageCircleQuestion,
    disputed: AlertTriangle,
  };

  const pillarIconMap: Record<string, typeof Network> = {
    independence: Network,
    chronology: ScanSearch,
    geo: Compass,
    ocr: FileScan,
  };

  return (
    <div
      className="mx-auto max-w-[1200px] px-5 pt-20 pb-14 text-[#FDF4E3] md:px-10 md:pt-24 md:pb-20"
      style={{
        fontFamily: isRTL
          ? 'var(--font-somar), "Geeza Pro", "SF Arabic", sans-serif'
          : "var(--font-inter), system-ui, sans-serif",
      }}
    >
      {/* ── HERO SPREAD (ANCHORED BY LIVE INTERACTIVE TREE WORKSPACE) ── */}
      <section className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-5">
          {/* Brand Mark inside --white-warm paper chip (honoring Dawha DESIGN.md rule) */}
          <div className="mb-5 flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#CDBFA9] bg-[#FBF5E9] p-1.5 shadow-md">
              <img
                src="/brands/dawha-mark.png"
                alt=""
                aria-hidden="true"
                className="h-full w-full object-contain"
              />
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-[#C79D62]/45 bg-[#2D2520]/85 px-3 py-1 text-[11px] font-semibold tracking-wider text-[#E9DFC9]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#C79D62]" />
              {copy.eyebrow}
            </span>
          </div>

          <h1
            className="mb-5 text-4xl font-bold leading-[1.14] tracking-tight text-[#FDF4E3] sm:text-5xl lg:text-[50px]"
            style={{
              fontFamily: isRTL
                ? 'var(--font-somar), "Geeza Pro", sans-serif'
                : "var(--font-playfair), Georgia, serif",
            }}
          >
            <span className="block">{copy.titleLine1}</span>
            <span className="block text-[#F3D19C]">{copy.titleAccent}</span>
          </h1>

          <p className="mb-7 max-w-[46ch] text-base leading-relaxed text-[#FDF4E3]/84 md:text-[17px]">
            {copy.sub}
          </p>

          <div className="mb-6 flex flex-wrap items-center gap-3">
            <a
              href="#dawha-live-tour"
              className="inline-flex items-center gap-2 rounded-xl bg-[#994438] px-6 py-3 text-sm font-bold text-[#FBF5E9] shadow-[0_12px_28px_rgba(126,51,44,0.45)] transition-all hover:-translate-y-0.5 hover:bg-[#7E332C]"
            >
              <span>{copy.ctaPrimary}</span>
              <ArrowDown className="h-4 w-4" />
            </a>
            <a
              href="#dawha-epistemic"
              className="inline-flex items-center gap-2 rounded-xl border border-[#E9DFC9]/30 bg-[#2D2520]/70 px-5 py-3 text-sm font-semibold text-[#F3EBDD] transition-all hover:border-[#C79D62]/70 hover:bg-[#2D2520]/95"
            >
              <Layers className="h-4 w-4 text-[#C79D62]" />
              <span>{copy.ctaSecondary}</span>
            </a>
          </div>

          <div className="flex items-center gap-2 text-xs font-medium text-[#FDF4E3]/78">
            <Check className="h-4 w-4 shrink-0 text-[#C79D62]" />
            <span>{copy.trust}</span>
          </div>

          {interestBar}
        </div>

        {/* Hero Visual: Uncropped Live Dawha Lineage Tree Capture (zero headline collision) */}
        <div className="lg:col-span-7">
          <div className="relative">
            <div
              role="button"
              tabIndex={0}
              onClick={() =>
                setLightboxSrc({
                  src: "/brands/dawha-tree-and-atlas.png",
                  alt: copy.liveTour.tabs[0].alt,
                  title: copy.heroWindowTitle,
                })
              }
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setLightboxSrc({
                    src: "/brands/dawha-tree-and-atlas.png",
                    alt: copy.liveTour.tabs[0].alt,
                    title: copy.heroWindowTitle,
                  });
                }
              }}
              className="group relative z-10 cursor-zoom-in overflow-hidden rounded-[22px] border border-[#C79D62]/30 bg-[#2D2520] shadow-[0_32px_70px_rgba(0,0,0,0.42)] transition-transform duration-300 hover:-translate-y-0.5"
            >
              <div className="flex h-10 items-center justify-between border-b border-[#E9DFC9]/10 bg-[#241E1A] px-4">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#994438]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#C79D62]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#747153]" />
                </div>
                <span className="truncate text-[11px] font-bold tracking-wide text-[#F3EBDD]/90">
                  {copy.heroWindowTitle}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C79D62]/35 bg-[#C79D62]/12 px-2 py-0.5 font-mono text-[10px] font-bold text-[#C79D62]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#C79D62]" />
                  LIVE
                </span>
              </div>

              <div className="bg-[#E9DFC9]">
                <img
                  src="/brands/dawha-tree-and-atlas.png"
                  alt={copy.liveTour.tabs[0].alt}
                  className="block h-auto w-full"
                />
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#C79D62]/35 bg-[#2D2520]/90 px-3.5 py-1.5 text-xs font-bold text-[#F3EBDD] shadow-md">
                <GitBranch className="h-3.5 w-3.5 text-[#C79D62]" />
                <span>{copy.heroCaption}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#FDF4E3]/72">
                <BookOpen className="h-3.5 w-3.5 text-[#C79D62]" />
                <span>{copy.heroExpandHint}</span>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ── 01 LIVE WORKSPACE TOUR (3 WORTHY-ONLY 2X RETINA CAPTURES, ZERO CLIPPING) ── */}
      <section
        id="dawha-live-tour"
        className="mt-16 scroll-mt-24 rounded-3xl border border-[#C79D62]/25 bg-[#2D2520]/95 p-6 text-[#F3EBDD] shadow-[0_24px_60px_rgba(0,0,0,0.36)] md:p-8"
      >
        <div className="mb-6 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <div className="mb-2 inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.14em] uppercase text-[#C79D62]">
              <Monitor className="h-3.5 w-3.5" />
              <span>{copy.liveTour.eyebrow}</span>
            </div>
            <h2
              className="mb-2.5 text-2xl font-bold text-[#FBF5E9] md:text-3xl"
              style={{
                fontFamily: isRTL
                  ? 'var(--font-somar), "Geeza Pro", sans-serif'
                  : "var(--font-playfair), Georgia, serif",
              }}
            >
              {copy.liveTour.title}
            </h2>
            <p className="text-sm leading-relaxed text-[#E9DFC9]/78">{copy.liveTour.body}</p>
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
                      ? "bg-[#994438] text-[#FBF5E9] shadow-[0_6px_18px_rgba(153,68,56,0.42)]"
                      : "border border-[#E9DFC9]/18 bg-[#F3EBDD]/5 text-[#E9DFC9]/75 hover:bg-[#F3EBDD]/10 hover:text-[#FBF5E9]"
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
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#C79D62]/30 bg-[#F3EBDD]/5 px-3.5 py-2.5 text-xs font-semibold text-[#F3EBDD] transition-colors hover:border-[#C79D62]/70 hover:bg-[#F3EBDD]/10"
            >
              <Maximize2 className="h-3.5 w-3.5 text-[#C79D62]" />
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
          className="group cursor-zoom-in overflow-hidden rounded-2xl border border-[#C79D62]/25 bg-[#201A17] shadow-[0_24px_60px_rgba(0,0,0,0.45)] transition-transform duration-300 hover:-translate-y-0.5"
        >
          <div className="flex h-10 items-center justify-between border-b border-[#E9DFC9]/10 bg-[#241E1A] px-4">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#994438]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#C79D62]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#747153]" />
            </div>
            <span className="truncate text-[11px] font-semibold tracking-wide text-[#F3EBDD]/85">
              {currentCapture.windowTitle}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C79D62]/35 bg-[#C79D62]/12 px-2 py-0.5 font-mono text-[10px] font-bold text-[#C79D62]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#C79D62]" />
              LIVE UI
            </span>
          </div>

          <div className="w-full overflow-hidden bg-[#E9DFC9]">
            <img
              src={currentCapture.src}
              alt={currentCapture.alt}
              className="block h-auto w-full"
            />
          </div>
        </div>

        {/* Synchronized 3-Column Callouts */}
        <div className="mt-6 grid grid-cols-1 gap-3.5 md:grid-cols-3">
          {currentCapture.highlights.map((item, idx) => (
            <div
              key={item.title}
              className="rounded-2xl border border-[#E9DFC9]/12 bg-[#F3EBDD]/[0.04] p-4 transition-colors hover:border-[#C79D62]/40"
            >
              <div className="mb-1.5 flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-md bg-[#C79D62]/18 font-mono text-[10px] font-bold text-[#C79D62]">
                  {isRTL ? ["٠١", "٠٢", "٠٣"][idx] : `0${idx + 1}`}
                </span>
                <h3 className="text-xs font-bold text-[#FBF5E9]">{item.title}</h3>
              </div>
              <p className="text-xs leading-relaxed text-[#E9DFC9]/72">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── 02 METHODOLOGY & ANALYTICAL ENGINE BENTO ── */}
      <section id="dawha-epistemic" className="mt-10 scroll-mt-24">
        <div className="mb-5">
          <div className="mb-1.5 text-[11px] font-bold tracking-[0.14em] uppercase text-[#F3D19C]">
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
          {/* Card A: Interactive 6-Layer Epistemic Data Model (Warm Parchment Card) */}
          <div className="flex flex-col justify-between rounded-3xl border border-[#CDBFA9]/80 bg-[#F3EBDD] p-6 text-[#2D2520] shadow-[0_20px_50px_rgba(0,0,0,0.25)]">
            <div>
              <div className="mb-1.5 text-[10.5px] font-bold tracking-[0.14em] uppercase text-[#994438]">
                {copy.bento.epistemic.eyebrow}
              </div>
              <h3 className="mb-1.5 text-lg font-bold text-[#2D2520]">
                {copy.bento.epistemic.title}
              </h3>
              <p className="mb-4 text-xs leading-relaxed text-[#6E6257]">
                {copy.bento.epistemic.sub}
              </p>

              {/* 6 Epistemic Layer Pills */}
              <div className="mb-5 flex flex-wrap gap-2">
                {copy.bento.epistemic.tones.map((tone) => {
                  const Icon = toneIconMap[tone.id];
                  const selected = tone.id === activeTone;
                  return (
                    <button
                      key={tone.id}
                      type="button"
                      onClick={() => setActiveTone(tone.id)}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-all ${
                        selected
                          ? "scale-[1.03] shadow-sm ring-2 ring-[#994438]/30"
                          : "opacity-80 hover:opacity-100"
                      }`}
                      style={{
                        backgroundColor: selected ? "#2D2520" : tone.badgeBg,
                        borderColor: selected ? "#2D2520" : tone.badgeBorder,
                        color: selected ? "#FBF5E9" : tone.badgeText,
                      }}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{tone.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selected Epistemic Inspector Sheet */}
            <div className="border border-[#CDBFA9] bg-[#FBF5E9] p-4 shadow-xs">
              <div className="mb-3 flex items-center justify-between border-b border-[#CDBFA9]/70 pb-2.5">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold"
                  style={{
                    backgroundColor: currentTone.badgeBg,
                    borderColor: currentTone.badgeBorder,
                    color: currentTone.badgeText,
                  }}
                >
                  {(() => {
                    const ActiveIcon = toneIconMap[currentTone.id];
                    return <ActiveIcon className="h-3 w-3" />;
                  })()}
                  <span>{currentTone.label}</span>
                </span>
                <span className="font-mono text-[10px] font-semibold text-[#747153]">
                  review_required: true
                </span>
              </div>

              <div className="mb-3">
                <div className="mb-1 text-[10px] font-bold tracking-wider uppercase text-[#6E6257]">
                  {copy.bento.epistemic.ruleLabel}
                </div>
                <p className="text-xs leading-relaxed text-[#2D2520]">{currentTone.rule}</p>
              </div>

              <div className="border-s-2 border-[#C79D62] bg-[#F3EBDD]/70 py-2 ps-3 pe-2">
                <div className="mb-0.5 text-[10px] font-bold text-[#747153]">
                  {copy.bento.epistemic.exampleLabel}
                </div>
                <p className="text-xs leading-relaxed text-[#2D2520]/90">{currentTone.example}</p>
              </div>
            </div>
          </div>

          {/* Card B: 4 Real Analytical, Geospatial & Local OCR Engineering Pillars */}
          <div className="flex flex-col justify-between rounded-3xl border border-[#C79D62]/25 bg-gradient-to-br from-[#2D2520] to-[#1E1815] p-6 text-[#F3EBDD] shadow-[0_20px_50px_rgba(0,0,0,0.32)]">
            <div>
              <div className="mb-1.5 inline-flex items-center gap-1.5 text-[10.5px] font-bold tracking-[0.14em] uppercase text-[#C79D62]">
                <Cpu className="h-3.5 w-3.5" />
                <span>{copy.bento.engine.eyebrow}</span>
              </div>
              <h3 className="mb-1.5 text-lg font-bold text-[#FBF5E9]">
                {copy.bento.engine.title}
              </h3>
              <p className="mb-4 text-xs leading-relaxed text-[#E9DFC9]/75">
                {copy.bento.engine.sub}
              </p>

              <div className="space-y-2.5">
                {copy.bento.engine.pillars.map((pillar) => {
                  const Icon = pillarIconMap[pillar.id] ?? Cpu;
                  return (
                    <div
                      key={pillar.id}
                      className="flex items-start gap-3 border border-[#E9DFC9]/12 bg-[#F3EBDD]/[0.04] p-3"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#994438]/25 text-[#F3D19C]">
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#FBF5E9]">{pillar.title}</div>
                        <p className="mt-0.5 text-xs leading-relaxed text-[#E9DFC9]/74">
                          {pillar.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2.5 border border-[#747153]/45 bg-[#747153]/15 px-3.5 py-2.5 text-xs font-semibold text-[#E9DFC9]">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#C79D62]" />
              <span>{copy.bento.engine.guardrail}</span>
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
                className="rounded-md border border-[#FDF4E3]/15 bg-[#2D2520]/70 px-2.5 py-1 font-mono text-[11px] text-[#F3EBDD]/90"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onSwitchToWahb}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#FDF4E3]/25 bg-[#054A47]/70 px-4 py-2 text-xs font-semibold text-[#FDF4E3] transition-colors hover:border-[#D97706] hover:text-white"
          >
            <span className="text-[#FDF4E3]/60">{copy.switchPrompt}:</span>
            <span>{copy.switchCta}</span>
          </button>
        </div>
      </footer>

      {/* ── FULLSCREEN LIGHTBOX ── */}
      {lightboxSrc && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxSrc(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm md:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[92vh] w-full max-w-6xl overflow-hidden rounded-2xl border border-[#C79D62]/35 bg-[#241E1A] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E9DFC9]/12 px-4 py-3">
              <span className="text-xs font-bold text-[#FBF5E9]">{lightboxSrc.title}</span>
              <button
                type="button"
                onClick={() => setLightboxSrc(null)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E9DFC9]/20 bg-[#F3EBDD]/10 px-2.5 py-1 text-xs font-semibold text-[#FBF5E9] hover:bg-[#F3EBDD]/20"
              >
                <X className="h-3.5 w-3.5" />
                <span>{copy.liveTour.close}</span>
              </button>
            </div>
            <div className="max-h-[82vh] overflow-auto bg-[#E9DFC9]">
              <img src={lightboxSrc.src} alt={lightboxSrc.alt} className="block h-auto w-full" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
