# DESIGN.md — SalehSpace Design System

> **Visual Identity:** `03 · FLUID & ABSTRACT` — **Saleh Alobaylan (صالح العبيلان)**  
> **Primary Brand Color:** Electric Turquoise (`#40E0D0`)  
> **Target Stack:** Next.js 16 (App Router) · React 19 · Tailwind CSS v4 · ShadCN UI (`new-york`) · Lucide Icons · Recharts · Three.js  
> **Locales:** Bilingual `/en` (LTR) & `/ar` (RTL)

This file is the authoritative design specification for **SalehSpace**. All UI components, layouts, charts, 3D scenes, and brand assets in this repository should follow the tokens, typography, and component rules defined here.

---

## 1. Visual Direction & Philosophy

- **Core Aesthetic:** **Light Fluid & Abstract** — an airy, sunlit editorial canvas accented by expressive, layered translucent organic curves.
- **Tone:** Warm, clear, contemporary, and grounded — pairing editorial polish with understated engineering precision.
- **Primary vs. Surface Balance:** **Electric Turquoise (`#40E0D0`)** is the leading brand signature; **Sunlit Ivory (`#FDF4E3`)** is the primary daylight page canvas; **Sunlit Teal (`#0B7A75`)** is the primary ink and deep anchor.
- **Hard Guardrails (Do Not):**
  - Never use pure black (`#000000`) for brand typography or UI ink.
  - Never use literal architecture, compass, blueprint, or outer-space/nebula iconography.
  - Never use flat, opaque intersecting ribbon lines for background graphics — use soft, layered translucent waves.
  - Never include `مهندس برمجيات` in brand marks, headers, or identity lockups.

---

## 2. Color System & Tokens

### 2.1 Locked Palette (Turquoise-First)

| Priority | Token Name | Hex | RGB | Role in SalehSpace |
| :---: | :--- | :--- | :--- | :--- |
| **1 (Primary)** | `electric-turquoise` | `#40E0D0` | `64, 224, 208` | **Primary brand color** — active indicators, focus rings, first-name lockup highlights (`Saleh` / `صالح`), primary wave layers, chart primary series |
| **2 (Ink / Deep)** | `sunlit-teal` | `#0B7A75` | `11, 122, 117` | **Primary ink & dark anchor** — headings, body text, icons, logo calligraphy, inverted buttons, dark badges |
| **3 (Canvas)** | `sunlit-ivory` | `#FDF4E3` | `253, 244, 227` | **Primary page canvas** — main `body` background, inverted text on dark teal surfaces |
| **4 (Surface)** | `warm-sand` | `#EBDCC3` | `235, 220, 195` | **Secondary surface** — cards, panels, subtle hairline borders, input backgrounds, pill badges |
| **5 (Accent)** | `desert-terracotta` | `#D98A4E` | `217, 138, 78` | **Warm accent** — secondary subheads, warm hover highlights, chart secondary series, callout tags |

### 2.2 Semantic Surface & Ink Rules

- **Primary Reading Pair:** `Sunlit Teal (#0B7A75)` text on `Sunlit Ivory (#FDF4E3)` or `Warm Sand (#EBDCC3)`.
- **Muted / Secondary Text:** `rgba(11, 122, 117, 0.72)` on light surfaces.
- **Borders & Hairlines:** `rgba(11, 122, 117, 0.14)` for structural dividers; `rgba(64, 224, 208, 0.45)` for active/selected borders.
- **Electric Turquoise Legibility Rule:** Never use `#40E0D0` for small body text (`< 24px`) on light surfaces. Use `#40E0D0` for large display highlights (`24px+ bold`), wave backgrounds, active underlines, pills with dark `#0B7A75` text, focus rings, and data visualization accents.
- **Reversed Dark Surfaces:** Use `Sunlit Teal (#0B7A75)` as the fill with `Sunlit Ivory (#FDF4E3)` text and `Electric Turquoise (#40E0D0)` accents.

### 2.3 Target `src/app/globals.css` Theme Block

Replace legacy dark-teal tokens (`#045C5A`, `#013837`, `#FFB703`) in `src/app/globals.css` with:

```css
@import "tailwindcss";
@import "tw-animate-css";

@theme inline {
  /* Typography */
  --font-sans: var(--font-manrope), var(--font-thmanyah-sans), system-ui, sans-serif;
  --font-serif: var(--font-thmanyah-serif), Georgia, serif;
  --font-arabic: var(--font-thmanyah-sans), "SF Arabic", "Geeza Pro", sans-serif;
  --font-arabic-editorial: var(--font-thmanyah-serif), "Geeza Pro", serif;
  --font-mono: var(--font-jetbrains-mono), ui-monospace, monospace;

  /* Core Brand Palette (Turquoise-First) */
  --color-brand-primary: #40E0D0;
  --color-brand-teal: #0B7A75;
  --color-brand-ivory: #FDF4E3;
  --color-brand-sand: #EBDCC3;
  --color-brand-terracotta: #D98A4E;

  /* Semantic App Tokens */
  --color-bg-main: #FDF4E3;
  --color-bg-panel: #EBDCC3;
  --color-bg-deep: #0B7A75;
  --color-text-main: #0B7A75;
  --color-text-muted: rgba(11, 122, 117, 0.72);
  --color-accent: #40E0D0;
  --color-highlight: #D98A4E;
}

:root {
  --bg-main: #FDF4E3;
  --bg-panel: #EBDCC3;
  --bg-deep: #0B7A75;
  --text-main: #0B7A75;
  --text-muted: rgba(11, 122, 117, 0.72);
  --accent: #40E0D0;
  --highlight: #D98A4E;
  --border-subtle: rgba(11, 122, 117, 0.14);
  --border-active: rgba(64, 224, 208, 0.55);
}
```

---

## 3. Typography & Bilingual Rules (`/en` & `/ar`)

### 3.1 Font Stack & Next.js Loading (`src/app/layout.tsx`)

| Script / Role | Font Family | Source | CSS Variable |
| :--- | :--- | :--- | :--- |
| **English (Primary)** | **Manrope** (`400`, `500`, `600`, `700`) | `next/font/google` | `--font-manrope` |
| **Arabic (UI / Display)** | **Thmanyah Sans (خط ثمانية)** | `next/font/local` (`public/fonts/`) | `--font-thmanyah-sans` |
| **Arabic (Editorial)** | **Thmanyah Serif Text** | `next/font/local` (`public/fonts/`) | `--font-thmanyah-serif` |
| **Code & Metadata** | **JetBrains Mono** (`400`, `500`) | `next/font/google` | `--font-jetbrains-mono` |

> **Migration Note:** `src/app/layout.tsx` currently loads `Playfair_Display`, `Inter`, and `SOMAR`. Transition to `Manrope` + `Thmanyah Font` + `JetBrains_Mono` once the Thmanyah font files are placed in `public/fonts/`. Reserve Thmanyah *mursala* strokes sparingly for hero display headlines only.

### 3.2 Type Scale & Optical Parity

Scale Arabic text **1.05×–1.1×** larger than paired English text so both scripts carry equal visual weight across `/en` and `/ar` routes.

| Role | English (`Manrope`) | Arabic (`Thmanyah`) | Color |
| :--- | :--- | :--- | :--- |
| **Brand Lockup** | `36px–48px` · Bold · `-0.02em` | `40px–52px` · Bold · `1.2` lh | `#40E0D0` (first name) + `#0B7A75` (last name) |
| **Page Title (H1)** | `28px–36px` · Bold · `-0.02em` | `30px–40px` · Bold · `1.3` lh | `var(--text-main)` (`#0B7A75`) |
| **Section Heading (H2)** | `20px–24px` · SemiBold · `-0.015em` | `22px–26px` · Bold · `1.35` lh | `var(--text-main)` (`#0B7A75`) |
| **Subheading (H3)** | `16px–18px` · Medium | `18px–20px` · Medium · `1.45` lh | `var(--highlight)` (`#D98A4E`) or `var(--text-main)` |
| **Body Copy** | `15px–16px` · Regular · `1.6` lh | `17px–18px` · Regular · `1.75` lh | `var(--text-main)` (`#0B7A75`) |
| **UI Meta / Badges** | `12px–13px` · `JetBrains Mono` | `13px–14px` · `Thmanyah Sans` | `var(--text-muted)` |

### 3.3 RTL Handling

- Apply `dir="rtl"` and `lang="ar"` on `/ar` routes via `src/app/[Locale]/layout.tsx`.
- Prefer logical Tailwind utilities (`ps-*`, `pe-*`, `ms-*`, `me-*`, `text-start`, `text-end`, `rounded-s-*`) over physical `left`/`right` classes.
- Keep technical identifiers, GitHub repo names, code snippets, and hex tokens in `dir="ltr"` with `font-mono`.

---

## 4. Logo & Brand Lockup Usage

- **Primary Mark:** Arabic calligraphic **"صالح"** inside overlapping fluid crescent/wave strokes (`#0B7A75`, `#40E0D0`, `#D98A4E`). Store optimized web assets in `public/brand/` (e.g., `logo-primary.png` / `logo-primary.svg`, `logo-reversed.svg`, `favicon.ico`).
- **Clear Space:** Keep a buffer around the mark at least equal to the height of the **ح** loop.
- **Minimum Sizes:** `32px × 32px` in navigation bars and headers; simplify fine crescent tips for `16px` favicons.
- **Bilingual Lockup:**
  - Stacked hero lockup: **`صالح`** / **`Saleh`** in `#40E0D0`, **`العبيلان`** / **`Alobaylan`** in `#0B7A75`.
  - Inline nav lockup: `صالح العبيلان / Saleh Alobaylan` or localized to active route (`Saleh Alobaylan` on `/en`, `صالح العبيلان` on `/ar`).

---

## 5. Layout, Surfaces & Component Patterns

### 5.1 Surfaces & Elevation

- **Page Canvas:** Solid `Sunlit Ivory (#FDF4E3)` with subtle, low-opacity layered translucent wave washes in `#40E0D0`, `#0B7A75`, `#EBDCC3`, and `#D98A4E` behind hero or edge zones (never overpowering readable content).
- **Cards (`.post-card`, `.blog-card`, `.repo-card`):**
  - Default surface: `Warm Sand (#EBDCC3)` at `45%–65%` opacity (or `#F7ECD7` tinted ivory-sand) with a `1px solid rgba(11, 122, 117, 0.14)` hairline border and `rounded-xl` (`0.75rem`) radius.
  - Hover / Selected state: Elevated warm surface (`#FDF4E3` or `#F5E9D3`), `border-color: rgba(64, 224, 208, 0.65)`, subtle sunlit shadow (`0 12px 28px -8px rgba(11, 122, 117, 0.12)`), and `translateY(-2px)` lift.
- **Dark Accent Cards / Badges:** Solid `Sunlit Teal (#0B7A75)` with `Sunlit Ivory (#FDF4E3)` text and `Electric Turquoise (#40E0D0)` micro-accents.

### 5.2 Interactive Controls

- **Primary Button:** `bg-[#0B7A75] text-[#FDF4E3]` with `hover:bg-[#096460]` and a crisp `Electric Turquoise (#40E0D0)` focus ring (`focus-visible:ring-2 focus-visible:ring-[#40E0D0] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FDF4E3]`).
- **Primary Accent Button / Pill:** `bg-[#40E0D0] text-[#0B7A75] font-semibold` (high contrast dark teal ink on bright turquoise fill).
- **Secondary / Ghost Button:** `bg-transparent text-[#0B7A75] border border-[#0B7A75]/20 hover:bg-[#EBDCC3]/60`.
- **Tabs (`@radix-ui/react-tabs`):** Inactive tabs in `var(--text-muted)`; active tab in `#0B7A75` with a `2px` bottom indicator in `Electric Turquoise (#40E0D0)`.
- **Icons (`lucide-react`):** Default stroke width `1.75`, colored in `Sunlit Teal (#0B7A75)` or `Electric Turquoise (#40E0D0)` for active states.

### 5.3 Motion & Scrollbars

- **Easing:** Smooth, organic fluid curves (`cubic-bezier(0.22, 1, 0.36, 1)`), duration `250ms–500ms` for UI transitions and `18s–24s` for subtle ambient wave drift.
- **Reduced Motion:** Respect `@media (prefers-reduced-motion: reduce)` by disabling ambient wave float and carousel autoplay motion.
- **Custom Scrollbar:** Thin `6px` thumb in `rgba(11, 122, 117, 0.22)`, hovering to `rgba(64, 224, 208, 0.75)`.

---

## 6. Data Visualization & 3D Canvas Guidelines

### 6.1 Recharts Palette
Use the locked palette in priority order for charts and analytics:
1. Primary series: **Electric Turquoise (`#40E0D0`)**
2. Anchor / baseline series: **Sunlit Teal (`#0B7A75`)**
3. Secondary / warm comparison series: **Desert Terracotta (`#D98A4E`)**
4. Gridlines & axes: `rgba(11, 122, 117, 0.14)` with `JetBrains Mono` tick labels in `#0B7A75`.
5. Tooltips: `Sunlit Ivory (#FDF4E3)` background, `1px` `#0B7A75/20` border, crisp `#0B7A75` ink.

### 6.2 Three.js Scenes (`LivingMuralCanvas`, `CommitUniverseCanvas`)
- Favor warm daylight lighting (`#FDF4E3` ambient / sky tone) and translucent flowing color fields led by `#40E0D0`, `#0B7A75`, and `#D98A4E`.
- Keep generated commit-story visuals descriptive and language-agnostic (no embedded text) so bilingual `/en` and `/ar` captions overlay cleanly in the UI.

---

## 7. Implementation Checklist for PRs

- [ ] No pure black (`#000000`) text or borders introduced.
- [ ] **Electric Turquoise (`#40E0D0`)** leads primary highlights, active indicators, and wave accents without being used for small body copy on light backgrounds.
- [ ] All layouts tested in both `/en` (LTR) and `/ar` (RTL) with logical spacing utilities.
- [ ] Logo assets respect clear space and never sit full-color on dark unbadged backgrounds.
- [ ] Animations honor `prefers-reduced-motion`.
