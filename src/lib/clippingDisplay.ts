import type { CommitStory, StoryCategory } from "./commitStoryTypes";

const KNOWN_PROJECTS: Record<string, { en: string; ar: string }> = {
  "c4isr-systems": { en: "EMAD", ar: "عماد" },
  emad: { en: "EMAD", ar: "عماد" },
  dawha: { en: "Dawha", ar: "دوحة" },
  "feed-lab": { en: "Wahb Feed Lab", ar: "مختبر وهب" },
  wahb: { en: "Wahb", ar: "وهب" },
  salehspace: { en: "SalehSpace", ar: "مساحة صالح" },
  silah: { en: "Silah Legal", ar: "صلة القانوني" },
};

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
  if (locale === "ar" && story.project_name_ar?.trim()) {
    return story.project_name_ar.trim();
  }
  if (locale === "en" && story.project_name?.trim()) {
    return story.project_name.trim();
  }

  const key = story.repo_name.toLowerCase().trim();
  const known = KNOWN_PROJECTS[key];
  if (known) {
    return locale === "ar" ? known.ar : known.en;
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
