import type { CommitStory, StoryCategory } from "./commitStoryTypes";

type KnownProjectEntry = {
  en: string;
  ar: string;
  taglineEn?: string;
  taglineAr?: string;
};

const KNOWN_PROJECTS: Record<string, KnownProjectEntry> = {
  "c4isr-systems": {
    en: "EMAD Defense Systems",
    ar: "أنظمة عماد الدفاعية",
    taglineEn: "Geospatial intelligence & 3D defense simulation workspace",
    taglineAr: "منصة خرائط للسياق العام والاستخبارات والمحاكاة ثلاثية الأبعاد",
  },
  "c4isr-system": {
    en: "EMAD Defense Systems",
    ar: "أنظمة عماد الدفاعية",
    taglineEn: "Geospatial intelligence & 3D defense simulation workspace",
    taglineAr: "منصة خرائط للسياق العام والاستخبارات والمحاكاة ثلاثية الأبعاد",
  },
  emad: {
    en: "EMAD Defense Systems",
    ar: "أنظمة عماد الدفاعية",
    taglineEn: "Geospatial intelligence & 3D defense simulation workspace",
    taglineAr: "منصة خرائط للسياق العام والاستخبارات والمحاكاة ثلاثية الأبعاد",
  },
  dawha: {
    en: "Dawha Genealogy Platform",
    ar: "منصة دوحة لعلوم الأنساب",
    taglineEn: "Arabic tribal genealogy & historical cartography platform",
    taglineAr: "منصة عربية لتتبّع أنساب القبائل وربط كل ادعاء بمصدره",
  },
  "feed-lab": {
    en: "Wahb App",
    ar: "تطبيق وهب",
    taglineEn: "Local studio for diagnosing and tuning Wahb feeds",
    taglineAr: "استوديو محلي لفحص وتشخيص خلاصات وهب للأخبار والبودكاست",
  },
  wahb: {
    en: "Wahb App",
    ar: "تطبيق وهب",
    taglineEn: "Production social & news platform powered by a 7-signal ranking engine",
    taglineAr: "منصة تواصل وأخبار مبنية على محرك ترتيب بسبع إشارات",
  },
  salehspace: {
    en: "SalehSpace",
    ar: "مساحة صالح",
    taglineEn: "Personal portfolio and living build journal",
    taglineAr: "الموقع الشخصي ويوميات البناء المرئية",
  },
  silah: {
    en: "Silah Legal",
    ar: "صلة القانوني",
    taglineEn: "AI-assisted legal workspace for Saudi law firms",
    taglineAr: "بيئة عمل قانونية مدعومة بالذكاء الاصطناعي لمكاتب المحاماة في السعودية",
  },
};

function resolveKnownProject(repoName: string): KnownProjectEntry | null {
  const leaf = (repoName.includes("/") ? repoName.split("/").pop() || repoName : repoName)
    .toLowerCase()
    .trim();

  if (KNOWN_PROJECTS[leaf]) return KNOWN_PROJECTS[leaf];
  if (leaf.includes("c4isr") || leaf.includes("emad")) return KNOWN_PROJECTS["c4isr-systems"];
  if (leaf.includes("dawha")) return KNOWN_PROJECTS["dawha"];
  if (leaf.includes("wahb") || leaf.includes("feed-lab")) return KNOWN_PROJECTS["wahb"];
  if (leaf.includes("silah")) return KNOWN_PROJECTS["silah"];
  return null;
}

export function getKnownProjectMeta(
  repoName: string,
  locale: "en" | "ar"
): { name: string; tagline: string | null; isKnown: boolean } {
  const known = resolveKnownProject(repoName);
  if (known) {
    return {
      name: locale === "ar" ? known.ar : known.en,
      tagline:
        locale === "ar"
          ? known.taglineAr ?? known.taglineEn ?? null
          : known.taglineEn ?? null,
      isKnown: true,
    };
  }
  return {
    name: titleCaseSlug(repoName),
    tagline: null,
    isKnown: false,
  };
}

const CATEGORY_LABELS: Record<StoryCategory, { en: string; ar: string }> = {
  architecture: { en: "Architecture", ar: "معمارية" },
  feature: { en: "Feature", ar: "ميزة" },
  security: { en: "Security", ar: "أمان" },
  performance: { en: "Performance", ar: "أداء" },
  ui: { en: "UI", ar: "واجهة" },
  infra: { en: "Infra", ar: "بنية تحتية" },
  ai: { en: "AI", ar: "ذكاء اصطناعي" },
};

function titleCaseSlug(slug: string): string {
  const leaf = slug.includes("/") ? slug.split("/").pop() || slug : slug;
  return leaf
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
    .trim();
}

export function formatProjectName(
  story: Pick<CommitStory, "repo_name" | "project_name" | "project_name_ar">,
  locale: "en" | "ar"
): string {
  const known = resolveKnownProject(story.repo_name);
  if (known) {
    return locale === "ar" ? known.ar : known.en;
  }

  if (locale === "ar" && story.project_name_ar?.trim()) {
    return story.project_name_ar.trim();
  }
  if (locale === "en" && story.project_name?.trim()) {
    return story.project_name.trim();
  }

  return titleCaseSlug(story.repo_name);
}

export function formatCategoryLabel(
  category: StoryCategory,
  locale: "en" | "ar"
): string {
  const entry = CATEGORY_LABELS[category];
  if (!entry) return category;
  return locale === "ar" ? entry.ar : entry.en;
}

export function formatFilesCount(count: number, locale: "en" | "ar"): string {
  return locale === "ar" ? `${count} ملف` : `${count} files`;
}

export function formatVolumeLabel(
  volumeLabel: string | null | undefined,
  version: number,
  locale: "en" | "ar"
): string {
  const trimmed = volumeLabel?.trim();
  if (locale === "ar") {
    if (!trimmed || /^vol\.?\s*\d+$/i.test(trimmed)) {
      return `العدد ${version}`;
    }
    return trimmed;
  }
  return trimmed || `Vol. ${version}`;
}

export function formatClippingsSummary(
  storyCount: number,
  projectCount: number,
  locale: "en" | "ar"
): string {
  if (locale === "ar") {
    const storiesPart =
      storyCount === 1
        ? "قصاصة واحدة"
        : storyCount === 2
          ? "قصاصتان"
          : storyCount >= 3 && storyCount <= 10
            ? `${storyCount} قصاصات`
            : `${storyCount} قصاصة`;
    const projectsPart =
      projectCount === 1
        ? "مشروع واحد"
        : projectCount === 2
          ? "مشروعان"
          : projectCount >= 3 && projectCount <= 10
            ? `${projectCount} مشاريع`
            : `${projectCount} مشروع`;
    return `${storiesPart} · ${projectsPart}`;
  }
  const sWord = storyCount === 1 ? "clipping" : "clippings";
  const pWord = projectCount === 1 ? "project" : "projects";
  return `${storyCount} ${sWord} · ${projectCount} ${pWord}`;
}
