import "server-only";

import type { CommitStory } from "./commitStoryTypes";

export interface RepoContextSummary {
  fullName: string;
  description: string | null;
  language: string | null;
  topics: string[];
  productDocExcerpt: string | null;
  readmeExcerpt: string | null;
}

export interface CommitContextSummary {
  messages: string[];
  touchedAreas: string[];
}

export interface NormalizedClippingCopy {
  project_name: string;
  project_name_ar: string;
  project_tagline: string;
  project_tagline_ar: string;
  title: string;
  explanation: string;
  title_ar: string;
  explanation_ar: string;
  highlights: string[];
  highlights_ar: string[];
  provider: string;
}

function getGithubHeaders(): Record<string, string> {
  const token =
    process.env.GH_ACCOUNT_TOKEN?.trim() || process.env.GITHUB_TOKEN?.trim();
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "SalehSpace-Clippings/1.0",
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

async function fetchRawRepoFile(
  fullName: string,
  filePath: string,
  headers: Record<string, string>,
  maxChars: number
): Promise<string | null> {
  try {
    const res = await fetch(
      `https://api.github.com/repos/${fullName}/contents/${encodeURIComponent(filePath)}`,
      {
        headers: { ...headers, Accept: "application/vnd.github.raw+json" },
        cache: "no-store",
      }
    );
    if (!res.ok) return null;
    const text = (await res.text()).replace(/\r\n/g, "\n").trim();
    return text ? text.slice(0, maxChars) : null;
  } catch {
    return null;
  }
}

export async function fetchGithubRepoContext(
  repoName: string,
  isPrivate: boolean
): Promise<RepoContextSummary | null> {
  if (isPrivate) return null;

  const owner = process.env.GITHUB_USERNAME?.trim() || "SalehAlobaylan";
  const fullName = repoName.includes("/") ? repoName : `${owner}/${repoName}`;
  const headers = getGithubHeaders();

  try {
    const [metaRes, readmeRes, productDoc, scopeDoc] = await Promise.all([
      fetch(`https://api.github.com/repos/${fullName}`, {
        headers,
        cache: "no-store",
      }),
      fetch(`https://api.github.com/repos/${fullName}/readme`, {
        headers: { ...headers, Accept: "application/vnd.github.raw+json" },
        cache: "no-store",
      }),
      fetchRawRepoFile(fullName, "PRODUCT.md", headers, 1800),
      fetchRawRepoFile(fullName, "EMAD_CURRENT_SCOPE.md", headers, 1200),
    ]);

    const meta = metaRes.ok
      ? ((await metaRes.json()) as {
          description?: string | null;
          language?: string | null;
          topics?: string[];
        })
      : null;

    const readmeText = readmeRes.ok
      ? (await readmeRes.text()).replace(/\r\n/g, "\n").trim().slice(0, 1800)
      : null;

    const productDocExcerpt =
      [productDoc, scopeDoc].filter(Boolean).join("\n\n---\n\n").slice(0, 2200) ||
      null;

    return {
      fullName,
      description: meta?.description ?? null,
      language: meta?.language ?? null,
      topics: Array.isArray(meta?.topics) ? meta.topics : [],
      productDocExcerpt,
      readmeExcerpt: readmeText || null,
    };
  } catch (err) {
    console.warn(`fetchGithubRepoContext(${fullName}) failed:`, err);
    return null;
  }
}

export async function fetchCommitContext(
  repoName: string,
  commitShas: string[],
  isPrivate: boolean
): Promise<CommitContextSummary | null> {
  if (isPrivate || !commitShas?.length) return null;

  const owner = process.env.GITHUB_USERNAME?.trim() || "SalehAlobaylan";
  const fullName = repoName.includes("/") ? repoName : `${owner}/${repoName}`;
  const headers = getGithubHeaders();

  const messages: string[] = [];
  const areaCounts = new Map<string, number>();

  for (const sha of commitShas.slice(0, 3)) {
    try {
      const res = await fetch(
        `https://api.github.com/repos/${fullName}/commits/${encodeURIComponent(sha)}`,
        { headers, cache: "no-store" }
      );
      if (!res.ok) continue;
      const data = (await res.json()) as {
        commit?: { message?: string };
        files?: Array<{ filename?: string }>;
      };
      if (data.commit?.message) {
        messages.push(data.commit.message.trim().slice(0, 400));
      }
      for (const f of data.files || []) {
        if (!f.filename) continue;
        const parts = f.filename.split("/");
        const area = parts.length >= 2 ? `${parts[0]}/${parts[1]}` : parts[0];
        areaCounts.set(area, (areaCounts.get(area) || 0) + 1);
      }
    } catch {
      // skip individual commit fetch errors
    }
  }

  const touchedAreas = [...areaCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([area]) => area);

  if (messages.length === 0 && touchedAreas.length === 0) return null;
  return { messages, touchedAreas };
}

function cleanHighlights(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter(Boolean)
    .slice(0, 3);
}

export async function normalizeAndTranslateClipping(
  story: CommitStory,
  repoContext?: RepoContextSummary | null,
  commitContext?: CommitContextSummary | null
): Promise<NormalizedClippingCopy> {
  const useDeepSeek = Boolean(process.env.DEEPSEEK_API_KEY?.trim());
  const apiKey = useDeepSeek
    ? process.env.DEEPSEEK_API_KEY?.trim()
    : process.env.OPENAI_API_KEY?.trim();

  if (!apiKey) {
    throw new Error(
      "Neither DEEPSEEK_API_KEY nor OPENAI_API_KEY is configured for normalization."
    );
  }

  const baseUrl = useDeepSeek
    ? process.env.DEEPSEEK_BASE_URL?.replace(/\/+$/, "") ||
      "https://api.deepseek.com/v1"
    : process.env.OPENAI_BASE_URL?.replace(/\/+$/, "") ||
      "https://api.openai.com/v1";
  const model = useDeepSeek
    ? process.env.DEEPSEEK_MODEL?.trim() || "deepseek-chat"
    : process.env.OPENAI_TEXT_MODEL?.trim() || "gpt-4.1-mini";
  const provider = useDeepSeek ? `DeepSeek (${model})` : `OpenAI (${model})`;

  const contextBlock = repoContext
    ? [
        `Repository: ${repoContext.fullName}`,
        repoContext.description ? `Description: ${repoContext.description}` : null,
        repoContext.language ? `Primary Language: ${repoContext.language}` : null,
        repoContext.topics.length
          ? `Topics: ${repoContext.topics.join(", ")}`
          : null,
        repoContext.productDocExcerpt
          ? `PRODUCT / SCOPE DOC:\n${repoContext.productDocExcerpt}`
          : null,
        repoContext.readmeExcerpt
          ? `README EXCERPT:\n${repoContext.readmeExcerpt}`
          : null,
      ]
        .filter(Boolean)
        .join("\n")
    : `Repository: ${story.repo_name}${story.is_private ? " (Private — keep details generic)" : ""}`;

  const commitBlock = commitContext
    ? [
        commitContext.messages.length
          ? `Commit Messages:\n${commitContext.messages.map((m) => `- ${m}`).join("\n")}`
          : null,
        commitContext.touchedAreas.length
          ? `Primary Subsystems Touched: ${commitContext.touchedAreas.join(", ")}`
          : null,
      ]
        .filter(Boolean)
        .join("\n")
    : null;

  const systemPrompt = `You are a bilingual (English + Arabic) editorial writer for Saleh Alobaylan's personal portfolio ("SalehSpace"), in a section called "Clippings" (قصاصات — Build Journal / يوميات البناء).

Your job is to turn a GitHub commit clipping plus its real repository product docs and commit context into crisp, concrete, human bilingual copy in strict JSON:
{
  "project_name": "clean human English project name from the repo/PRODUCT.md (use 'EMAD Defense Systems' for c4isr-systems, 'Dawha Genealogy Platform' for dawha, 'Wahb App' for feed-lab or any Wahb-related repo — never a raw hyphenated repo slug)",
  "project_name_ar": "اسم المشروع النظيف بالعربية (استخدم: 'أنظمة عماد الدفاعية' لـ c4isr-systems، 'منصة دوحة لعلوم الأنساب' لـ dawha، 'تطبيق وهب' لـ feed-lab أو أي مستودع مرتبط بوهب)",
  "project_tagline": "1 concise English line (max 78 chars) explaining what this project itself is for a first-time visitor",
  "project_tagline_ar": "سطر عربي واحد مختصر وواضح (بحد أقصى 82 حرفاً) يشرح للزائر لأول مرة ما هو هذا المشروع نفسه",
  "title": "concrete English headline (6–9 words, max 58 chars): [Exact New Capability] + [Where/How it fits the product]",
  "explanation": "exactly 2 concrete English sentences (35–55 words total). Sentence 1: what was actually built and what a user/operator can now do on screen. Sentence 2: what real problem this solves or workflow it unifies, ending in a tangible practical outcome. Zero vague fluff.",
  "title_ar": "عنوان عربي واضح ومباشر (5–9 كلمات، بحد أقصى 62 حرفاً) يعبّر عن الميزة الحقيقية بلغة عربية طبيعية غير مترجمة حرفياً",
  "explanation_ar": "جملتان عربيتان واضحتان ومترابطتان (35–55 كلمة إجمالاً) مكتوبتان بعربية أصلية سليمة كأن مهندساً عربياً يشرح عمله لزميله — وليست ترجمة حرفية للإنجليزية. الجملة الأولى: ما الذي بُني فعلياً وماذا يتيح للمستخدم. الجملة الثانية: ما المشكلة التي يحلّها أو كيف يوحّد العمل في مكان واحد بنتيجة ملموسة.",
  "highlights": ["3 short, concrete English takeaways (4–8 words each) of what this update unlocks — zero code jargon"],
  "highlights_ar": ["3 نقاط عربية قصيرة وملموسة (3–7 كلمات لكل نقطة) تلخّص ما يستفيد منه المستخدم — بصياغة عربية طبيعية"]
}

GOLD-STANDARD REFERENCE (match this exact clarity, concreteness, and natural Arabic):
{
  "project_name": "EMAD Defense Systems",
  "project_name_ar": "أنظمة عماد الدفاعية",
  "project_tagline": "Geospatial intelligence & 3D defense simulation workspace",
  "project_tagline_ar": "منصة خرائط للسياق العام والاستخبارات والمحاكاة ثلاثية الأبعاد",
  "title": "3D Defense Simulation Engine Joins the Map Workbench",
  "explanation": "A new standalone Go service simulates radar coverage, threats, and shrapnel in 3D, while the map workbench lets operators place assets and launch replays directly from the atlas. This ties tactical simulation to real geography, so scenarios can be configured on the map and their 3D outcomes inspected in one place.",
  "title_ar": "محرك محاكاة دفاعية ثلاثي الأبعاد ينضم إلى مساحة عمل الخريطة",
  "explanation_ar": "أُضيفت خدمة مستقلة مكتوبة بلغة Go تحاكي تغطية الرادار والتهديدات والشظايا في بيئة 3D، مع واجهة تشغيل مبنية على الخريطة تتيح للمشغّلين نشر الأصول وإطلاق عمليات الإعادة. يربط هذا المحاكاة التكتيكية بالجغرافيا الفعلية، فيصبح بإمكان المستخدم إعداد السيناريوهات على الخريطة واستعراض نتائجها ثلاثية الأبعاد في مكان واحد.",
  "highlights": ["3D radar, threat & shrapnel simulation", "Place defense assets directly on the map", "Interactive 3D scenario replays"],
  "highlights_ar": ["محاكاة ثلاثية الأبعاد للرادار والتهديدات", "نشر الأصول الدفاعية مباشرة على الخريطة", "إعادة تفاعلية لنتائج السيناريوهات"]
}

CRITICAL ANTI-FLUFF & NATIVE ARABIC RULES:
1. NEVER translate English idioms word-for-word into Arabic. Draft Arabic natively from the real feature facts.
2. BANNED ARABIC CALQUES & MEANINGLESS FLUFF (never output these):
   - Never translate "feed/feeds" as «التغذية / التغذيات» → use «الخلاصة / الخلاصات» (for apps) or «البيانات الحيّة» (for live data streams).
   - Never translate "consumers" as «المستهلكين» → use «المستخدمين» or «حسابات المستخدمين».
   - Never write «واعٍ بالصلاحيات» ("permission-aware") → use «بحسب صلاحيات كل مستخدم».
   - Never write «بأجزاء متحركة أقل» ("fewer moving parts") → use «بتعقيد أقل وسهولة أكبر في الإدارة».
   - Never write «توجيه قائم على الأدوات» ("tool-based routing") or «مطابقة الميزانية» without plain meaning — explain what the user actually does, or omit opaque internal plumbing.
   - Never write «ادعاء نسبي» ("lineage claim") → use «معلومة نسب» or «رواية نسب».
   - Never pad sentences with empty filler like «لوحة أنظف», «عرض متماسك», «بسلاسة», «بثقة», «في تدفق متصل», «أذكى», «تمت إضافة», or «يقوم بـ».
3. ZERO raw code leakage: never include URL paths (/places), internal component/class names (AtlasCanvas), commit hashes, file counts, or PR/QA jargon (endpoint, refactor, e2e harness).
4. Keep universal technical names (Go, Python, 3D, OpenSky, Monte Carlo, AI) cleanly in Latin script where natural.
5. Ground every clipping in the real project context from PRODUCT.md and README when public. If private, keep details generic without revealing internal names.`;

  const userPrompt = [
    "=== REPOSITORY CONTEXT ===",
    contextBlock,
    commitBlock ? `\n=== COMMIT CONTEXT ===\n${commitBlock}` : null,
    "",
    "=== CURRENT CLIPPING ===",
    `Category: ${story.category}`,
    `Current Title (EN): ${story.title}`,
    `Current Explanation (EN): ${story.explanation}`,
    story.title_ar ? `Current Title (AR): ${story.title_ar}` : null,
    story.explanation_ar
      ? `Current Explanation (AR): ${story.explanation_ar}`
      : null,
  ]
    .filter(Boolean)
    .join("\n");

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      response_format: { type: "json_object" },
      temperature: 0.35,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(
      `Normalization LLM failed (${res.status}): ${errText.slice(0, 280)}`
    );
  }

  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = json.choices?.[0]?.message?.content;
  if (!content) throw new Error("Empty response from normalization LLM.");

  const parsed = JSON.parse(content) as Partial<NormalizedClippingCopy>;
  const project_name = (parsed.project_name || story.project_name || story.repo_name).trim();
  const project_name_ar = (parsed.project_name_ar || story.project_name_ar || project_name).trim();
  const project_tagline = (parsed.project_tagline || story.project_tagline || "").trim();
  const project_tagline_ar = (parsed.project_tagline_ar || story.project_tagline_ar || "").trim();
  const title = (parsed.title || story.title).trim();
  const explanation = (parsed.explanation || story.explanation).trim();
  const title_ar = (parsed.title_ar || "").trim();
  const explanation_ar = (parsed.explanation_ar || "").trim();
  const highlights = cleanHighlights(parsed.highlights);
  const highlights_ar = cleanHighlights(parsed.highlights_ar);

  if (!title_ar || !explanation_ar) {
    throw new Error("Normalization LLM did not return Arabic translation fields.");
  }

  return {
    project_name,
    project_name_ar,
    project_tagline,
    project_tagline_ar,
    title,
    explanation,
    title_ar,
    explanation_ar,
    highlights,
    highlights_ar,
    provider,
  };
}
