"use client";

import { useEffect, useRef, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  Bookmark,
  BookOpen,
  Check,
  ChevronDown,
  ChevronsUp,
  ChevronUp,
  Hand,
  Headphones,
  Layers,
  Maximize2,
  Monitor,
  Newspaper,
  Pause,
  Play,
  Share2,
  Sparkles,
  Wifi,
  X,
} from "lucide-react";

export interface WahbAtmosphereState {
  mode: "pods" | "news";
  cardIndex: number;
  isPlaying: boolean;
}

interface WahbShowcaseProps {
  isRTL: boolean;
  onSwitchToSilah: () => void;
  interestBar?: React.ReactNode;
  onAtmosphereChange?: (state: WahbAtmosphereState) => void;
}

const PODS_CARDS = {
  ar: [
    {
      show: "أروقة",
      network: "إذاعة مختلف",
      badge: "بودكاست",
      title: "لماذا تعلمك الكتابة ما لا تعلمك الحياة",
      meta: "حلقة جديدة · ٤٧:٣١",
      elapsed: "١٦:٠٩",
      total: "٤٧:٣١",
      baseProgress: 34,
      transcript: [
        "المشكلة ليست في قلة الأفكار التي تمر بنا يومياً،",
        "بل في أننا نتركها تعبر دون أن نمنحها شكلاً واضحاً.",
        "الكتابة تجبر الفكرة على أن تقف أمامك بصدق.",
      ],
      bg: "radial-gradient(circle at 25% 20%, rgba(230,57,70,0.38), transparent 52%), linear-gradient(180deg, #1d1516 0%, #0d0d0d 100%)",
    },
    {
      show: "سوالف بزنس",
      network: "صوت",
      badge: "بودكاست",
      title: "كيف تبني فكرةً تعيش",
      meta: "حلقة ٤٧ · ٣٦:٢٢",
      elapsed: "٢٢:٣١",
      total: "٣٦:٢٢",
      baseProgress: 62,
      transcript: [
        "المسافة بين الفكرة الجيدة وأول خطوة حقيقية",
        "أقصر بكثير مما نتخيل حين نبدأ بنسخة صغيرة،",
        "ونترك السوق الحقيقي يعلمنا الخطوة التالية.",
      ],
      bg: "radial-gradient(circle at 75% 22%, rgba(212,163,83,0.32), transparent 50%), linear-gradient(180deg, #171a20 0%, #0d0f13 100%)",
    },
    {
      show: "فنجان",
      network: "أثير",
      badge: "صوت",
      title: "أن نصنع وقتاً لأنفسنا",
      meta: "حديث صباحي · ٢٨:٠٥",
      elapsed: "٠٥:٤٨",
      total: "٢٨:٠٥",
      baseProgress: 21,
      transcript: [
        "هل نملك وقتنا فعلاً، أم يملكه زحام يومنا؟",
        "حين تستعيد نصف ساعة هادئة كل صباح،",
        "يتغير إيقاع اليوم كله دون أن تشعر.",
      ],
      bg: "radial-gradient(circle at 50% 18%, rgba(230,57,70,0.28), transparent 48%), linear-gradient(180deg, #1f1916 0%, #0e0d0d 100%)",
    },
  ],
  en: [
    {
      show: "Arwiqah",
      network: "Mukhtalif Radio",
      badge: "PODCAST",
      title: "Why writing teaches you what life alone cannot",
      meta: "New episode · 47:31",
      elapsed: "16:09",
      total: "47:31",
      baseProgress: 34,
      transcript: [
        "The problem isn't a shortage of ideas passing through us,",
        "it's letting them drift by without giving them a clear shape.",
        "Writing forces a thought to stand still in front of you.",
      ],
      bg: "radial-gradient(circle at 25% 20%, rgba(230,57,70,0.38), transparent 52%), linear-gradient(180deg, #1d1516 0%, #0d0d0d 100%)",
    },
    {
      show: "Sawalif Business",
      network: "Sawt",
      badge: "PODCAST",
      title: "How to build an idea that lasts",
      meta: "Episode 47 · 36:22",
      elapsed: "22:31",
      total: "36:22",
      baseProgress: 62,
      transcript: [
        "The distance between a good idea and the first real step",
        "is far shorter than we think when we ship small,",
        "and let real listeners shape what comes next.",
      ],
      bg: "radial-gradient(circle at 75% 22%, rgba(212,163,83,0.32), transparent 50%), linear-gradient(180deg, #171a20 0%, #0d0f13 100%)",
    },
    {
      show: "Fnjan",
      network: "Atheer",
      badge: "AUDIO",
      title: "Making time for ourselves again",
      meta: "Morning talk · 28:05",
      elapsed: "05:48",
      total: "28:05",
      baseProgress: 21,
      transcript: [
        "Do we truly own our time, or does the noise of the day?",
        "Reclaiming thirty quiet minutes every morning",
        "changes the rhythm of everything that follows.",
      ],
      bg: "radial-gradient(circle at 50% 18%, rgba(230,57,70,0.28), transparent 48%), linear-gradient(180deg, #1f1916 0%, #0e0d0d 100%)",
    },
  ],
} as const;

const NEWS_CARDS = {
  ar: [
    {
      eyebrow: "الأخبار",
      date: "١٢ نوفمبر ٢٠٢٦",
      title: "السعودية توقع اتفاقاً تاريخياً",
      sub: "قراءة مختارة، من مصادر موثوقة، في ثلاث دقائق.",
      meta: "REUTERS · ٣ د قراءة",
      related: [
        { idx: "٠٢", title: "الرياض تعلن حزمةً جديدةً للابتكار", meta: "اقتصاد · ٤ دقائق" },
        { idx: "٠٣", title: "مشاريع الطاقة المتجددة تتوسع", meta: "بيئة · ٦ دقائق" },
      ],
    },
    {
      eyebrow: "البيئة",
      date: "اليوم",
      title: "مشاريع الطاقة تفتح أفقاً جديداً",
      sub: "ما الذي يتغير في المدن حين تصبح الطاقة أنظف؟",
      meta: "ARAB NEWS · ٤ د قراءة",
      related: [
        { idx: "٠٢", title: "محطات شمسية تدعم نمو الصناعات", meta: "طاقة · ٥ دقائق" },
        { idx: "٠٣", title: "مبادرات جديدة لخفض الانبعاثات", meta: "مناخ · ٣ دقائق" },
      ],
    },
    {
      eyebrow: "مجتمع",
      date: "١١ نوفمبر ٢٠٢٦",
      title: "النقل الذكي يعيد رسم المدينة",
      sub: "رحلات أقصر، ومدن أقرب إلى ناسها.",
      meta: "SPA · ٣ د قراءة",
      related: [
        { idx: "٠٢", title: "مسارات جديدة تربط الأحياء بعضها ببعض", meta: "مدن · ٤ دقائق" },
        { idx: "٠٣", title: "تصميم حضري يقدم المشاة أولاً", meta: "حياة · ٦ دقائق" },
      ],
    },
  ],
  en: [
    {
      eyebrow: "NEWS",
      date: "Nov 12, 2026",
      title: "Saudi Arabia signs landmark tech accord",
      sub: "Curated reading from trusted sources, in three minutes.",
      meta: "REUTERS · 3 min read",
      related: [
        { idx: "02", title: "Riyadh unveils new innovation package", meta: "Economy · 4 min" },
        { idx: "03", title: "Renewable energy projects expand across regions", meta: "Energy · 6 min" },
      ],
    },
    {
      eyebrow: "ENERGY",
      date: "Today",
      title: "Clean energy projects open a new horizon",
      sub: "What changes in cities when power gets cleaner?",
      meta: "ARAB NEWS · 4 min read",
      related: [
        { idx: "02", title: "Solar plants accelerate industrial growth", meta: "Power · 5 min" },
        { idx: "03", title: "New initiatives cut urban emissions", meta: "Climate · 3 min" },
      ],
    },
    {
      eyebrow: "SOCIETY",
      date: "Nov 11, 2026",
      title: "Smart transit reshapes the modern city",
      sub: "Shorter commutes, and neighborhoods built for people.",
      meta: "SPA · 3 min read",
      related: [
        { idx: "02", title: "New corridors link districts seamlessly", meta: "Cities · 4 min" },
        { idx: "03", title: "Urban design puts pedestrians first", meta: "Living · 6 min" },
      ],
    },
  ],
} as const;

const CHAPTERS = {
  ar: [
    {
      num: "الفصل ٠١",
      time: "١١:٢٤",
      range: "٠٤:١٠ — ١٥:٣٤",
      title: "كيف تصنعنا الأمكنة؟",
      quote: "«المدينة التي تمشي فيها كل صباح تعيد ترتيب أفكارك دون أن تلاحظ.»",
      source: "مِداد · من الحلقة نفسها",
    },
    {
      num: "الفصل ٠٢",
      time: "٠٩:٤٨",
      range: "٢٨:١٥ — ٣٨:٠٣",
      title: "حين تتغير المدينة",
      quote: "«التحول العمراني ليس حجراً فقط، بل إيقاع جديد للقاء الناس.»",
      source: "مِداد · من الحلقة نفسها",
    },
    {
      num: "الفصل ٠٣",
      time: "١٢:١٧",
      range: "٥٢:٤٠ — ٠١:٠٤:٥٧",
      title: "ما يبقى من الطريق",
      quote: "«ننسى التفاصيل السريعة، لكننا نحفظ الصوت الذي رافقنا في الطريق.»",
      source: "مِداد · من الحلقة نفسها",
    },
  ],
  en: [
    {
      num: "CHAPTER 01",
      time: "11:24",
      range: "04:10 — 15:34",
      title: "How places shape who we become",
      quote: "“The neighborhood you walk every morning quietly rearranges how you think.”",
      source: "Midad · From the same episode",
    },
    {
      num: "CHAPTER 02",
      time: "09:48",
      range: "28:15 — 38:03",
      title: "When a city transforms overnight",
      quote: "“Urban change isn't just concrete—it's a new rhythm for how people meet.”",
      source: "Midad · From the same episode",
    },
    {
      num: "CHAPTER 03",
      time: "12:17",
      range: "52:40 — 1:04:57",
      title: "What stays with us from the road",
      quote: "“We forget the rush, but we remember the voice that kept us company.”",
      source: "Midad · From the same episode",
    },
  ],
} as const;

const WAVE_BARS = [35, 65, 90, 50, 80, 100, 55, 75, 45, 85, 60, 40, 72, 95, 58, 82, 48, 68];
const SLIDE_HEIGHT = 524;

export default function WahbShowcase({
  isRTL,
  onSwitchToSilah,
  interestBar,
  onAtmosphereChange,
}: WahbShowcaseProps) {
  const lang = isRTL ? "ar" : "en";
  const [phoneView, setPhoneView] = useState<"pods" | "news">("pods");
  const [cardIdx, setCardIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  useEffect(() => {
    onAtmosphereChange?.({ mode: phoneView, cardIndex: cardIdx, isPlaying });
  }, [phoneView, cardIdx, isPlaying, onAtmosphereChange]);
  const [playTick, setPlayTick] = useState(0);
  const [savedCards, setSavedCards] = useState<Record<string, boolean>>({});
  const [phoneToast, setPhoneToast] = useState<string | null>(null);
  const [newsClustered, setNewsClustered] = useState(true);
  const [activeChapter, setActiveChapter] = useState(0);
  const [consoleZoomOpen, setConsoleZoomOpen] = useState(false);

  // Real vertical swipe physics + guided auto-swipe demo state
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [autoSwipe, setAutoSwipe] = useState(true);
  const [isPhoneHovered, setIsPhoneHovered] = useState(false);
  const [demoPhase, setDemoPhase] = useState<"idle" | "touch" | "pull">("idle");
  const [demoPullY, setDemoPullY] = useState(0);
  const pointerStartYRef = useRef<number | null>(null);
  const pointerMovedRef = useRef(false);
  const lastWheelTsRef = useRef(0);

  const podCards = PODS_CARDS[lang];
  const newsCards = NEWS_CARDS[lang];
  const chapters = CHAPTERS[lang];
  const currentChapter = chapters[activeChapter] ?? chapters[0];
  const cardKey = `${phoneView}-${cardIdx}`;
  const isSaved = Boolean(savedCards[cardKey]);

  // Live karaoke & progress ticker while playing in Pods mode
  useEffect(() => {
    if (!isPlaying || phoneView !== "pods") return;
    const id = window.setInterval(() => {
      setPlayTick((t) => (t + 1) % 12);
    }, 1500);
    return () => window.clearInterval(id);
  }, [isPlaying, phoneView]);

  // Guided vertical thumb-swipe demo loop (pauses on hover, drag, or manual toggle)
  useEffect(() => {
    if (!autoSwipe || isPhoneHovered || isDragging) {
      setDemoPhase("idle");
      setDemoPullY(0);
      return;
    }
    const timers: number[] = [];
    const runSwipeCycle = () => {
      setDemoPhase("touch");
      setDemoPullY(0);
      timers.push(
        window.setTimeout(() => {
          setDemoPhase("pull");
          setDemoPullY(-74);
        }, 160)
      );
      timers.push(
        window.setTimeout(() => {
          setDemoPhase("idle");
          setDemoPullY(0);
          setCardIdx((i) => (i + 1) % 3);
          setPlayTick(0);
        }, 620)
      );
    };

    const firstRun = window.setTimeout(runSwipeCycle, 1900);
    const intervalId = window.setInterval(runSwipeCycle, 4200);
    timers.push(firstRun);
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      window.clearInterval(intervalId);
    };
  }, [autoSwipe, isPhoneHovered, isDragging, phoneView]);

  // Auto-dismiss mini toast inside iPhone
  useEffect(() => {
    if (!phoneToast) return;
    const id = window.setTimeout(() => setPhoneToast(null), 1800);
    return () => window.clearTimeout(id);
  }, [phoneToast]);

  // Close Platform Console lightbox on Escape
  useEffect(() => {
    if (!consoleZoomOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setConsoleZoomOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [consoleZoomOpen]);

  const handleViewChange = (next: "pods" | "news") => {
    setPhoneView(next);
    setCardIdx(0);
    setPlayTick(0);
    setDragY(0);
  };

  const handleStepCard = (dir: 1 | -1, fromUser = true) => {
    if (fromUser) setAutoSwipe(false);
    setCardIdx((i) => (i + dir + 3) % 3);
    setPlayTick(0);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest("button")) return;
    pointerStartYRef.current = e.clientY;
    pointerMovedRef.current = false;
    setIsDragging(true);
    setAutoSwipe(false);
    setDemoPhase("idle");
    setDemoPullY(0);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || pointerStartYRef.current === null) return;
    const rawDelta = e.clientY - pointerStartYRef.current;
    if (Math.abs(rawDelta) > 6) pointerMovedRef.current = true;
    // Rubber-band resistance when dragging past bounds
    const atTopEdge = cardIdx === 0 && rawDelta > 0;
    const atBottomEdge = cardIdx === 2 && rawDelta < 0;
    const damped = atTopEdge || atBottomEdge ? rawDelta * 0.28 : rawDelta;
    setDragY(Math.max(-180, Math.min(180, damped)));
  };

  const finishDrag = () => {
    if (!isDragging) return;
    if (dragY < -52) {
      setCardIdx((i) => (i + 1) % 3);
      setPlayTick(0);
    } else if (dragY > 52) {
      setCardIdx((i) => (i + 2) % 3);
      setPlayTick(0);
    }
    setDragY(0);
    setIsDragging(false);
    pointerStartYRef.current = null;
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (Math.abs(e.deltaY) < 20) return;
    const now = Date.now();
    if (now - lastWheelTsRef.current < 480) return;
    lastWheelTsRef.current = now;
    setAutoSwipe(false);
    if (e.deltaY > 0) {
      setCardIdx((i) => (i + 1) % 3);
    } else {
      setCardIdx((i) => (i + 2) % 3);
    }
    setPlayTick(0);
  };

  const triggerSave = () => {
    const nextSaved = !isSaved;
    setSavedCards((prev) => ({ ...prev, [cardKey]: nextSaved }));
    setPhoneToast(
      nextSaved
        ? isRTL
          ? "تم الحفظ في مكتبتك"
          : "Saved to your library"
        : isRTL
          ? "أزيل من المحفوظات"
          : "Removed from saved"
    );
  };

  const triggerShare = () => {
    setPhoneToast(isRTL ? "تم نسخ رابط المقطع" : "Clip link copied");
  };

  const copy = isRTL
    ? {
        pill: "منصة صوت وأخبار · ٢٠٢٦",
        titleLine1: "تجربة تقليب للصوتيات",
        titleAccent: "والموجزات الإخبارية.",
        sub: "خلاصة يومية من البودكاست والأخبار القصيرة، مختارة بعناية للأذن العربية؛ تقرؤها كما تسمعها، وتحفظها كما تروى. كل المحتوى في مكان واحد، بتقليب عمودي سلس وبلا ضوضاء.",
        ctaPrimary: "زيارة وهب",
        tabPods: "سمعيات",
        tabNews: "الأخبار",
        liveLabel: "نص حي متزامن",
        pausedLabel: "متوقف مؤقتاً",
        annotsPods: ["نص حي متزامن", "تشغيل خلفي مستمر", "تقليب عمودي فوري"],
        annotsNews: ["تغطيات مجمعة", "قراءة في ٣ دقائق", "سياق كامل في شريحة واحدة"],
        methodEyebrow: "من المصدر إلى المعنى",
        methodLead: "فصول تستحق الإصغاء، وقصص تستحق الفهم — في خلاصة واحدة تتنقل بينها بالتقليب.",
        podsFlowTag: "٠١ — PODS · خلاصة صوتية",
        podsFlowTitle: "من الحلقة إلى ما يستحق الإصغاء.",
        podsFlowDesc: "تجربة صوتية في المقام الأول، تقدم مقاطع وفصولاً تعمل فور ظهورها، مع نص متزامن وتقليب عمودي سلس.",
        podsSourceLabel: "المصدر",
        podsSourceTitle: "حلقة كاملة · ٤١:٠٧",
        podsConnector: "يستخلص",
        podsOutputLabel: "سمعيات",
        podsOutputTitle: "فصل مركز · ٠٨:٣٢",
        newsFlowTag: "٠٢ — NEWS · خلاصة إخبارية",
        newsFlowTitle: "من العناوين إلى القصة.",
        newsFlowDesc: "نجمع التغطيات المتصلة والعناوين ذات الصلة في شريحة واحدة، لتقرأ الحدث ضمن سياقه.",
        newsToggleNoise: "اعرض العناوين المتفرقة",
        newsToggleSignal: "اجمعها في شريحة وهب",
        newsSources: ["زاوية أولى · عاجل", "تفاصيل جديدة · تحديث", "خلفية وسياق · تحليل"],
        newsOutputLabel: "بطاقة خبرية متكاملة",
        newsOutputTitle: "قصة رئيسية + تغطيات مرتبطة في ٣ دقائق",
        actions: ["استمع", "اقرأ", "احفظ", "شارك"],
        chaptersEyebrow: "الحلقات الطويلة · محرك التجزئة الذكي",
        chaptersTitle: "لا يلزم أن تبدأ من أول الحلقة.",
        chaptersSub:
          "حين تطول الحلقة، لا يلزم أن تستمع إليها كلها دفعةً واحدة. اختر أي فصل لترى موضعه في مسار الحلقة وتقرأ مقتطفه فوراً.",
        parentShow: "مِداد · بودكاست",
        parentTitle: "أصوات لا تمر عابرة",
        parentMeta: "حلقة كاملة · ١:١٤:٣٠",
        chaptersCaption: "اختر فصلاً لتحديد موقعه داخل الخط الزمني",
        motto: "لكل مقطع امتداده، ولكل خبر سياقه.",
        consoleEyebrow: "٠٤ — واجهة إدارة المنصة · PLATFORM CONSOLE",
        consoleTitle: "غرفة القيادة التي تدير وهب خلف الكواليس.",
        consoleSub:
          "لوحة تحكم موحدة تضبط كل تفاصيل التجربة الهادئة للمستمع — من جلب المصادر والتفريغ الصوتي العربي، إلى متابعة المعالجة وضمان جاهزية النشر اليومي.",
        consoleZoomHint: "تكبير الواجهة",
        consoleClose: "إغلاق",
        consoleImgAlt: "واجهة لوحة إدارة منصة وهب",
        consoleHighlights: [
          {
            title: "تحكم موحد بالمصادر والوسائط",
            desc: "تنظيم الحلقات والقنوات العربية ومتابعة حالة كل مقطع من شاشة واحدة.",
          },
          {
            title: "تفريغ عربي آلي وضبط جودة",
            desc: "تحويل الصوت إلى نصوص متزامنة وفصول مكتملة قبل وصولها إلى الخلاصة.",
          },
          {
            title: "إشراف فوري على خط النشر",
            desc: "رؤية واضحة للمعالجة الحية والجاهزية لضمان تدفق يومي بلا انقطاع.",
          },
        ],
        stackLabel: "البنية التقنية (معالجة مسبقة بالذكاء الاصطناعي)",
        stack: ["Expo / React Native", "Next.js 16", "Go", "FastAPI", "Qwen3 Arabic AI", "TanStack Start"],
        switchPrompt: "المنتج التالي",
        switchCta: "استكشف منصة عِماد (C4I)",
      }
    : {
        pill: "ARABIC AUDIO & NEWS · 2026",
        titleLine1: "A swipe-first app",
        titleAccent: "for Arabic audio & news briefs.",
        sub: "A daily vertical stream of Arabic podcasts and curated news—crafted for listening and reading alike, in one calm feed without the clutter.",
        ctaPrimary: "Visit Wahb",
        tabPods: "Pods",
        tabNews: "News",
        liveLabel: "LIVE TRANSCRIPT",
        pausedLabel: "PAUSED",
        annotsPods: ["Synced Karaoke Transcript", "Continuous Playback", "Vertical Swipe Feed"],
        annotsNews: ["Multi-Source Clustering", "3-Minute Reads", "Full Context in One Slide"],
        methodEyebrow: "FROM SOURCE TO MEANING",
        methodLead: "Chapters worth hearing, and stories worth understanding—discovered in one swipeable feed.",
        podsFlowTag: "01 — PODS · AUDIO FEED",
        podsFlowTitle: "From long episodes to what matters.",
        podsFlowDesc: "Audio-first discovery in instant, bite-sized chapters with live karaoke transcripts.",
        podsSourceLabel: "SOURCE",
        podsSourceTitle: "Full Episode · 41:07",
        podsConnector: "distills",
        podsOutputLabel: "PODS",
        podsOutputTitle: "Instant Chapter · 08:32",
        newsFlowTag: "02 — NEWS · STORY SLIDES",
        newsFlowTitle: "From scattered headlines to the story.",
        newsFlowDesc: "Related coverage and perspectives clustered into one calm slide so you read the event in context.",
        newsToggleNoise: "Show scattered headlines",
        newsToggleSignal: "Collapse into Wahb slide",
        newsSources: ["Breaking angle · Alert", "Latest details · Update", "Background & context · Analysis"],
        newsOutputLabel: "ONE STORY SLIDE",
        newsOutputTitle: "Lead Story + Related Coverage in 3 min",
        actions: ["Listen", "Read", "Save", "Share"],
        chaptersEyebrow: "LONG-FORM · MEDIA ATOMIZATION ENGINE",
        chaptersTitle: "You don't have to start at minute zero.",
        chaptersSub:
          "When a podcast runs over an hour, Wahb transcribes it with timestamps and surfaces self-contained chapters. Click any chapter to see its exact slice on the full episode timeline.",
        parentShow: "MIDAD · PODCAST",
        parentTitle: "Voices That Stay With You",
        parentMeta: "Full episode · 1:14:30",
        chaptersCaption: "Select a chapter to highlight its exact slice in the episode",
        motto: "Every clip has its depth. Every headline has its context.",
        consoleEyebrow: "04 — PLATFORM CONSOLE · OPERATIONS INTERFACE",
        consoleTitle: "The command center running Wahb behind the scenes.",
        consoleSub:
          "One unified operations workspace powering the calm listener experience—coordinating Arabic sources, automated speech-to-text, media processing, and daily feed readiness.",
        consoleZoomHint: "Expand interface",
        consoleClose: "Close",
        consoleImgAlt: "Wahb Platform Console operations interface",
        consoleHighlights: [
          {
            title: "Unified Source & Media Control",
            desc: "Track Arabic shows, episodes, and media assets end-to-end from a single workspace.",
          },
          {
            title: "Automated Arabic Transcription",
            desc: "Turn raw audio into synced transcripts and clean chapters before they reach listeners.",
          },
          {
            title: "Live Pipeline Oversight",
            desc: "Monitor processing health and publishing readiness to keep the daily feed effortless.",
          },
        ],
        stackLabel: "CORE ARCHITECTURE (WRITE-TIME ARABIC AI)",
        stack: ["Expo / React Native", "Next.js 16", "Go", "FastAPI", "Qwen3 Arabic AI", "TanStack Start"],
        switchPrompt: "NEXT PRODUCT",
        switchCta: "Explore EMAD C4I",
      };

  const annots = phoneView === "pods" ? copy.annotsPods : copy.annotsNews;

  return (
    <div
      className="mx-auto max-w-[1200px] px-5 pt-20 pb-14 text-[#FDF4E3] md:px-10 md:pt-24 md:pb-20"
      style={{
        fontFamily: isRTL
          ? 'var(--font-somar), "Geeza Pro", "SF Arabic", sans-serif'
          : "var(--font-inter), system-ui, sans-serif",
      }}
    >
      {/* ── 01 HERO SPREAD (SALEHSPACE TEAL CANVAS + AUTHENTIC IPHONE PRO STAGE) ── */}
      <section className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-8">
        {/* Left / Start Copy */}
        <div className="lg:col-span-6">
          <div className="mb-5 flex items-center gap-3">
            <img
              src="/brands/wahb_mark_transparent_dark.png"
              alt="Wahb"
              className="h-9 w-auto object-contain"
            />
            <span className="h-4 w-px bg-[#FDF4E3]/25" aria-hidden="true" />
            <span className="inline-flex items-center gap-2 rounded-full border border-[#e63946]/55 bg-[#141414]/75 px-3 py-1 text-[11px] font-semibold tracking-wider text-[#FDF4E3]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#e63946]" />
              {copy.pill}
            </span>
          </div>

          <h1
            className="mb-5 text-4xl font-bold leading-[1.12] tracking-tight text-[#FDF4E3] sm:text-5xl lg:text-[54px]"
            style={{
              fontFamily: isRTL
                ? 'var(--font-somar), "Geeza Pro", sans-serif'
                : "var(--font-playfair), Georgia, serif",
            }}
          >
            <span className="block">{copy.titleLine1}</span>
            <span className="mt-1 inline bg-[linear-gradient(transparent_68%,rgba(230,57,70,0.75)_68%,rgba(230,57,70,0.75)_94%,transparent_94%)] box-decoration-clone px-0.5 text-[#FDF4E3]">
              {copy.titleAccent}
            </span>
          </h1>

          <p className="mb-7 max-w-[50ch] text-base leading-relaxed text-[#FDF4E3]/82 md:text-[17px]">
            {copy.sub}
          </p>

          {/* CTAs */}
          <div className="mb-7 flex flex-wrap items-center gap-3">
            <a
              href="https://wahb.salehspace.dev"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg bg-[#e63946] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_10px_28px_rgba(230,57,70,0.4)] transition-all hover:-translate-y-0.5 hover:bg-[#c1121f]"
            >
              <span>{copy.ctaPrimary}</span>
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>

          {/* 4 Interactive Action Pills Wired Directly to the iPhone Preview */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setPhoneView("pods");
                setIsPlaying(true);
              }}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all ${
                phoneView === "pods" && isPlaying
                  ? "border-[#e63946] bg-[#e63946]/25 text-white"
                  : "border-[#FDF4E3]/18 bg-[#054A47]/55 text-[#FDF4E3]/85 hover:border-[#FDF4E3]/40"
              }`}
            >
              <Play className="h-3.5 w-3.5 text-[#e63946] fill-current" />
              <span>{copy.actions[0]}</span>
            </button>
            <button
              type="button"
              onClick={() => handleViewChange("news")}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all ${
                phoneView === "news"
                  ? "border-[#FDF4E3] bg-[#FDF4E3] text-[#141414]"
                  : "border-[#FDF4E3]/18 bg-[#054A47]/55 text-[#FDF4E3]/85 hover:border-[#FDF4E3]/40"
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>{copy.actions[1]}</span>
            </button>
            <button
              type="button"
              onClick={triggerSave}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all ${
                isSaved
                  ? "border-[#40E0D0] bg-[#40E0D0]/20 text-white"
                  : "border-[#FDF4E3]/18 bg-[#054A47]/55 text-[#FDF4E3]/85 hover:border-[#FDF4E3]/40"
              }`}
            >
              <Bookmark className={`h-3.5 w-3.5 ${isSaved ? "fill-current text-[#40E0D0]" : ""}`} />
              <span>{copy.actions[2]}</span>
            </button>
            <button
              type="button"
              onClick={triggerShare}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#FDF4E3]/18 bg-[#054A47]/55 px-3 py-1.5 text-xs font-semibold text-[#FDF4E3]/85 transition-all hover:border-[#FDF4E3]/40"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>{copy.actions[3]}</span>
            </button>
          </div>

          {interestBar}
        </div>

        {/* Right / End: Authentic iPhone Pro Sized Interactive Stage (9:19.5 proportions) */}
        <div className="lg:col-span-6 flex flex-col items-center">
          {/* Pods / News Mode Switcher */}
          <div className="mb-4 inline-flex rounded-full border border-white/15 bg-[#141414]/90 p-1 shadow-lg">
            <button
              type="button"
              onClick={() => handleViewChange("pods")}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                phoneView === "pods"
                  ? "bg-[#e63946] text-white"
                  : "text-[#f8f5f2]/65 hover:text-[#f8f5f2]"
              }`}
            >
              <Headphones className="h-3.5 w-3.5" />
              <span>{copy.tabPods}</span>
              <span className="font-mono text-[10px] opacity-75">PODS</span>
            </button>
            <button
              type="button"
              onClick={() => handleViewChange("news")}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                phoneView === "news"
                  ? "bg-[#f8f5f2] text-[#1a1a1a]"
                  : "text-[#f8f5f2]/65 hover:text-[#f8f5f2]"
              }`}
            >
              <Newspaper className="h-3.5 w-3.5" />
              <span>{copy.tabNews}</span>
              <span className="font-mono text-[10px] opacity-75">NEWS</span>
            </button>
          </div>

          {/* iPhone Stage with Real Vertical Swipe Track, Drag/Wheel Physics & Guided Thumb Demo */}
          <div
            className="relative flex items-center justify-center gap-3"
            onMouseEnter={() => setIsPhoneHovered(true)}
            onMouseLeave={() => setIsPhoneHovered(false)}
          >
            {/* Layered Vertical Deck Silhouettes behind iPhone */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-3 h-[560px] w-[262px] rounded-[42px] border border-white/12 bg-[#141414]/65 shadow-xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-5.5 h-[552px] w-[240px] rounded-[38px] border border-white/8 bg-[#141414]/38"
            />

            {/* iPhone 15/16 Pro Shell (282px × 580px ≈ 9:19.5 true iPhone ratio) */}
            <div className="relative z-10 w-[282px] rounded-[46px] border-[3px] border-[#3a3a3d] bg-[#0b0b0c] p-[9px] shadow-[0_34px_80px_rgba(0,0,0,0.52),inset_0_0_0_1px_rgba(255,255,255,0.12)]">
              {/* Hardware Side Buttons */}
              <span
                aria-hidden="true"
                className="absolute -start-[5px] top-28 h-10 w-[3px] rounded-s-sm bg-[#3a3a3d]"
              />
              <span
                aria-hidden="true"
                className="absolute -start-[5px] top-42 h-10 w-[3px] rounded-s-sm bg-[#3a3a3d]"
              />
              <span
                aria-hidden="true"
                className="absolute -end-[5px] top-36 h-14 w-[3px] rounded-e-sm bg-[#3a3a3d]"
              />

              {/* Inner iPhone Screen */}
              <div className="relative h-[562px] w-full overflow-hidden rounded-[37px] bg-[#0e0e0f]">
                {/* Dynamic Island + iOS Status Bar */}
                <div
                  className={`relative z-30 flex items-center justify-between px-5 pt-2.5 pb-1.5 text-[10px] font-semibold ${
                    phoneView === "news" ? "bg-[#f8f5f2] text-[#1a1a1a]" : "bg-[#141011] text-white/90"
                  }`}
                >
                  <span className="font-mono">9:41</span>
                  <div className="flex h-[20px] w-[76px] items-center justify-end rounded-full bg-black px-2">
                    <span
                      className={`h-1.5 w-1.5 rounded-full transition-colors ${
                        phoneView === "pods" && isPlaying
                          ? "animate-pulse bg-[#e63946]"
                          : "bg-white/25"
                      }`}
                    />
                  </div>
                  <div className="flex items-center gap-1">
                    <Wifi className="h-3 w-3" />
                    <span className="inline-block h-2.5 w-4 rounded-[3px] border border-current p-[1px]">
                      <span className="block h-full w-3/4 rounded-[1px] bg-current" />
                    </span>
                  </div>
                </div>

                {/* Micro-Toast Notification inside iPhone */}
                {phoneToast && (
                  <div className="absolute inset-x-4 top-12 z-40 flex items-center justify-center">
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-[#141414]/95 px-3 py-1 text-[10.5px] font-semibold text-white shadow-lg ring-1 ring-white/15">
                      <Check className="h-3 w-3 text-[#40E0D0]" />
                      <span>{phoneToast}</span>
                    </div>
                  </div>
                )}

                {/* Interactive Vertical Swipe Viewport (Drag, Touch, Wheel & Auto-Swipe Track) */}
                <div
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={finishDrag}
                  onPointerCancel={finishDrag}
                  onWheel={handleWheel}
                  className={`relative h-[524px] w-full select-none overflow-hidden touch-none ${
                    isDragging ? "cursor-grabbing" : "cursor-grab"
                  }`}
                >
                  {/* Stacked 3-Slide Vertical Track */}
                  <div
                    className={`flex flex-col will-change-transform ${
                      isDragging
                        ? "transition-none"
                        : demoPhase === "pull"
                          ? "transition-transform duration-[440ms] ease-[cubic-bezier(0.32,0.72,0,1)]"
                          : "transition-transform duration-[620ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
                    }`}
                    style={{
                      transform: `translate3d(0, ${-cardIdx * SLIDE_HEIGHT + dragY + demoPullY}px, 0)`,
                    }}
                  >
                    {phoneView === "pods"
                      ? podCards.map((slide, sIdx) => {
                          const isCurrentSlide = sIdx === cardIdx;
                          const slideActiveLine = isCurrentSlide
                            ? playTick % slide.transcript.length
                            : 0;
                          const slideProgress = isCurrentSlide
                            ? Math.min(96, slide.baseProgress + playTick * 2.5)
                            : slide.baseProgress;
                          const slideSaved = Boolean(savedCards[`pods-${sIdx}`]);
                          const nextSlide = podCards[(sIdx + 1) % podCards.length];

                          return (
                            <div
                              key={slide.title}
                              className="flex h-[524px] shrink-0 flex-col justify-between px-4 pt-2 pb-6 text-[#f8f5f2]"
                              style={{ backgroundImage: slide.bg }}
                            >
                              {/* In-App Top Tabs */}
                              <div className="flex items-center justify-center gap-4 text-[11px]">
                                <span className="text-white/45">{isRTL ? "المحفوظات" : "Saved"}</span>
                                <button
                                  type="button"
                                  onClick={() => handleViewChange("news")}
                                  className="cursor-pointer text-white/45 hover:text-white"
                                >
                                  {isRTL ? "الأخبار" : "News"}
                                </button>
                                <span className="border-b-2 border-[#e63946] pb-0.5 font-semibold text-white">
                                  {isRTL ? "سمعيات" : "Pods"}
                                </span>
                              </div>

                              {/* Show Header + Playable Karaoke Transcript */}
                              <div className="my-auto space-y-3">
                                <div className="text-center">
                                  <div className="mb-1.5 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/40 px-2.5 py-0.5 text-[10px] font-semibold text-[#FDF4E3]">
                                    <span
                                      className={`h-1.5 w-1.5 rounded-full ${
                                        isPlaying && isCurrentSlide
                                          ? "animate-pulse bg-[#e63946]"
                                          : "bg-white/40"
                                      }`}
                                    />
                                    <span>{slide.show}</span>
                                  </div>
                                  <h3 className="text-[15px] font-bold leading-snug text-white">
                                    {slide.title}
                                  </h3>
                                  <div className="mt-1 text-[10px] text-white/55">{slide.meta}</div>
                                </div>

                                {/* Live Synced Transcript Box */}
                                <div className="rounded-2xl border border-white/12 bg-black/35 p-3 backdrop-blur-sm">
                                  <div className="mb-2 flex items-center justify-between text-[9px] font-bold tracking-wider uppercase">
                                    <span className="text-[#ff858d]">
                                      {isPlaying ? copy.liveLabel : copy.pausedLabel}
                                    </span>
                                    <span className="flex h-3 items-end gap-0.5" aria-hidden="true">
                                      {[45, 90, 65, 100, 55].map((h, i) => (
                                        <span
                                          key={i}
                                          className="w-[2px] rounded-full bg-[#e63946] transition-all duration-300"
                                          style={{
                                            height:
                                              isPlaying && isCurrentSlide
                                                ? `${((h + playTick * 23 + i * 17) % 75) + 25}%`
                                                : "28%",
                                          }}
                                        />
                                      ))}
                                    </span>
                                  </div>
                                  <div className="space-y-1.5 text-start">
                                    {slide.transcript.map((line, idx) => {
                                      const isCurrent = idx === slideActiveLine;
                                      return (
                                        <p
                                          key={line}
                                          className={`text-[11px] leading-relaxed transition-all duration-300 ${
                                            isCurrent
                                              ? "font-semibold text-white"
                                              : "text-white/38"
                                          }`}
                                        >
                                          {line}
                                        </p>
                                      );
                                    })}
                                  </div>
                                </div>

                                {/* Play / Pause + Quick Save */}
                                <div className="flex items-center justify-center gap-4">
                                  <button
                                    type="button"
                                    onClick={triggerSave}
                                    aria-label="Save episode"
                                    className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition-colors ${
                                      slideSaved
                                        ? "border-[#40E0D0] bg-[#40E0D0]/20 text-[#40E0D0]"
                                        : "border-white/15 bg-white/5 text-white/75 hover:bg-white/10"
                                    }`}
                                  >
                                    <Bookmark
                                      className={`h-3.5 w-3.5 ${slideSaved ? "fill-current" : ""}`}
                                    />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setIsPlaying((p) => !p)}
                                    aria-label={isPlaying ? "Pause preview" : "Play preview"}
                                    className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-[#e63946] text-white shadow-[0_8px_24px_rgba(230,57,70,0.45)] transition-transform hover:scale-105"
                                  >
                                    {isPlaying ? (
                                      <Pause className="h-4 w-4 fill-current" />
                                    ) : (
                                      <Play className="h-4 w-4 fill-current" />
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={triggerShare}
                                    aria-label="Share episode"
                                    className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/5 text-white/75 transition-colors hover:bg-white/10"
                                  >
                                    <Share2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>

                              {/* Bottom Scrubber + Tactile Next-Slide Peek Strip */}
                              <div className="space-y-2 border-t border-white/12 pt-2.5">
                                <div className="flex items-center justify-between gap-1.5">
                                  <div className="flex items-center gap-1.5">
                                    <span className="rounded border border-white/20 px-1.5 py-0.5 text-[9px] text-white/80">
                                      {slide.network}
                                    </span>
                                    <span className="rounded bg-[#e63946]/25 px-1.5 py-0.5 text-[9px] font-semibold text-[#ff9aa2]">
                                      {slide.badge}
                                    </span>
                                  </div>
                                  <span className="font-mono text-[9.5px] text-white/50">
                                    {sIdx + 1} / 3
                                  </span>
                                </div>
                                <div className="h-1 w-full overflow-hidden rounded-full bg-white/15">
                                  <div
                                    className="h-full bg-[#e63946] transition-all duration-700"
                                    style={{ width: `${slideProgress}%` }}
                                  />
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleStepCard(1)}
                                  className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-white/12 bg-white/[0.06] px-2.5 py-1.5 text-[9.5px] text-white/75 transition-colors hover:border-[#e63946]/60 hover:bg-white/[0.11] hover:text-white"
                                >
                                  <span className="truncate">
                                    {isRTL ? "اسحب للأعلى · التالي: " : "Swipe up · Next: "}
                                    <strong className="text-white">{nextSlide.show}</strong>
                                  </span>
                                  <ChevronsUp className="h-3.5 w-3.5 shrink-0 animate-bounce text-[#ff858d]" />
                                </button>
                              </div>
                            </div>
                          );
                        })
                      : newsCards.map((slide, sIdx) => {
                          const slideSaved = Boolean(savedCards[`news-${sIdx}`]);
                          const nextSlide = newsCards[(sIdx + 1) % newsCards.length];

                          return (
                            <div
                              key={slide.title}
                              className="flex h-[524px] shrink-0 flex-col justify-between bg-[#f8f5f2] px-4 pt-2 pb-6 text-[#1a1a1a]"
                            >
                              <div className="flex items-center justify-between border-b border-[#1a1a1a]/15 pb-2 text-[10.5px]">
                                <span className="font-bold text-[#1a1a1a]">وَهْب</span>
                                <span className="text-[9.5px] text-[#666666]">{slide.date}</span>
                                <span className="font-bold text-[#e63946]">{slide.eyebrow}</span>
                              </div>

                              <div className="my-1.5">
                                <div className="mb-1.5 h-0.5 w-8 bg-[#e63946]" />
                                <h3 className="mb-1 text-[16.5px] font-bold leading-snug text-[#1a1a1a]">
                                  {slide.title}
                                </h3>
                                <p className="text-[11px] leading-relaxed text-[#4a4a4a]">
                                  {slide.sub}
                                </p>
                              </div>

                              {/* Editorial Geometric Art Band */}
                              <div className="relative h-20 overflow-hidden rounded-lg border border-[#1a1a1a]/20 bg-gradient-to-br from-[#eae7e3] via-[#f8f5f2] to-[#e63946]/15 p-2.5">
                                <div className="absolute -bottom-6 end-4 h-16 w-16 rounded-full border-2 border-[#1a1a1a]/20" />
                                <div className="absolute top-2.5 end-10 h-5 w-5 rounded-full bg-[#e63946]" />
                                <span className="inline-block rounded-[3px] bg-[#1a1a1a] px-2 py-0.5 font-mono text-[9px] font-semibold text-[#f8f5f2]">
                                  {slide.meta}
                                </span>
                              </div>

                              {/* Numbered Related Stories */}
                              <div className="space-y-1.5">
                                {slide.related.map((rel) => (
                                  <div
                                    key={rel.idx}
                                    className="flex items-start gap-2.5 rounded-lg border border-[#1a1a1a]/15 bg-white/85 p-2"
                                  >
                                    <span className="font-mono text-xs font-bold text-[#e63946]">
                                      {rel.idx}
                                    </span>
                                    <div className="min-w-0">
                                      <div className="truncate text-[11px] font-bold text-[#1a1a1a]">
                                        {rel.title}
                                      </div>
                                      <div className="text-[9.5px] text-[#666666]">{rel.meta}</div>
                                    </div>
                                  </div>
                                ))}
                              </div>

                              <div className="space-y-2 border-t border-[#1a1a1a]/12 pt-2">
                                <div className="flex items-center justify-between text-[10px] text-[#666666]">
                                  <button
                                    type="button"
                                    onClick={triggerSave}
                                    className="inline-flex cursor-pointer items-center gap-1 font-semibold hover:text-[#1a1a1a]"
                                  >
                                    <Bookmark
                                      className={`h-3 w-3 ${slideSaved ? "fill-current text-[#e63946]" : ""}`}
                                    />
                                    <span>{copy.actions[2]}</span>
                                  </button>
                                  <span className="font-mono">{sIdx + 1} / 3</span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleStepCard(1)}
                                  className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-[#1a1a1a]/15 bg-white px-2.5 py-1.5 text-[9.5px] text-[#4a4a4a] transition-colors hover:border-[#e63946] hover:text-[#1a1a1a]"
                                >
                                  <span className="truncate">
                                    {isRTL ? "اسحب للأعلى · التالي: " : "Swipe up · Next: "}
                                    <strong className="text-[#1a1a1a]">{nextSlide.eyebrow}</strong>
                                  </span>
                                  <ChevronsUp className="h-3.5 w-3.5 shrink-0 animate-bounce text-[#e63946]" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                  </div>

                  {/* Animated Guided Thumb-Swipe Touch Indicator */}
                  {demoPhase !== "idle" && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-20 z-30 flex flex-col items-center"
                    >
                      <div
                        className="relative flex flex-col items-center transition-all duration-[420ms] ease-[cubic-bezier(0.32,0.72,0,1)]"
                        style={{
                          transform: `translate3d(0, ${demoPhase === "pull" ? -82 : 0}px, 0)`,
                          opacity: demoPhase === "pull" ? 0.95 : 0.7,
                        }}
                      >
                        <span
                          className={`flex h-9 w-9 items-center justify-center rounded-full border-2 shadow-[0_0_24px_rgba(230,57,70,0.5)] backdrop-blur-xs ${
                            phoneView === "news"
                              ? "border-[#e63946] bg-[#e63946]/20 text-[#e63946]"
                              : "border-white/85 bg-white/20 text-white"
                          }`}
                        >
                          <Hand className="h-4 w-4" />
                        </span>
                        <span
                          className={`mt-1 w-0.5 rounded-full transition-all duration-[420ms] ${
                            demoPhase === "pull" ? "h-14 opacity-80" : "h-0 opacity-0"
                          } ${
                            phoneView === "news"
                              ? "bg-gradient-to-b from-[#e63946] to-transparent"
                              : "bg-gradient-to-b from-white/80 to-transparent"
                          }`}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* iOS Home Indicator */}
                <div className="pointer-events-none absolute inset-x-0 bottom-1.5 z-30 flex justify-center">
                  <span
                    className={`h-1 w-24 rounded-full ${
                      phoneView === "news" ? "bg-[#1a1a1a]/25" : "bg-white/30"
                    }`}
                  />
                </div>
              </div>
            </div>

            {/* Vertical Swipe Rail next to iPhone */}
            <div className="hidden flex-col items-center gap-2 sm:flex">
              <button
                type="button"
                onClick={() => handleStepCard(-1)}
                aria-label="Previous vertical card"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#FDF4E3]/20 bg-[#054A47]/75 text-[#FDF4E3] transition-colors hover:border-[#e63946] hover:bg-[#e63946]"
              >
                <ChevronUp className="h-4 w-4" />
              </button>
              <div className="flex flex-col gap-1.5 py-1">
                {[0, 1, 2].map((idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setAutoSwipe(false);
                      setCardIdx(idx);
                      setPlayTick(0);
                    }}
                    aria-label={`Card ${idx + 1}`}
                    className={`w-1.5 cursor-pointer rounded-full transition-all ${
                      cardIdx === idx ? "h-7 bg-[#e63946]" : "h-2.5 bg-[#FDF4E3]/30 hover:bg-[#FDF4E3]/60"
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => handleStepCard(1)}
                aria-label="Next vertical card"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#FDF4E3]/20 bg-[#054A47]/75 text-[#FDF4E3] transition-colors hover:border-[#e63946] hover:bg-[#e63946]"
              >
                <ChevronDown className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Interactive Swipe Hint & Auto-Swipe Toggle */}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setAutoSwipe((v) => !v)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                autoSwipe
                  ? "border-[#e63946]/70 bg-[#e63946]/20 text-white"
                  : "border-[#FDF4E3]/20 bg-[#054A47]/65 text-[#FDF4E3]/80 hover:border-[#FDF4E3]/45"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  autoSwipe ? "animate-pulse bg-[#e63946]" : "bg-[#FDF4E3]/40"
                }`}
              />
              <span>
                {isRTL
                  ? autoSwipe
                    ? "تقليب تلقائي مفعل · اسحب للتجربة"
                    : "تشغيل التقليب التلقائي"
                  : autoSwipe
                    ? "Auto-swipe live · Drag or scroll"
                    : "Resume auto-swipe"}
              </span>
            </button>
          </div>

          {/* Floating Annotation Pills */}
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {annots.map((a) => (
              <span
                key={a}
                className="rounded-full border border-[#FDF4E3]/18 bg-[#054A47]/65 px-3 py-1 text-[11px] font-medium text-[#FDF4E3]/85"
              >
                {a}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ── 02 FROM SOURCE TO MEANING (DARK ROOM PODS + INTERACTIVE NOISE→SIGNAL NEWS) ── */}
      <section className="mt-16">
        <div className="mb-6 flex flex-col justify-between gap-3 md:flex-row md:items-end">
          <div>
            <div className="mb-1.5 text-[11px] font-bold tracking-[0.16em] uppercase text-[#FDF4E3]/70">
              {copy.methodEyebrow}
            </div>
            <p className="max-w-[56ch] text-base font-medium text-[#FDF4E3]/92">{copy.methodLead}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Card 01: PODS Flow (Dark Room Identity) */}
          <article className="flex flex-col justify-between rounded-2xl border border-white/12 bg-[#161616] p-6 text-[#f8f5f2] shadow-[0_20px_50px_rgba(0,0,0,0.28)]">
            <div>
              <div className="mb-4 text-[11px] font-bold tracking-[0.14em] uppercase text-[#ff858d]">
                {copy.podsFlowTag}
              </div>

              <div className="mb-5 grid grid-cols-1 items-center gap-2.5 sm:grid-cols-[1fr_auto_1fr]">
                <div className="rounded-lg border border-white/12 bg-[#222222] p-3.5">
                  <div className="text-[10px] text-white/50">{copy.podsSourceLabel}</div>
                  <div className="mt-0.5 text-xs font-bold">{copy.podsSourceTitle}</div>
                  <div className="mt-2.5 flex items-end gap-1 h-5" aria-hidden="true">
                    {[40, 75, 55, 95, 65, 85, 45, 90, 60, 50].map((h, i) => (
                      <span
                        key={i}
                        className="flex-1 rounded-full bg-white/30"
                        style={{ height: `${h}%` }}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-center gap-1 px-1 text-[11px] font-bold text-[#ff858d]">
                  <span>{copy.podsConnector}</span>
                  <span>{isRTL ? "←" : "→"}</span>
                </div>

                <div className="rounded-lg border border-[#e63946]/60 bg-[#e63946]/15 p-3.5">
                  <div className="text-[10px] text-[#ff858d]">{copy.podsOutputLabel}</div>
                  <div className="mt-0.5 text-xs font-bold text-white">{copy.podsOutputTitle}</div>
                  <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                    <div className="h-full w-2/3 rounded-full bg-[#e63946]" />
                  </div>
                </div>
              </div>

              <h3 className="mb-2 text-xl font-bold text-[#f8f5f2]">{copy.podsFlowTitle}</h3>
              <p className="text-sm leading-relaxed text-[#f8f5f2]/70">{copy.podsFlowDesc}</p>
            </div>
          </article>

          {/* Card 02: NEWS Flow (Interactive Noise → Signal Collapse) */}
          <article className="flex flex-col justify-between rounded-2xl border border-[#1a1a1a]/25 bg-[#f8f5f2] p-6 text-[#1a1a1a] shadow-[0_20px_50px_rgba(0,0,0,0.22)]">
            <div>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold tracking-[0.14em] uppercase text-[#e63946]">
                  {copy.newsFlowTag}
                </span>
                <button
                  type="button"
                  onClick={() => setNewsClustered((c) => !c)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#1a1a1a]/20 bg-white px-2.5 py-1 text-[10.5px] font-bold text-[#1a1a1a] transition-colors hover:border-[#e63946] hover:text-[#e63946]"
                >
                  <Layers className="h-3 w-3 text-[#e63946]" />
                  <span>{newsClustered ? copy.newsToggleNoise : copy.newsToggleSignal}</span>
                </button>
              </div>

              {/* Interactive Before / After State */}
              <div className="mb-5 min-h-[104px]">
                {newsClustered ? (
                  <div className="rounded-xl border border-[#1a1a1a] bg-white p-4 shadow-xs transition-all">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold tracking-wider text-[#e63946]">
                        {copy.newsOutputLabel}
                      </span>
                      <span className="rounded bg-[#eae7e3] px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-[#1a1a1a]">
                        3 → 1
                      </span>
                    </div>
                    <div className="mt-1.5 text-sm font-bold text-[#1a1a1a]">
                      {copy.newsOutputTitle}
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {copy.newsSources.map((src) => (
                        <span
                          key={src}
                          className="inline-flex items-center gap-1 rounded bg-[#eae7e3] px-2 py-0.5 text-[9.5px] font-semibold text-[#1a1a1a]"
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-[#e63946]" />
                          {src.split("·")[0].trim()}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1.5 transition-all">
                    {copy.newsSources.map((src, i) => (
                      <div
                        key={src}
                        className="flex items-center justify-between rounded-lg border border-[#1a1a1a]/15 bg-[#eae7e3]/80 px-3 py-2 text-xs font-medium text-[#1a1a1a]"
                      >
                        <span className="flex items-center gap-2">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#1a1a1a]/45" />
                          <span>{src}</span>
                        </span>
                        <span className="font-mono text-[9.5px] text-[#666666]">#{i + 1}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <h3 className="mb-2 text-xl font-bold text-[#1a1a1a]">{copy.newsFlowTitle}</h3>
              <p className="text-sm leading-relaxed text-[#4a4a4a]">{copy.newsFlowDesc}</p>
            </div>
          </article>
        </div>
      </section>

      {/* ── 03 INTERACTIVE CHAPTER ATLAS WITH SEGMENTED EPISODE TIMELINE ── */}
      <section className="mt-12 rounded-2xl border border-white/12 bg-[#141414]/95 p-6 text-[#f8f5f2] shadow-[0_24px_60px_rgba(0,0,0,0.3)] md:p-8">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="mb-2 inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.14em] uppercase text-[#ff858d]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{copy.chaptersEyebrow}</span>
            </div>
            <h2
              className="mb-3 text-2xl font-bold md:text-3xl"
              style={{
                fontFamily: isRTL
                  ? 'var(--font-somar), "Geeza Pro", sans-serif'
                  : "var(--font-playfair), Georgia, serif",
              }}
            >
              {copy.chaptersTitle}
            </h2>
            <p className="text-sm leading-relaxed text-[#f8f5f2]/72">{copy.chaptersSub}</p>
            <p className="mt-4 border-s-2 border-[#e63946] ps-3 text-xs font-semibold italic text-[#FDF4E3]/85">
              &ldquo;{copy.motto}&rdquo;
            </p>
          </div>

          <div className="lg:col-span-7">
            {/* Parent Episode Segmented Timeline Bar */}
            <div className="mb-3 rounded-xl border border-white/12 bg-[#1c1c1d] p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] font-semibold tracking-wider text-[#ff858d]">
                    {copy.parentShow}
                  </div>
                  <div className="text-sm font-bold text-white">{copy.parentTitle}</div>
                </div>
                <span className="rounded-full border border-[#e63946]/45 bg-[#e63946]/15 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-[#ff9aa2]">
                  {currentChapter.range}
                </span>
              </div>

              {/* Segmented Waveform: Active Chapter Lights Up Its Slice */}
              <div className="flex items-end gap-1 h-9" aria-hidden="true">
                {WAVE_BARS.map((h, i) => {
                  const segmentIndex = Math.floor(i / 6);
                  const inActiveSlice = segmentIndex === activeChapter;
                  return (
                    <span
                      key={i}
                      className={`flex-1 rounded-full transition-all duration-300 ${
                        inActiveSlice ? "bg-[#e63946]" : "bg-white/18"
                      }`}
                      style={{ height: `${inActiveSlice ? Math.min(100, h + 10) : Math.max(24, h - 18)}%` }}
                    />
                  );
                })}
              </div>

              {/* Active Chapter Quote Preview */}
              <div className="mt-3 flex items-center justify-between gap-3 border-t border-white/10 pt-2.5">
                <p className="text-xs italic text-white/85">{currentChapter.quote}</p>
                <span className="shrink-0 font-mono text-[10px] text-white/45">
                  {copy.parentMeta}
                </span>
              </div>
            </div>

            <div className="mb-2.5 text-[11px] font-semibold text-white/55">
              {copy.chaptersCaption}
            </div>

            {/* 3 Interactive Standalone Chapters */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {chapters.map((ch, idx) => {
                const isSelected = idx === activeChapter;
                return (
                  <button
                    key={ch.num}
                    type="button"
                    onClick={() => setActiveChapter(idx)}
                    className={`cursor-pointer rounded-xl border p-3.5 text-start transition-all ${
                      isSelected
                        ? "border-[#e63946] bg-[#e63946] text-white shadow-[0_10px_24px_rgba(230,57,70,0.35)]"
                        : "border-white/12 bg-[#1f1f1f] text-[#f8f5f2]/85 hover:border-white/30"
                    }`}
                  >
                    <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] opacity-80">
                      <span>{ch.num}</span>
                      <span>{ch.time}</span>
                    </div>
                    <div className="text-xs font-bold leading-snug">{ch.title}</div>
                    <div className="mt-2 text-[10px] opacity-70">{ch.source}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ── 04 PLATFORM CONSOLE INTERFACE SHOWCASE ── */}
      <section className="mt-12 rounded-2xl border border-white/12 bg-[#111318]/95 p-6 text-[#f8f5f2] shadow-[0_24px_64px_rgba(0,0,0,0.34)] md:p-8">
        <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-[60ch]">
            <div className="mb-2 inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.14em] uppercase text-[#ff858d]">
              <Monitor className="h-3.5 w-3.5" />
              <span>{copy.consoleEyebrow}</span>
            </div>
            <h2
              className="mb-2.5 text-2xl font-bold text-[#f8f5f2] md:text-3xl"
              style={{
                fontFamily: isRTL
                  ? 'var(--font-somar), "Geeza Pro", sans-serif'
                  : "var(--font-playfair), Georgia, serif",
              }}
            >
              {copy.consoleTitle}
            </h2>
            <p className="text-sm leading-relaxed text-[#f8f5f2]/72">{copy.consoleSub}</p>
          </div>

          <button
            type="button"
            onClick={() => setConsoleZoomOpen(true)}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 self-start rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-[#f8f5f2] transition-colors hover:border-[#e63946] hover:bg-[#e63946]/15 md:self-end"
          >
            <Maximize2 className="h-3.5 w-3.5 text-[#ff858d]" />
            <span>{copy.consoleZoomHint}</span>
          </button>
        </div>

        {/* macOS Browser Chrome + Real Platform Console Interface Screenshot */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => setConsoleZoomOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setConsoleZoomOpen(true);
            }
          }}
          aria-label={copy.consoleZoomHint}
          className="group cursor-zoom-in overflow-hidden rounded-xl border border-white/12 bg-[#0a0c10] shadow-[0_24px_60px_rgba(0,0,0,0.48)] transition-all hover:border-[#e63946]/55"
        >
          {/* Window Top Bar */}
          <div
            dir="ltr"
            className="flex items-center justify-between border-b border-white/10 bg-[#171a21] px-4 py-2.5"
          >
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]/90" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]/90" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]/90" />
            </div>
            <div className="flex items-center gap-2 rounded-md border border-white/10 bg-[#0d1016] px-3 py-1 font-mono text-[11px] text-white/75">
              <span className="h-1.5 w-1.5 rounded-full bg-[#e63946]" />
              <span>Wahb · Platform Console</span>
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#e63946]/40 bg-[#e63946]/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-[#ff9aa2]">
              <Activity className="h-3 w-3" />
              <span>COMMAND CENTER</span>
            </div>
          </div>

          {/* Real 2x Retina Screenshot */}
          <div className="relative overflow-hidden bg-[#0a0c10]">
            <img
              src="/brands/platform-console-media-library.png"
              alt={copy.consoleImgAlt}
              loading="lazy"
              className="block w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.01]"
            />
          </div>
        </div>

        {/* 3 Concise Advertising Highlights */}
        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
          {copy.consoleHighlights.map((item, idx) => (
            <div
              key={item.title}
              className="rounded-xl border border-white/10 bg-[#181b22] p-4 transition-colors hover:border-white/20"
            >
              <div className="mb-1.5 flex items-center gap-2">
                <span className="font-mono text-[10.5px] font-bold text-[#ff858d]">
                  {isRTL ? ["٠١", "٠٢", "٠٣"][idx] : `0${idx + 1}`}
                </span>
                <span className="h-px flex-1 bg-white/10" aria-hidden="true" />
              </div>
              <h3 className="mb-1 text-sm font-bold text-[#f8f5f2]">{item.title}</h3>
              <p className="text-xs leading-relaxed text-[#f8f5f2]/68">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Full-Resolution Lightbox Modal */}
      {consoleZoomOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={copy.consoleImgAlt}
          onClick={() => setConsoleZoomOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm md:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[92vh] w-full max-w-[1320px] overflow-hidden rounded-2xl border border-white/15 bg-[#0d1016] shadow-2xl"
          >
            <div
              dir="ltr"
              className="flex items-center justify-between border-b border-white/10 bg-[#171a21] px-4 py-2.5"
            >
              <span className="font-mono text-xs text-white/80">
                Wahb · Platform Console
              </span>
              <button
                type="button"
                onClick={() => setConsoleZoomOpen(false)}
                aria-label={copy.consoleClose}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-semibold text-white/85 transition-colors hover:border-[#e63946] hover:bg-[#e63946] hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
                <span>{copy.consoleClose}</span>
              </button>
            </div>
            <div className="max-h-[calc(92vh-48px)] overflow-auto">
              <img
                src="/brands/platform-console-media-library.png"
                alt={copy.consoleImgAlt}
                className="block h-auto w-full"
              />
            </div>
          </div>
        </div>
      )}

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
            href="https://wahb.salehspace.dev"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#e63946] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#c1121f]"
          >
            <span>{copy.ctaPrimary}</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
          <button
            type="button"
            onClick={onSwitchToSilah}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#FDF4E3]/25 bg-[#054A47]/70 px-4 py-2 text-xs font-semibold text-[#FDF4E3] transition-colors hover:border-[#B7D36B] hover:text-white"
          >
            <span className="text-[#FDF4E3]/60">{copy.switchPrompt}:</span>
            <span>{copy.switchCta}</span>
          </button>
        </div>
      </footer>
    </div>
  );
}
