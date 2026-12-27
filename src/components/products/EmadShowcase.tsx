"use client";

import { useEffect, useState } from "react";
import {
  ArrowDown,
  Building2,
  Globe2,
  Maximize2,
  Mountain,
  Radar,
  Shield,
  Wind,
  X,
} from "lucide-react";
import EmadLiveMapLoop from "@/components/products/EmadLiveMapLoop";


export type BiomeId = "riyadh" | "asir" | "jeddah" | "jubail";

export interface EmadAtmosphereState {
  biome: BiomeId;
  showViewshed: boolean;
  showWind: boolean;
}

interface EmadShowcaseProps {
  isRTL: boolean;
  onSwitchToWahb: () => void;
  interestBar?: React.ReactNode;
  onAtmosphereChange?: (state: EmadAtmosphereState) => void;
}

type PolicyId = "greedy" | "combinatorial" | "ai";
type ZoomedSim = "coverage" | "salvo" | "mapcutout" | null;

export default function EmadShowcase({
  isRTL,
  onSwitchToWahb,
  interestBar,
  onAtmosphereChange,
}: EmadShowcaseProps) {
  // Section 01: Interactive 3D Saudi Biome & Mapping Viewport
  const [biome, setBiome] = useState<BiomeId>("riyadh");
  const [showBuildings, setShowBuildings] = useState(true);
  const [showWind, setShowWind] = useState(true);
  const [showViewshed, setShowViewshed] = useState(true);

  useEffect(() => {
    onAtmosphereChange?.({ biome, showViewshed, showWind });
  }, [biome, showViewshed, showWind, onAtmosphereChange]);

  // Section 03: Interactive 3D Salvo Defense Policy Comparison
  const [policy, setPolicy] = useState<PolicyId>("combinatorial");

  // Fullscreen Lightbox for 2x Retina 3D WebGL Captures
  const [zoomedSim, setZoomedSim] = useState<ZoomedSim>(null);

  useEffect(() => {
    if (!zoomedSim) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoomedSim(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoomedSim]);

  const copy = isRTL
    ? {
        wordmark: "عِماد",
        wordmarkEn: "EMAD",
        eyebrow: "منظومة دفاعية واستخباراتية · C4I",
        titleLine1: "منظومة دفاعية واستخباراتية",
        titleAccent: "متكاملة بالخرائط والمحاكاة.",
        sub: "منصة جغرافية ومحرك محاكاة ثلاثي الأبعاد لبيئات المملكة الفعلية — تجمع تضاريس Copernicus DSM والمباني ثلاثية الأبعاد وتيارات الرياح المباشرة، مع تحسين تغطية المستشعرات ومحاكاة الدفاع الجوي الطبقي.",
        ctaPrimary: "استكشف المحاكاة والخرائط",
        trust: "بيئات سعودية موثقة · الرياض · عسير · جدة · الجبيل",
        heroMap: {
          title: "عِماد · مستعرض الخرائط والبيئات ثلاثية الأبعاد",
          badge: "3D TERRAIN · MAPLIBRE + THREE.JS",
          layers: {
            buildings: "مبانٍ ثلاثية الأبعاد",
            wind: "تيارات الرياح (WebGL)",
            viewshed: "تغطية المستشعرات",
          },
          biomes: {
            riyadh: {
              label: "الرياض · ٢٤ كم",
              coords: "24.7136° N, 46.6753° E",
              elevation: "590m – 685m",
              terrainType: "بيئة حضرية كثيفة · مباني GHS-OBAT + OSM",
              highlight: "تحليل حجب المباني العالية وتغطية الممرات الحضرية",
            },
            asir: {
              label: "عسير · ٣٠ كم",
              coords: "18.2164° N, 42.5053° E",
              elevation: "1,120m – 2,980m",
              terrainType: "مرتفعات جبلية حادة · Copernicus GLO-30 DSM",
              highlight: "كشف الظلال الرادارية والممرات المخفية خلف السلاسل الجبلية",
            },
            jeddah: {
              label: "جدة · الساحل",
              coords: "21.4858° N, 39.1925° E",
              elevation: "-180m – 95m",
              terrainType: "ساحل البحر الأحمر · قياس الأعماق GEBCO 2026",
              highlight: "دمج التضاريس الساحلية والأعماق البحرية مع الممرات الجوية",
            },
            jubail: {
              label: "الجبيل · ٣٠ كم",
              coords: "27.0112° N, 49.6583° E",
              elevation: "-45m – 38m",
              terrainType: "ساحل صناعي استراتيجي · بيانات طرق ومنشآت",
              highlight: "حماية المحيط الساحلي وتقييم أثر الطرق والمنشآت الحيوية",
            },
          },
          specs: {
            elevation: "نطاق الارتفاع",
            layers: "طبقات البيئة",
            focus: "التركيز التحليلي",
          },
        },
        sensor: {
          eyebrow: "٠١ — محرك التغطية ثلاثية الأبعاد · SENSOR COVERAGE",
          title: "اكشف النقاط العمياء قبل استغلالها.",
          sub: "يحسب عِماد أدنى ارتفاع قابل للرصد (AGL) فوق التضاريس والمباني الفعلية، ويكشف المسار الخفي الأقل رصداً تلقائياً، ثم يوزع المستشعرات لإغلاق الثغرات بضغطة واحدة.",
          altLabel: "مستوى الارتفاع (AGL)",
          btnOptimize: "تفعيل التوزيع المحسن",
          btnReset: "عرض قبل التحسين",
          btnDust: "عاصفة غبارية (CAMS)",
          stealthOpen: "مسار تسلل مكشوف (نقطة عمياء)",
          stealthSealed: "تم إغلاق المسار الخفي بالكامل",
          metrics: {
            coverage: "نسبة التغطية الفعالة",
            blindSpots: "الثغرات الحرجة",
            modalities: "أثر الغبار على EO/IR",
          },
          cards: [
            {
              title: "رادار ثلاثي الأبعاد",
              desc: "محاكاة انكسار الموجات (نموذج ٤/٣)، وحجب التضاريس وأسطح المباني، ومقاومة التشويش الإلكتروني (EW).",
            },
            {
              title: "رصد بصري وحراري EO/IR",
              desc: "خط رؤية بصري دقيق يتأثر بمدى الرؤية الجوي ومعاملات الغبار (CAMS Koschmieder).",
            },
            {
              title: "استشعار صوتي غير مباشر",
              desc: "رصد خلف العوائق (Non-LOS) مع احتساب ضوضاء الرياح السطحية من ERA5.",
            },
          ],
        },
        salvo: {
          eyebrow: "٠٢ — محاكاة الدفاع الطبقي ثلاثية الأبعاد · SALVO DEFENSE",
          title: "موجات تهديد متزامنة، وقرار اعتراض محسوب.",
          sub: "محاكاة ثلاثية الأبعاد لاعتراض موجات مختلطة من الطائرات المسيرة وصواريخ الكروز والبالستي والأهداف الخداعية — مع حماية الطيران المدني عبر أسطوانات حظر إطلاق النار (HOLD_FIRE) وتقييم أثر الشظايا والطرق.",
          policyLabel: "قارن سياسات الاعتراض والتخصيص (WTA)",
          policies: {
            greedy: {
              label: "الاستجابة المباشرة (Baseline)",
              interceptRate: "٧٨٪",
              decoysRejected: "١ / ٤",
              civilianSafety: "١٠٠٪ آمن",
              costEfficiency: "استنزاف مرتفع",
              summary: "يطلق على أول هدف يظهر فوراً — فيهدر صواريخ الطبقة الأولى على أهداف خداعية ومسيرات منخفضة التكلفة.",
              mags: [28, 45, 70],
            },
            combinatorial: {
              label: "التحسين التوافقي (WTA)",
              interceptRate: "٩٦٪",
              decoysRejected: "٤ / ٤",
              civilianSafety: "١٠٠٪ آمن",
              costEfficiency: "توفير ٦١٪",
              summary: "يطابق كل تهديد بالطبقة الأنسب تكلفةً ومدًى، ويرفض الأهداف الخداعية، ويراعي أسطوانات الطيران المدني والكثافة السكانية.",
              mags: [76, 68, 82],
            },
            ai: {
              label: "سياسة الذكاء الاصطناعي (RL)",
              interceptRate: "٩٤٪",
              decoysRejected: "٤ / ٤",
              civilianSafety: "١٠٠٪ آمن",
              costEfficiency: "توفير ٥٨٪",
              summary: "نموذج تعلم معزز يعتمد على بيانات الرصد المدمجة وحدها دون الاطلاع على المعطيات الفعلية المخفية، مع استجابة فورية تحت ضغط الموجات الكثيفة.",
              mags: [72, 74, 78],
            },
          },
          legend: {
            ballistic: "بالستي عالي المسار",
            cruise: "كروز منخفض",
            uav: "سرب مسيرات",
            decoy: "هدف خداعي (مرفوض)",
            civilian: "طيران مدني · HOLD_FIRE",
          },
          tiers: [
            { name: "الطبقة ١ · SAM", range: "مدى ١٤ كم · بالستي" },
            { name: "الطبقة ٢ · SHORAD", range: "مدى ٧ كم · كروز ومسيرات" },
            { name: "الطبقة ٣ · دفاع نقطي", range: "مدى ٢٫٢ كم · حماية قريبة" },
          ],
          kpis: {
            intercept: "نسبة الاعتراض",
            decoys: "رفض الأهداف الخداعية",
            civilian: "سلامة الطيران المدني",
            cost: "كفاءة الذخيرة والتكلفة",
          },
        },
        mapCutout: {
          eyebrow: "٠٣ — الخريطة كلوحة عمليات متكاملة · MAP-AS-DASHBOARD",
          title: "كل طبقات الرصد المباشر، فوق خريطة ثلاثية الأبعاد واحدة.",
          sub: "نموذج إقليمي ثلاثي الأبعاد للمملكة يعرض كثافة التواجد بشبكة سداسية، وفجوات التتبع البحري (AIS)، والمناطق المحجوبة، مع عدسة Atmos لقياس الرياح والغبار وشريط زمني لاستعراض خمسة أشهر دون مغادرة الخريطة.",
          cards: [
            {
              title: "عرض إقليمي ثلاثي الأبعاد",
              desc: "إبراز النطاق الجغرافي للمملكة على مجسم أرضي ثلاثي الأبعاد، مع خرائط كثافة سداسية وحدود مناطق المراقبة المباشرة.",
            },
            {
              title: "عدسة Atmos للرصد الجوي",
              desc: "عدسة تفاعلية تقيس سرعة الرياح واتجاهها (٤٫٤ م/ث · ١٠٢°)، ومدى الرؤية، وتركيز الغبار في الموقع المحدد.",
            },
            {
              title: "استعراض السجل الزمني لخمسة أشهر",
              desc: "تصفح سجل الرصد وفجوات AIS وتنبيهات المراقبة بسلاسة عبر الشريط الزمني السفلي.",
            },
          ],
        },
        bridge: [
          {
            num: "٠١",
            tag: "منظومة الخرائط والبيانات المكانية",
            title: "بنية جغرافية مستقلة وعالية الدقة",
            desc: "خرائط MapLibre مع طبقات Deck.gl ثلاثية الأبعاد، وتضاريس Copernicus GLO-30، وأعماق GEBCO البحرية، وبيانات أماكن وطرق مفتوحة داخل PostGIS تعمل حتى دون اتصال.",
          },
          {
            num: "٠٢",
            tag: "تكامل سلس بين التغطية والمحاكاة",
            title: "تصدير الشبكة بضغطة واحدة إلى ساحة المحاكاة",
            desc: "تنتقل شبكة المستشعرات المحسنة مباشرةً إلى محرك الدفاع الطبقي ثلاثي الأبعاد، مع فصل صارم بين الواقع الميداني وما ترصده المستشعرات فعلياً.",
          },
        ],
        stackLabel: "محركات الخرائط والمحاكاة",
        stack: ["Three.js", "MapLibre GL", "Deck.gl", "PostGIS", "Copernicus DSM", "Go + Python Hub"],
        switchPrompt: "المنتج التالي",
        switchCta: "استكشف منصة دَوْحة",
      }
    : {
        wordmark: "EMAD",
        wordmarkEn: "عِماد",
        eyebrow: "INTEGRATED DEFENSE & INTELLIGENCE · C4I",
        titleLine1: "Integrated defense & intelligence,",
        titleAccent: "driven by 3D maps & simulation.",
        sub: "A georeferenced mapping and Three.js 3D simulation platform built on verified Saudi biomes—uniting Copernicus DSM elevation, 3D urban buildings, and live WebGL wind streamlines with sensor blind-spot optimization and layered defense.",
        ctaPrimary: "Explore Mapping & 3D Sim",
        trust: "Verified Saudi biomes · Riyadh · Asir Highlands · Jeddah Coast · Jubail",
        heroMap: {
          title: "EMAD · 3D Biome & Geospatial Mapping Viewport",
          badge: "3D TERRAIN · MAPLIBRE + THREE.JS",
          layers: {
            buildings: "3D Buildings",
            wind: "Wind Streamlines (WebGL)",
            viewshed: "Sensor Viewshed",
          },
          biomes: {
            riyadh: {
              label: "Riyadh · 24 km",
              coords: "24.7136° N, 46.6753° E",
              elevation: "590m – 685m",
              terrainType: "Dense Urban Metro · GHS-OBAT + OSM 3D Buildings",
              highlight: "Skyline roof occlusion & urban corridor sensor coverage",
            },
            asir: {
              label: "Asir · 30 km",
              coords: "18.2164° N, 42.5053° E",
              elevation: "1,120m – 2,980m",
              terrainType: "Steep Mountain Relief · Copernicus GLO-30 DSM",
              highlight: "Deep radar terrain-masking shadows & stealth valley corridors",
            },
            jeddah: {
              label: "Jeddah Coast",
              coords: "21.4858° N, 39.1925° E",
              elevation: "-180m – 95m",
              terrainType: "Red Sea Coastline · GEBCO 2026 Bathymetry",
              highlight: "Coastal elevation, bathymetry & maritime air corridors",
            },
            jubail: {
              label: "Jubail · 30 km",
              coords: "27.0112° N, 49.6583° E",
              elevation: "-45m – 38m",
              terrainType: "Strategic Industrial Coast · OSM Roads & Facilities",
              highlight: "Perimeter coastal defense & critical road detour scoring",
            },
          },
          specs: {
            elevation: "Elevation Band",
            layers: "Biome Data",
            focus: "Analytical Focus",
          },
        },
        sensor: {
          eyebrow: "01 — 3D SENSOR PLACEMENT & BLIND-SPOT OPTIMIZER",
          title: "Seal every blind spot before it's exploited.",
          sub: "EMAD computes continuous lowest-detectable-altitude (AGL) viewsheds over real terrain and 3D building roofs, runs adversarial A* stealth-corridor discovery, and optimizes sensor sites + sector azimuths in one click.",
          altLabel: "Altitude Slice (AGL)",
          btnOptimize: "Run Submodular Optimizer",
          btnReset: "View Unoptimized Baseline",
          btnDust: "CAMS Dust Storm",
          stealthOpen: "Adversarial Stealth Corridor Exposed",
          stealthSealed: "Stealth Corridor Sealed by Optimized Node",
          metrics: {
            coverage: "Effective Coverage",
            blindSpots: "Exposed Corridors",
            modalities: "EO/IR Visibility",
          },
          cards: [
            {
              title: "3D Physical Radar",
              desc: "4/3-earth radio refraction, terrain + building roof occlusion, and EW jamming burn-through.",
            },
            {
              title: "Optical & Thermal EO/IR",
              desc: "Line-of-sight clamping with live meteorological visibility and CAMS dust presets.",
            },
            {
              title: "Non-LOS Acoustic Arrays",
              desc: "Diffraction detection behind obstacles adjusted for ERA5 surface-wind noise.",
            },
          ],
        },
        salvo: {
          eyebrow: "02 — 3D LAYERED AIR DEFENSE & SALVO WORKBENCH",
          title: "Simultaneous 3D raids. Calculated interception.",
          sub: "Simulate staggered multi-threat waves—ballistic missiles, low-altitude cruise missiles, UAV swarms, and RF decoys—while enforcing civilian airliner HOLD_FIRE cylinders and scoring debris exposure and road blockages.",
          policyLabel: "Compare Weapon-Target Assignment (WTA) Policies",
          policies: {
            greedy: {
              label: "Greedy Baseline",
              interceptRate: "78%",
              decoysRejected: "1 / 4",
              civilianSafety: "100% Safe",
              costEfficiency: "High Burn",
              summary: "Fires immediately at the earliest firm track—wasting Tier-1 interceptors on RF decoys and low-cost UAVs.",
              mags: [28, 45, 70],
            },
            combinatorial: {
              label: "Combinatorial WTA",
              interceptRate: "96%",
              decoysRejected: "4 / 4",
              civilianSafety: "100% Safe",
              costEfficiency: "61% Saved",
              summary: "Matches each threat to its optimal defense tier, rejects decoys via Bayesian fusion, and avoids civilian airspace and WorldPop density.",
              mags: [76, 68, 82],
            },
            ai: {
              label: "Trained AI Policy (RL)",
              interceptRate: "94%",
              decoysRejected: "4 / 4",
              civilianSafety: "100% Safe",
              costEfficiency: "58% Saved",
              summary: "Observation-only RL policy reacting in real time under dense saturation waves without ever seeing hidden ground truth.",
              mags: [72, 74, 78],
            },
          },
          legend: {
            ballistic: "High-Apogee Ballistic",
            cruise: "Terrain-Hugging Cruise",
            uav: "UAV Swarm",
            decoy: "RF Decoy (Rejected)",
            civilian: "Civilian Airliner · HOLD_FIRE",
          },
          tiers: [
            { name: "Tier 1 · SAM", range: "14 km · Ballistic-Capable" },
            { name: "Tier 2 · SHORAD", range: "7 km · Cruise & UAV" },
            { name: "Tier 3 · Point Defense", range: "2.2 km · Close-In" },
          ],
          kpis: {
            intercept: "Intercept Rate",
            decoys: "Decoys Rejected",
            civilian: "Civilian Airspace",
            cost: "Magazine Efficiency",
          },
        },
        mapCutout: {
          eyebrow: "03 — MAP-AS-DASHBOARD · 3D CUTOUT & ATMOS SPYGLASS",
          title: "Every live telemetry layer on one 3D canvas.",
          sub: "A tilted 3D regional cutout over Saudi Arabia uniting hex-clustered presence, AIS maritime gaps, obstructed zones, and a pinned atmospheric wind spyglass lens—paired with a 5-month history replay brush right on the map.",
          cards: [
            {
              title: "3D Regional Cutout",
              desc: "Isolates Saudi Arabia on a tilted 3D globe with live hex presence clusters and active watch zones.",
            },
            {
              title: "Pinned Atmos Spyglass",
              desc: "Interactive circular lens inspecting live wind vectors (4.4 m/s @ 102°), visibility, and PM10 dust exposure.",
            },
            {
              title: "5-Month History Brush",
              desc: "Scrub or replay telemetry, AIS gaps, and watchbox alerts seamlessly from the bottom timeline pill.",
            },
          ],
        },
        bridge: [
          {
            num: "01",
            tag: "GEOSPATIAL MAPPING FOUNDATION",
            title: "Owned, offline-ready Saudi mapping stack",
            desc: "MapLibre GL + Deck.gl 3D layers over Copernicus GLO-30 elevation, GEBCO coastal bathymetry, WebGL wind streamlines, and permanent Overture/OSM POIs stored in PostGIS.",
          },
          {
            num: "02",
            tag: "SEAMLESS 3D SIMULATION HANDOFF",
            title: "One-click handoff from Viewshed to Salvo",
            desc: "Export optimized multi-modal sensor layouts straight into the Three.js Salvo Defense workbench with strict isolation between ground truth and sensor observations.",
          },
        ],
        stackLabel: "MAPPING & 3D SIMULATION STACK",
        stack: ["Three.js", "MapLibre GL", "Deck.gl", "PostGIS", "Copernicus DSM", "Go + Python Hub"],
        switchPrompt: "NEXT PRODUCT",
        switchCta: "Explore Dawha",
      };

  const activeBiome = copy.heroMap.biomes[biome];
  const activePolicy = copy.salvo.policies[policy];

  const simMeta = {
    coverage: {
      src: "/brands/emad-sensor-coverage-3d.png",
      windowTitle: "EMAD · 3D Sensor Coverage & Blind-Spot Workbench",
      badge: "THREE.JS WEBGL · 30m AGL",
      alt: isRTL
        ? "لقطة حقيقية لمحاكاة عِماد ثلاثية الأبعاد لتحسين تغطية المستشعرات وكشف النقاط العمياء"
        : "Live Three.js WebGL capture of EMAD 3D Sensor Coverage and Blind-Spot Optimizer",
      expand: isRTL ? "تكبير المحاكاة" : "Expand 3D View",
    },
    salvo: {
      src: "/brands/emad-salvo-defense-3d.png",
      windowTitle: "EMAD · 3D Multi-Threat Salvo & Layered Air Defense",
      badge: "17 GLB MODELS · WEBGL",
      alt: isRTL
        ? "لقطة حقيقية لمحاكاة عِماد ثلاثية الأبعاد للدفاع الجوي الطبقي واعتراض الموجات المتزامنة"
        : "Live Three.js WebGL capture of EMAD 3D Multi-Threat Salvo and Layered Air Defense",
      expand: isRTL ? "تكبير المحاكاة" : "Expand 3D View",
    },
    mapcutout: {
      src: "/brands/emad-map-cutout-3d.jpg",
      windowTitle: "EMAD · 3D Regional Cutout & Atmos Spyglass Lens",
      badge: "LIVE MOTION · 3D CUTOUT",
      alt: isRTL
        ? "عرض متحرك لخريطة عِماد ثلاثية الأبعاد مع الاقتطاع الإقليمي وعدسة Atmos للرياح"
        : "Animated capture of EMAD 3D Regional Cutout Map with Pinned Atmos Spyglass Lens",
      expand: isRTL ? "تكبير الخريطة" : "Expand 3D Map",
    },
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
      {/* ── 01 HERO SPREAD: LIVING SAUDI BIOME MAPPING & 3D TERRAIN VIEWPORT ── */}
      <section className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-8">
        {/* Copy Column */}
        <div className="lg:col-span-5">
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 rounded-md border border-[#B7D36B]/40 bg-[#202B2D] px-3 py-1.5 text-sm font-bold tracking-wider text-[#E9F2EA] shadow-md">
              <span className="h-3.5 w-[3px] rounded-full bg-[#B7D36B]" aria-hidden="true" />
              <span>{copy.wordmark}</span>
              <span className="text-[11px] font-medium text-[#B7CAC4]">{copy.wordmarkEn}</span>
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-[#B7D36B]/35 bg-[#202B2D]/80 px-3 py-1 text-[11px] font-semibold text-[#E9F2EA]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#B7D36B]" />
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
            <span className="mt-1 block text-[#B7D36B]">{copy.titleAccent}</span>
          </h1>

          <p className="mb-7 max-w-[48ch] text-base leading-relaxed text-[#FDF4E3]/84 md:text-[17px]">
            {copy.sub}
          </p>

          <div className="mb-6 flex flex-wrap items-center gap-3">
            <a
              href="#emad-3d-sim"
              className="inline-flex items-center gap-2 rounded-lg bg-[#B7D36B] px-5 py-2.5 text-sm font-bold text-[#202B2D] shadow-[0_12px_28px_rgba(32,43,45,0.42)] transition-all hover:-translate-y-0.5 hover:bg-[#c6df80]"
            >
              <span>{copy.ctaPrimary}</span>
              <ArrowDown className="h-4 w-4" />
            </a>
          </div>

          <div className="flex items-center gap-2 text-xs font-medium text-[#FDF4E3]/78">
            <Mountain className="h-4 w-4 shrink-0 text-[#B7D36B]" />
            <span>{copy.trust}</span>
          </div>

          {interestBar}
        </div>

        {/* Right / End: Interactive Multi-Biome 3D Terrain & Mapping Viewport */}
        <div className="lg:col-span-7">
          <div className="overflow-hidden rounded-2xl border border-[#CDD6DC]/40 bg-[#EDF0F2] text-[#24343D] shadow-[0_32px_72px_rgba(0,0,0,0.38)]">
            {/* Industrial Graphite Bar + 4 Verified Saudi Biome Switcher */}
            <div className="bg-[#202B2D] px-4 py-3 text-[#E9F2EA]">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="h-4 w-[3px] rounded-full bg-[#B7D36B]" aria-hidden="true" />
                  <span className="text-xs font-bold">{copy.heroMap.title}</span>
                </div>
                <span className="rounded border border-white/15 bg-[#304044] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#B7D36B]">
                  {copy.heroMap.badge}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(["riyadh", "asir", "jeddah", "jubail"] as const).map((bId) => {
                  const active = biome === bId;
                  return (
                    <button
                      key={bId}
                      type="button"
                      onClick={() => setBiome(bId)}
                      className={`cursor-pointer rounded px-2.5 py-1 text-[11px] font-bold transition-colors ${
                        active
                          ? "bg-[#B7D36B] text-[#202B2D]"
                          : "bg-[#304044]/80 text-[#B7CAC4] hover:text-white"
                      }`}
                    >
                      {copy.heroMap.biomes[bId].label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Isometric 3D Terrain & Mapping Canvas (Alloy Pearl Palette) */}
            <div className="relative h-[270px] w-full overflow-hidden border-b border-[#CDD6DC] bg-gradient-to-b from-[#DCE4E8] via-[#E5EAED] to-[#D6E0E4]">
              <svg
                aria-hidden="true"
                className="h-full w-full"
                viewBox="0 0 640 280"
                fill="none"
                preserveAspectRatio="xMidYMid slice"
              >
                {/* Perspective Coordinate Grid */}
                {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                  <line
                    key={`h-${i}`}
                    x1="20"
                    y1={75 + i * 28}
                    x2="620"
                    y2={75 + i * 28}
                    stroke="#CDD6DC"
                    strokeWidth="0.9"
                  />
                ))}
                {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                  <line
                    key={`v-${i}`}
                    x1={110 + i * 52}
                    y1="70"
                    x2={40 + i * 70}
                    y2="275"
                    stroke="#CDD6DC"
                    strokeWidth="0.9"
                  />
                ))}

                {/* Coastal Bathymetry Layer for Jeddah / Jubail */}
                {(biome === "jeddah" || biome === "jubail") && (
                  <g>
                    <path
                      d={
                        biome === "jeddah"
                          ? "M0 120 C 120 145, 210 185, 290 280 L 0 280 Z"
                          : "M350 90 C 450 125, 520 165, 640 190 L 640 280 L 310 280 Z"
                      }
                      fill="#C7DCE0"
                      opacity="0.88"
                    />
                    <path
                      d={
                        biome === "jeddah"
                          ? "M0 155 C 95 178, 175 210, 235 280 L 0 280 Z"
                          : "M420 125 C 500 152, 560 185, 640 212 L 640 280 L 385 280 Z"
                      }
                      fill="#3C7780"
                      opacity="0.22"
                    />
                  </g>
                )}

                {/* 3D Elevation Mesh / Mountain Ridges (Dramatic in Asir, Subtle Plateau in Riyadh) */}
                <path
                  d={
                    biome === "asir"
                      ? "M0 195 L 85 112 L 175 152 L 265 62 L 365 128 L 455 54 L 545 118 L 640 82 L 640 280 L 0 280 Z"
                      : biome === "riyadh"
                        ? "M0 190 L 140 168 L 300 156 L 470 164 L 640 150 L 640 280 L 0 280 Z"
                        : "M0 210 L 200 195 L 420 188 L 640 196 L 640 280 L 0 280 Z"
                  }
                  fill="#D4DDE0"
                  stroke="#71858E"
                  strokeWidth="1.2"
                />
                {biome === "asir" && (
                  <>
                    <path d="M85 112 L 122 225" stroke="#71858E" strokeWidth="1" opacity="0.5" />
                    <path d="M265 62 L 290 235" stroke="#71858E" strokeWidth="1" opacity="0.55" />
                    <path d="M455 54 L 475 225" stroke="#71858E" strokeWidth="1" opacity="0.55" />
                  </>
                )}

                {/* 3D Extruded Urban Buildings (GHS-OBAT + OSM) */}
                {showBuildings && (
                  <g>
                    {(biome === "riyadh"
                      ? [
                          { x: 245, y: 122, w: 22, h: 64 },
                          { x: 278, y: 102, w: 26, h: 84 },
                          { x: 314, y: 132, w: 20, h: 54 },
                          { x: 344, y: 112, w: 24, h: 74 },
                          { x: 378, y: 140, w: 22, h: 46 },
                          { x: 214, y: 148, w: 20, h: 38 },
                          { x: 410, y: 148, w: 24, h: 38 },
                        ]
                      : [
                          { x: 265, y: 162, w: 20, h: 34 },
                          { x: 294, y: 152, w: 24, h: 44 },
                          { x: 328, y: 168, w: 20, h: 28 },
                          { x: 360, y: 158, w: 22, h: 38 },
                        ]
                    ).map((b, idx) => (
                      <g key={idx}>
                        <rect
                          x={b.x}
                          y={b.y}
                          width={b.w}
                          height={b.h}
                          fill="#FBFCFD"
                          stroke="#536670"
                          strokeWidth="1"
                        />
                        <polygon
                          points={`${b.x},${b.y} ${b.x + 8},${b.y - 6} ${b.x + b.w + 8},${b.y - 6} ${b.x + b.w},${b.y}`}
                          fill="#E5EAED"
                          stroke="#536670"
                          strokeWidth="0.9"
                        />
                        <polygon
                          points={`${b.x + b.w},${b.y} ${b.x + b.w + 8},${b.y - 6} ${b.x + b.w + 8},${b.y + b.h - 6} ${b.x + b.w},${b.y + b.h}`}
                          fill="#B7CAC4"
                          stroke="#536670"
                          strokeWidth="0.9"
                        />
                      </g>
                    ))}
                  </g>
                )}

                {/* 3D Sensor Viewshed Dome / Fan */}
                {showViewshed && (
                  <g>
                    <ellipse
                      cx="320"
                      cy="192"
                      rx="168"
                      ry="54"
                      fill="#3C7780"
                      fillOpacity="0.14"
                      stroke="#3C7780"
                      strokeWidth="1.5"
                      strokeDasharray="6 4"
                    />
                    <path
                      d="M320 186 L 195 142 A 168 54 0 0 1 445 142 Z"
                      fill="#B7D36B"
                      fillOpacity="0.22"
                      stroke="#2C626B"
                      strokeWidth="1.2"
                    />
                    <circle cx="320" cy="186" r="5" fill="#202B2D" stroke="#B7D36B" strokeWidth="2" />
                  </g>
                )}

                {/* GPU WebGL Wind Streamlines */}
                {showWind && (
                  <g stroke="#2C626B" strokeWidth="1.4" strokeLinecap="round" opacity="0.65">
                    <path d="M40 58 Q 160 44, 280 62 T 540 50" strokeDasharray="18 10" />
                    <path d="M75 94 Q 210 78, 345 96 T 605 84" strokeDasharray="24 12" />
                    <path d="M25 130 Q 150 118, 265 132 T 490 120" strokeDasharray="14 10" />
                  </g>
                )}
              </svg>

              {/* Floating Layer Toggles inside Viewport */}
              <div className="absolute top-3 start-3 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowBuildings((v) => !v)}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded border px-2 py-1 text-[10.5px] font-bold transition-colors ${
                    showBuildings
                      ? "border-[#202B2D] bg-[#202B2D] text-[#E9F2EA]"
                      : "border-[#CDD6DC] bg-[#FBFCFD]/90 text-[#536670]"
                  }`}
                >
                  <Building2 className="h-3 w-3 text-[#B7D36B]" />
                  <span>{copy.heroMap.layers.buildings}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowWind((v) => !v)}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded border px-2 py-1 text-[10.5px] font-bold transition-colors ${
                    showWind
                      ? "border-[#202B2D] bg-[#202B2D] text-[#E9F2EA]"
                      : "border-[#CDD6DC] bg-[#FBFCFD]/90 text-[#536670]"
                  }`}
                >
                  <Wind className="h-3 w-3 text-[#B7D36B]" />
                  <span>{copy.heroMap.layers.wind}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowViewshed((v) => !v)}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded border px-2 py-1 text-[10.5px] font-bold transition-colors ${
                    showViewshed
                      ? "border-[#202B2D] bg-[#202B2D] text-[#E9F2EA]"
                      : "border-[#CDD6DC] bg-[#FBFCFD]/90 text-[#536670]"
                  }`}
                >
                  <Radar className="h-3 w-3 text-[#B7D36B]" />
                  <span>{copy.heroMap.layers.viewshed}</span>
                </button>
              </div>

              {/* Coordinates Badge */}
              <div
                dir="ltr"
                className="pointer-events-none absolute bottom-3 end-3 rounded border border-[#CDD6DC] bg-[#FBFCFD]/95 px-2.5 py-1 font-mono text-[10.5px] font-semibold text-[#24343D] tabular-nums"
              >
                {activeBiome.coords}
              </div>
            </div>

            {/* Ceramic Biome Specs Bar */}
            <div className="grid grid-cols-1 gap-2.5 bg-[#FBFCFD] p-4 sm:grid-cols-3">
              <div className="rounded-md border border-[#CDD6DC] bg-[#EDF0F2]/65 p-2.5">
                <div className="text-[10px] font-semibold text-[#536670]">
                  {copy.heroMap.specs.elevation}
                </div>
                <div dir="ltr" className="mt-0.5 font-mono text-xs font-bold text-[#2C626B]">
                  {activeBiome.elevation}
                </div>
              </div>
              <div className="rounded-md border border-[#CDD6DC] bg-[#EDF0F2]/65 p-2.5">
                <div className="text-[10px] font-semibold text-[#536670]">
                  {copy.heroMap.specs.layers}
                </div>
                <div className="mt-0.5 text-[11px] font-bold text-[#24343D]">
                  {activeBiome.terrainType}
                </div>
              </div>
              <div className="rounded-md border border-[#CDD6DC] bg-[#EDF0F2]/65 p-2.5">
                <div className="text-[10px] font-semibold text-[#536670]">
                  {copy.heroMap.specs.focus}
                </div>
                <div className="mt-0.5 text-[11px] font-bold text-[#24343D]">
                  {activeBiome.highlight}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 02 3D SENSOR PLACEMENT & BLIND-SPOT OPTIMIZER (sensor_coverage/) ── */}
      <section
        id="emad-3d-sim"
        className="mt-16 rounded-2xl border border-[#B7D36B]/20 bg-[#202B2D]/95 p-6 text-[#E9F2EA] shadow-[0_24px_64px_rgba(0,0,0,0.34)] md:p-8"
      >
        <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div className="max-w-[62ch]">
            <div className="mb-2 inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.14em] uppercase text-[#B7D36B]">
              <Radar className="h-3.5 w-3.5" />
              <span>{copy.sensor.eyebrow}</span>
            </div>
            <h2
              className="mb-2.5 text-2xl font-bold text-[#E9F2EA] md:text-3xl"
              style={{
                fontFamily: isRTL
                  ? 'var(--font-somar), "Geeza Pro", sans-serif'
                  : "var(--font-playfair), Georgia, serif",
              }}
            >
              {copy.sensor.title}
            </h2>
            <p className="text-sm leading-relaxed text-[#B7CAC4]">{copy.sensor.sub}</p>
          </div>

          <button
            type="button"
            onClick={() => setZoomedSim("coverage")}
            className="inline-flex cursor-pointer items-center gap-1.5 self-start rounded-lg border border-[#B7D36B]/35 bg-[#304044]/75 px-3.5 py-2 text-xs font-bold text-[#E9F2EA] transition-all hover:border-[#B7D36B] hover:bg-[#304044] lg:self-end"
          >
            <Maximize2 className="h-3.5 w-3.5 text-[#B7D36B]" />
            <span>{simMeta.coverage.expand}</span>
          </button>
        </div>

        {/* Live 2x Retina Three.js Sensor Coverage Capture */}
        <div className="overflow-hidden rounded-xl border border-white/15 bg-[#071018] shadow-[0_22px_54px_rgba(0,0,0,0.48)]">
          <div
            dir="ltr"
            className="flex items-center justify-between gap-3 border-b border-white/10 bg-[#121D22] px-4 py-2.5"
          >
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
            </div>
            <div className="truncate rounded-md border border-white/10 bg-[#0b1318] px-3 py-1 font-mono text-[11px] font-medium text-[#B7CAC4]">
              {simMeta.coverage.windowTitle}
            </div>
            <span className="hidden rounded border border-[#B7D36B]/35 bg-[#B7D36B]/10 px-2 py-0.5 font-mono text-[10px] font-bold text-[#B7D36B] sm:inline-block">
              {simMeta.coverage.badge}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setZoomedSim("coverage")}
            className="group relative block w-full cursor-zoom-in overflow-hidden text-start"
            aria-label={simMeta.coverage.expand}
          >
            <img
              src={simMeta.coverage.src}
              alt={simMeta.coverage.alt}
              className="block h-auto w-full object-cover transition-transform duration-500 group-hover:scale-[1.01]"
              loading="lazy"
            />
          </button>
        </div>

        {/* 3 Physical Sensor Modality Cards */}
        <div className="mt-5 grid grid-cols-1 gap-3.5 md:grid-cols-3">
          {copy.sensor.cards.map((card, idx) => (
            <div
              key={card.title}
              className="rounded-xl border border-white/12 bg-[#304044]/60 p-4"
            >
              <div className="mb-1.5 flex items-center gap-2">
                <span className="font-mono text-[10.5px] font-bold text-[#B7D36B]">
                  {isRTL ? ["٠١", "٠٢", "٠٣"][idx] : `0${idx + 1}`}
                </span>
                <h3 className="text-sm font-bold text-[#E9F2EA]">{card.title}</h3>
              </div>
              <p className="text-xs leading-relaxed text-[#B7CAC4]">{card.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── 03 3D LAYERED AIR DEFENSE & SALVO WORKBENCH (salvo_defense/) ── */}
      <section className="mt-10 rounded-2xl border border-[#CDD6DC]/35 bg-[#FBFCFD] p-6 text-[#24343D] shadow-[0_24px_60px_rgba(0,0,0,0.28)] md:p-8">
        <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div className="max-w-[62ch]">
            <div className="mb-2 inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.14em] uppercase text-[#2C626B]">
              <Shield className="h-3.5 w-3.5" />
              <span>{copy.salvo.eyebrow}</span>
            </div>
            <h2
              className="mb-2.5 text-2xl font-bold text-[#24343D] md:text-3xl"
              style={{
                fontFamily: isRTL
                  ? 'var(--font-somar), "Geeza Pro", sans-serif'
                  : "var(--font-playfair), Georgia, serif",
              }}
            >
              {copy.salvo.title}
            </h2>
            <p className="text-sm leading-relaxed text-[#536670]">{copy.salvo.sub}</p>
          </div>

          <button
            type="button"
            onClick={() => setZoomedSim("salvo")}
            className="inline-flex cursor-pointer items-center gap-1.5 self-start rounded-lg border border-[#202B2D]/20 bg-[#202B2D] px-3.5 py-2 text-xs font-bold text-[#E9F2EA] transition-all hover:bg-[#304044] lg:self-end"
          >
            <Maximize2 className="h-3.5 w-3.5 text-[#B7D36B]" />
            <span>{simMeta.salvo.expand}</span>
          </button>
        </div>

        {/* Live 2x Retina Three.js Multi-Threat Salvo Capture */}
        <div className="mb-6 overflow-hidden rounded-xl border border-[#202B2D]/20 bg-[#071018] shadow-[0_20px_48px_rgba(16,28,34,0.28)]">
          <div
            dir="ltr"
            className="flex items-center justify-between gap-3 border-b border-white/10 bg-[#121D22] px-4 py-2.5"
          >
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
            </div>
            <div className="truncate rounded-md border border-white/10 bg-[#0b1318] px-3 py-1 font-mono text-[11px] font-medium text-[#B7CAC4]">
              {simMeta.salvo.windowTitle}
            </div>
            <span className="hidden rounded border border-[#B7D36B]/35 bg-[#B7D36B]/10 px-2 py-0.5 font-mono text-[10px] font-bold text-[#B7D36B] sm:inline-block">
              {simMeta.salvo.badge}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setZoomedSim("salvo")}
            className="group relative block w-full cursor-zoom-in overflow-hidden text-start"
            aria-label={simMeta.salvo.expand}
          >
            <img
              src={simMeta.salvo.src}
              alt={simMeta.salvo.alt}
              className="block h-auto w-full object-cover transition-transform duration-500 group-hover:scale-[1.01]"
              loading="lazy"
            />
          </button>
        </div>

        {/* Policy Switcher Bar */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#CDD6DC] bg-[#EDF0F2] p-3">
          <span className="text-xs font-bold text-[#24343D]">{copy.salvo.policyLabel}</span>
          <div className="flex flex-wrap gap-1.5">
            {(["greedy", "combinatorial", "ai"] as const).map((pId) => {
              const active = policy === pId;
              return (
                <button
                  key={pId}
                  type="button"
                  onClick={() => setPolicy(pId)}
                  className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-bold transition-all ${
                    active
                      ? "bg-[#202B2D] text-[#B7D36B] shadow-xs"
                      : "border border-[#CDD6DC] bg-[#FBFCFD] text-[#536670] hover:text-[#24343D]"
                  }`}
                >
                  {copy.salvo.policies[pId].label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Policy Evaluation Summary Card */}
          <div className="lg:col-span-7 flex flex-col justify-between rounded-xl border border-[#202B2D]/15 bg-[#202B2D] p-5 text-[#E9F2EA]">
            <div>
              <div className="mb-2 text-[10.5px] font-bold tracking-[0.14em] uppercase text-[#B7D36B]">
                {activePolicy.label}
              </div>
              <p className="text-sm leading-relaxed text-[#E9F2EA]/90">{activePolicy.summary}</p>
            </div>
            <div className="mt-5 flex flex-wrap gap-2.5 border-t border-white/10 pt-4 text-[11px] font-semibold text-[#B7CAC4]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#ff3b5c]" />
                {copy.salvo.legend.ballistic}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#fb923c]" />
                {copy.salvo.legend.cruise}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#fde047]" />
                {copy.salvo.legend.decoy}
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#B7D36B]">
                <span className="h-2 w-2 rounded-full bg-[#38bdf8]" />
                {copy.salvo.legend.civilian}
              </span>
            </div>
          </div>

          {/* Live Scorecard + 3-Tier Magazine Bars */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-4">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-lg border border-[#CDD6DC] bg-[#EDF0F2]/70 p-3">
                <div className="text-[10.5px] font-semibold text-[#536670]">
                  {copy.salvo.kpis.intercept}
                </div>
                <div dir="ltr" className="mt-1 font-mono text-xl font-bold text-[#276645] tabular-nums">
                  {activePolicy.interceptRate}
                </div>
              </div>
              <div className="rounded-lg border border-[#CDD6DC] bg-[#EDF0F2]/70 p-3">
                <div className="text-[10.5px] font-semibold text-[#536670]">
                  {copy.salvo.kpis.decoys}
                </div>
                <div dir="ltr" className="mt-1 font-mono text-xl font-bold text-[#2C626B] tabular-nums">
                  {activePolicy.decoysRejected}
                </div>
              </div>
              <div className="rounded-lg border border-[#CDD6DC] bg-[#EDF0F2]/70 p-3">
                <div className="text-[10.5px] font-semibold text-[#536670]">
                  {copy.salvo.kpis.civilian}
                </div>
                <div className="mt-1 text-sm font-bold text-[#276645]">
                  {activePolicy.civilianSafety}
                </div>
              </div>
              <div className="rounded-lg border border-[#CDD6DC] bg-[#EDF0F2]/70 p-3">
                <div className="text-[10.5px] font-semibold text-[#536670]">
                  {copy.salvo.kpis.cost}
                </div>
                <div className="mt-1 text-sm font-bold text-[#202B2D]">
                  {activePolicy.costEfficiency}
                </div>
              </div>
            </div>

            {/* 3-Tier Finite Battery Magazine Bars */}
            <div className="space-y-2.5 rounded-xl border border-[#CDD6DC] bg-[#EDF0F2]/60 p-3.5">
              {copy.salvo.tiers.map((tier, idx) => {
                const pct = activePolicy.mags[idx] ?? 70;
                return (
                  <div key={tier.name}>
                    <div className="mb-1 flex items-center justify-between text-[11px]">
                      <span className="font-bold text-[#24343D]">{tier.name}</span>
                      <span className="text-[#536670]">{tier.range}</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#CDD6DC]">
                      <div
                        className="h-full rounded-full bg-[#202B2D] transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ── 03B MAP-AS-DASHBOARD: 3D REGIONAL CUTOUT & ATMOS SPYGLASS (APPENDED) ── */}
      <section className="mt-10 rounded-2xl border border-[#B7D36B]/20 bg-[#202B2D]/95 p-6 text-[#E9F2EA] shadow-[0_24px_64px_rgba(0,0,0,0.34)] md:p-8">
        <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div className="max-w-[62ch]">
            <div className="mb-2 inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.14em] uppercase text-[#B7D36B]">
              <Globe2 className="h-3.5 w-3.5" />
              <span>{copy.mapCutout.eyebrow}</span>
            </div>
            <h2
              className="mb-2.5 text-2xl font-bold text-[#E9F2EA] md:text-3xl"
              style={{
                fontFamily: isRTL
                  ? 'var(--font-somar), "Geeza Pro", sans-serif'
                  : "var(--font-playfair), Georgia, serif",
              }}
            >
              {copy.mapCutout.title}
            </h2>
            <p className="text-sm leading-relaxed text-[#B7CAC4]">{copy.mapCutout.sub}</p>
          </div>

          <button
            type="button"
            onClick={() => setZoomedSim("mapcutout")}
            className="inline-flex cursor-pointer items-center gap-1.5 self-start rounded-lg border border-[#B7D36B]/35 bg-[#304044]/75 px-3.5 py-2 text-xs font-bold text-[#E9F2EA] transition-all hover:border-[#B7D36B] hover:bg-[#304044] lg:self-end"
          >
            <Maximize2 className="h-3.5 w-3.5 text-[#B7D36B]" />
            <span>{simMeta.mapcutout.expand}</span>
          </button>
        </div>

        {/* Repeating Motion 3D Cutout & Atmos Spyglass Showcase */}
        <div className="overflow-hidden rounded-xl border border-white/15 bg-[#071018] shadow-[0_22px_54px_rgba(0,0,0,0.48)]">
          <div
            dir="ltr"
            className="flex items-center justify-between gap-3 border-b border-white/10 bg-[#121D22] px-4 py-2.5"
          >
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
            </div>
            <div className="truncate rounded-md border border-white/10 bg-[#0b1318] px-3 py-1 font-mono text-[11px] font-medium text-[#B7CAC4]">
              {simMeta.mapcutout.windowTitle}
            </div>
            <span className="hidden items-center gap-1.5 rounded border border-[#B7D36B]/35 bg-[#B7D36B]/10 px-2 py-0.5 font-mono text-[10px] font-bold text-[#B7D36B] sm:inline-flex">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#B7D36B]" />
              {simMeta.mapcutout.badge}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setZoomedSim("mapcutout")}
            className="group relative block w-full cursor-zoom-in overflow-hidden text-start"
            aria-label={simMeta.mapcutout.expand}
          >
            <EmadLiveMapLoop
              src={simMeta.mapcutout.src}
              alt={simMeta.mapcutout.alt}
            />
          </button>
        </div>

        {/* 3 Map-as-Dashboard Capability Cards */}
        <div className="mt-5 grid grid-cols-1 gap-3.5 md:grid-cols-3">
          {copy.mapCutout.cards.map((card, idx) => (
            <div
              key={card.title}
              className="rounded-xl border border-white/12 bg-[#304044]/60 p-4"
            >
              <div className="mb-1.5 flex items-center gap-2">
                <span className="font-mono text-[10.5px] font-bold text-[#B7D36B]">
                  {isRTL ? ["٠١", "٠٢", "٠٣"][idx] : `0${idx + 1}`}
                </span>
                <h3 className="text-sm font-bold text-[#E9F2EA]">{card.title}</h3>
              </div>
              <p className="text-xs leading-relaxed text-[#B7CAC4]">{card.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── 04 UNIFIED MAPPING + 3D SIMULATION BRIDGE CARDS ── */}
      <section className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2">
        {copy.bridge.map((item, idx) => (
          <article
            key={item.num}
            className={`rounded-2xl border p-6 shadow-[0_20px_50px_rgba(0,0,0,0.24)] ${
              idx === 0
                ? "border-[#CDD6DC] bg-[#FBFCFD] text-[#24343D]"
                : "border-white/12 bg-[#202B2D] text-[#E9F2EA]"
            }`}
          >
            <div className="mb-3 flex items-center gap-2.5">
              <span
                className={`rounded px-2 py-0.5 font-mono text-[11px] font-bold ${
                  idx === 0
                    ? "bg-[#202B2D] text-[#B7D36B]"
                    : "bg-[#B7D36B] text-[#202B2D]"
                }`}
              >
                {item.num}
              </span>
              <span
                className={`text-[11px] font-bold tracking-[0.12em] uppercase ${
                  idx === 0 ? "text-[#2C626B]" : "text-[#B7D36B]"
                }`}
              >
                {item.tag}
              </span>
            </div>
            <h3 className="mb-2 text-xl font-bold">{item.title}</h3>
            <p
              className={`text-sm leading-relaxed ${
                idx === 0 ? "text-[#536670]" : "text-[#B7CAC4]"
              }`}
            >
              {item.desc}
            </p>
          </article>
        ))}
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
          <button
            type="button"
            onClick={onSwitchToWahb}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#FDF4E3]/25 bg-[#054A47]/70 px-4 py-2 text-xs font-semibold text-[#FDF4E3] transition-colors hover:border-[#e63946] hover:text-white"
          >
            <span className="text-[#FDF4E3]/60">{copy.switchPrompt}:</span>
            <span>{copy.switchCta}</span>
          </button>
        </div>
      </footer>

      {/* ── FULLSCREEN LIGHTBOX FOR 2X RETINA 3D WEBGL CAPTURES ── */}
      {zoomedSim && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setZoomedSim(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/88 p-4 backdrop-blur-sm md:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[92vh] w-full max-w-[1440px] overflow-hidden rounded-2xl border border-white/15 bg-[#071018] shadow-2xl"
          >
            <div
              dir="ltr"
              className="flex items-center justify-between gap-3 border-b border-white/10 bg-[#121D22] px-4 py-2.5"
            >
              <div className="flex items-center gap-2 font-mono text-xs text-[#E9F2EA]">
                <span className="h-2 w-2 rounded-full bg-[#B7D36B]" />
                <span>{simMeta[zoomedSim].windowTitle}</span>
              </div>
              <button
                type="button"
                onClick={() => setZoomedSim(null)}
                aria-label="Close"
                className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-semibold text-[#E9F2EA] hover:bg-white/15"
              >
                <X className="h-3.5 w-3.5" />
                <span>ESC</span>
              </button>
            </div>
            <img
              src={simMeta[zoomedSim].src}
              alt={simMeta[zoomedSim].alt}
              className="block max-h-[calc(92vh-48px)] w-full object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
