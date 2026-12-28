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
- **Clippings Artwork & Per-Volume Art Style + World Diversity:** Never lock volumes to a single drawing medium (like French *ligne claire* watercolor) or a single biome (like desert/sandstone). **Every volume must explore a fresh art style, medium, energy, and world pattern** — freely rotating across cinematic anime, stylized 3D isometric indie game diorama, bold digital graphic-novel cutaway, HD-2D pixel art, animated-feature cartoon, mid-century risograph, painterly gouache, or editorial *ligne claire*. Only keep the functional invariants: full-bleed `4:3`, strictly zero text/letters/numbers/labels, crisp landmark separation, and high visual craft (no floating islands).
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

## 5. Admin MCP Control Plane (`/api/admin/mcp`) & Parity Rule
- **Mandatory MCP-First Parity Rule:** Every admin action in SalehSpace (Clippings Studio, Living Mural Volumes, Repo Sources, Stats, or any future admin capability) **must be controllable via `/api/admin/mcp`**. Whenever an agent or developer adds a new admin feature or discovers an admin action that lacks an MCP tool (for example, deleting or renumbering a volume, replacing a mural image, or retroactively purging clippings from excluded repos), they **must**:
  1. Implement the underlying server function and register the MCP tool in `src/app/api/admin/mcp/route.ts` with strict Zod validation and MCP `annotations` (`readOnlyHint`, `idempotentHint`, `openWorldHint`, `destructiveHint`).
  2. Document the new tool and any edge-case guardrails in this section.
- **Endpoint & Auth (`src/lib/mcpAuth.ts`):** Stateless Streamable HTTP JSON-RPC at `https://salehspace.dev/api/admin/mcp` (or `http://localhost:3000/api/admin/mcp`). Protected by a dedicated high-entropy `MCP_ADMIN_TOKEN` Bearer token (SHA-256 + `timingSafeEqual`; never falls back to `ADMIN_PIN`; fails closed with `503`/`401`), plus signed admin session cookies for browser diagnostics.
- **Registered Admin MCP Tools (18):**
  - **Inspect (`readOnlyHint`):** `get_clippings_overview` (supports `filter`: `all` | `unassigned` | `placed` | `unplaced` | `missing_ar` | `skipped`), `get_clipping`, `get_creative_prompt` (defaults to `scope: "unassigned"`), `get_site_stats`
  - **Clippings Copy & Cleanup:** `normalize_clippings` (batched `limit <= 10` for Vercel timeouts), `update_clipping_copy`, `set_clipping_skipped` (mark/restore low-signal clippings so they stay out of future volumes without disabling the repo), `delete_clipping`, `purge_excluded_clippings` (retroactively enforces `RepoFetchPolicy` with `dryRun: true` default)
  - **Living Mural & Volumes:** `build_next_volume` (1-tap server-side automated builder: unassigned deduplication + EN/AR normalization + parallel 3-candidate generation + Vision critique + draft R2 upload + Vision beacon placement — also wired to the **Auto-Build Next** button in Clippings Studio for mobile/phone use), `create_volume_from_image` (draft-first, `storyScope: "unassigned"` default, HTTPS URL or `<= 3.2 MB` base64), `replace_volume_image`, `auto_locate_beacons` (scoped, `preserveManual: true`, `dryRun`, blocks silent `fallback-spread`), `update_volume_beacons` (`mode: "merge"` default, validates story IDs, collision repulsion), `set_volume_status` (pre-flight publish checks), `delete_volume` (transactional FK cleanup + optional version compaction), `renumber_volumes` (two-pass `1..N` compaction)
  - **Sources:** `manage_repo_sources` (atomic read-modify-write policy updates)
- **Required Safety Invariants:**
  - Validate UUIDs before Postgres `::uuid` casts; accept either `heroId` or numeric `version` on volume tools.
  - Default beacon edits to `merge` (never silently wipe existing pins) and default new volumes to `draft`.
  - Block SSRF targets (localhost, loopback, RFC1918, metadata IPs) on `imageUrl` fetches, check `VERCEL=1` + R2 config before writing images, and verify PNG/JPEG/WebP magic bytes.
  - Revalidate `/en`, `/ar`, and `/api/stories` after every public-facing mutation.

## 6. Official Living Mural Volume Creation Workflow
Every new Living Mural Volume (whether triggered by a human or any coding/MCP agent) must follow this official end-to-end workflow:
1. **Cross-Volume Deduplication First:** Call `get_clippings_overview(filter="unassigned")` to pull only clippings that have **never been featured in any non-archived volume** (`featured_on_versions: []`) and are not marked `is_skipped: true`. Never silently recycle commits from an earlier volume.
2. **Skip Low-Signal Commits Cleanly:** If a specific commit isn't worthy of a mural landmark (while keeping its repository enabled overall), mark it with `set_clipping_skipped(storyId, skipped=true)` (or the eye-off toggle in Clippings Studio) so it never reappears in future volumes or public feeds.
3. **Verify Bilingual Readiness:** Confirm all candidate clippings have `ar_ready: true` (running `normalize_clippings` on any missing Arabic copy first).
4. **3-Candidate Art Direction & Visual Critique (Distinct Style & Energy Per Volume):** Before uploading to R2, inspect prior volumes and generate **3 genuinely different art styles/mediums, energies, and worlds** (e.g., cinematic anime vs. stylized 3D isometric indie game diorama vs. bold digital graphic-novel cutaway vs. HD-2D pixel art vs. cartoon vs. risograph — full-bleed 4:3, strictly zero text/letters/numbers/labels). Never repeat the same drawing medium or desert/sandstone taste across consecutive volumes. Upload **all 3 candidates** to R2 and store them in `world_state_ledger.candidates` so Saleh can inspect and switch between them directly in Clippings Studio. Visually inspect and score all 3 on:
   - **Landmark separation:** Every clipping gets a clean visual pocket so beacons don't crowd on mobile portrait (~393px).
   - **Artifact cleanliness:** Strictly zero stray text, fake map lettering, UI HUD, or visual distortions.
   - **Zoom readability:** Each landmark still frames cleanly at `2.0x–2.2x` camera zoom.
   - **Visual originality & craft:** Fresh art style, energy, and world distinct from prior volumes with high visual craft and full-bleed edge-to-edge composition.
5. **Draft Upload & Exact Beacon Placement:** Upload **only the winning mural** via `create_volume_from_image(status="draft", ...)` and anchor every clipping to its exact visual landmark via `update_volume_beacons` (or `auto_locate_beacons` followed by visual verification).
6. **Review & Publish:** Present the draft in Clippings Studio for final visual sign-off, then promote live via `set_volume_status(status="published")`.

