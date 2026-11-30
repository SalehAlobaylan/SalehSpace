# SalehSpace — Agent & Design Guidelines

## 1. Mobile-First Priority
- **Most visitors arrive from mobile previews** (X, LinkedIn, WhatsApp on ~375–430px portrait screens).
- Every layout, header, drawer, and interactive canvas must be designed and verified for **mobile portrait first**, then expanded gracefully for desktop (`lg+`).
- On mobile:
  - Keep the top header to **2 tight rows maximum** (Row 1: Identity + Nav + compact language toggle; Row 2: single-line labeled Socials). Never let the header wrap into 3 rows.
  - Give the **Clippings visual canvas at least ~48–50% of the mobile viewport height** with zero ugly letterbox bars and zero wasted empty space below the story card.
  - Support direct single-tap raycasting (no hover dependency), thumb-sized tap targets (`>= 44×44px`), horizontal swipe/pan navigation, and `env(safe-area-inset-bottom)` for iOS.

## 2. Visual & Brand Identity
- **Palette:** Sunlit teal (`#0B7A75` → `#0E8A84`) with luminous turquoise (`#40E0D0`), warm cream (`#FDF4E3` / `#FDF8EE`), and honey gold (`#FFB703`). Avoid dark muddy greens and heavy shadows.
- **Instant Access Rule:** Identity, clearly labeled Socials (`GitHub · LinkedIn · Twitter · Email`), `Overview / Products`, and `EN / ع` language switcher must always stay immediately accessible in the top bar.
- **Clippings Artwork:** Warm, joyful, adult editorial *ligne claire* ink-and-watercolor illustrations (never kids' crayon style, never floating islands, never text/labels in artwork).
- **Single Cross-Device Artwork Ratio:** Prefer **`4:3` or `1:1` (square / near-square)** as the unified single-asset ratio so one illustration fills ~50% of a mobile screen without letterboxing while fitting the desktop right-hand stage cleanly (avoid maintaining separate desktop + mobile artwork).
- **Directed Three.js:** Keep interactivity minimal and purposeful (choreographed camera pan/zoom, zero `OrbitControls` free-flight clutter).

## 3. Bilingual & Admin Rules
- Full **English (LTR)** and **Arabic (RTL)** parity across all public UI and gestures.
- Single unified stealth admin entry point (invisible non-pointer double-click before the header name, or `Option + Shift + A`) protected by `ADMIN_PIN` (`auth_session`), linking **Clippings Studio** (`/admin/clippings`) and **Stats** (`/[Locale]/admin/stats`).
- Never track `/admin` routes in visitor analytics.

## 4. Clippings (`قصاصات`) Editorial & Bilingual Normalization
- **Title Pattern:** `[Concrete New Capability]` + `[How it joins or elevates the product]` (6–9 words, ≤ 58 chars EN / ≤ 62 chars AR). Never use raw changelog prefixes (`Add X`, `Update Y`) or raw repo slugs.
- **2-Sentence Explanation Blueprint (38–55 words total):**
  - **Sentence 1 (Craft + User Surface):** One light technical anchor + 2–3 vivid domain nouns, bridged directly to what a user or operator can now do.
  - **Sentence 2 (Conceptual Bridge → Payoff):** State the higher-level connection, closing with a consequence connector (`so users can...` / `فيصبح بإمكان...`) and a tangible outcome in one place.
- **Anti-Code-Leakage Rules:** Never include raw URL routes (`/places`), internal component/class names (`AtlasCanvas`), commit SHAs, file counts, or PR/QA jargon (`endpoint`, `refactor`, `e2e harness`).
- **Natural Native Arabic & Anti-Calque Rules:** Draft Arabic natively from the real feature facts—never translate English idioms word-for-word. Use active verbs (`أُضيفت... تتيح... يربط... فيصبح بإمكان...`) and concrete nouns; ban empty filler (`لوحة أنظف`, `بسلاسة`, `بثقة`, `عرض متماسك`, `في تدفق متصل`) and literal calques (`التغذية` → `الخلاصة`/`البيانات الحيّة`, `المستهلكين` → `المستخدمين`, `واعٍ بالصلاحيات` → `بحسب صلاحيات كل مستخدم`, `بأجزاء متحركة أقل` → `بتعقيد أقل وسهولة أكبر في الإدارة`, `ادعاء نسبي` → `معلومة نسب`). Keep universal technical names (`Go`, `Python`, `3D`, `OpenSky`, `Monte Carlo`, `AI`) cleanly in Latin script where natural.
- **Gold-Standard Reference Example:**
  - EN: *"3D Defense Simulation Engine Joins the Map Workbench"* — *"A new standalone Go service simulates radar coverage, threats, and shrapnel in 3D, while the map workbench lets operators place assets and launch replays directly from the atlas. This ties tactical simulation to real geography, so scenarios can be configured on the map and their 3D outcomes inspected in one place."*
  - AR: *"محرك محاكاة دفاعية ثلاثي الأبعاد ينضم إلى مساحة عمل الخريطة"* — *"أُضيفت خدمة مستقلة مكتوبة بلغة Go تحاكي تغطية الرادار والتهديدات والشظايا في بيئة 3D، مع واجهة تشغيل مبنية على الخريطة تتيح للمشغّلين نشر الأصول وإطلاق عمليات الإعادة. يربط هذا المحاكاة التكتيكية بالجغرافيا الفعلية، فيصبح بإمكان المستخدم إعداد السيناريوهات على الخريطة واستعراض نتائجها ثلاثية الأبعاد في مكان واحد."*
- **Project & Metadata Normalization (`src/lib/clippingDisplay.ts`):** Keep raw `repo_name` internally for grouping/hover, while displaying normalized bilingual names (`c4isr-systems` → `EMAD Defense Systems` / `أنظمة عماد الدفاعية`, `dawha` → `Dawha Genealogy Platform` / `منصة دوحة لعلوم الأنساب`, `feed-lab` and any Wahb-related repo → `Wahb App` / `تطبيق وهب`) paired with a 1-line `project_tagline` / `project_tagline_ar` explaining what the project is for first-time visitors.
- **Focused Clipping Card Hierarchy:** Lead with a prominent **Project Name + 1-line Project Tagline** header, followed by the editorial title, 2-sentence story, and **2–3 scannable `highlights` / `highlights_ar`** takeaways. Omit noisy developer metadata (category tags, raw diff counts, and GitHub commit links) from the focused card.
- **Automated Deep Context Pipeline:** Both `scripts/syncCommitStories.mjs` and `src/lib/clippingEnricher.ts` (backing `/admin/clippings` → **Analyze Repo & Translate** / **Normalize All (EN+AR)**) read public `PRODUCT.md` + `README.md` + real commit messages/subsystems from GitHub and generate `project_name`, `project_name_ar`, `project_tagline`, `project_tagline_ar`, `title`, `explanation`, `title_ar`, `explanation_ar`, `highlights`, and `highlights_ar` automatically (skipping repo/commit fetches for private repos).
