# SalehSpace

## Tech Stack

<p align="left">
  <img src="https://skillicons.dev/icons?i=nextjs" alt="Next.js" height="50" />
  <img src="https://skillicons.dev/icons?i=tailwindcss" alt="Tailwind CSS" height="50" />
  <img src="https://avatars.githubusercontent.com/u/139895814?s=200&v=4" alt="ShadCN UI" height="50" />
  <img src="https://skillicons.dev/icons?i=postgres" alt="PostgreSQL" height="50" />
  <img src="https://skillicons.dev/icons?i=docker" alt="Docker" height="50" />
</p>

## Main colors for the website:

- Dark Turquoise #045C5A
- Lightweight Beige #F6E5C6 (For font)

---

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
```

Then Open [http://localhost:3000](http://localhost:3000) with your browser

## Database Setup

This project now serves posts, blogs, and visitor stats from this repo using PostgreSQL-compatible SQL, which is ready for Neon.

1. Create a `.env` file from `.env.example`
2. Set `DATABASE_URL` to your Neon connection string
3. Run the SQL in `db/schema.sql` against your database
4. Start the app with `nvm use 22 && npm run dev`

## Social Media Post Management

This project includes a CLI script to fetch content from Twitter/X and LinkedIn posts and manage them in `public/posts.json`.

### Usage

#### Fetch a single post

```bash
# Just fetch and display
npm run get:post -- --url https://x.com/username/status/123456789

# Fetch and store in posts.json
npm run get:post -- --url https://x.com/username/status/123456789 --store

# Store with custom title and ID
npm run get:post -- --url https://x.com/username/status/123456789 --store --title "My Post" --id "custom-id"
```

#### Fetch multiple posts at once

```bash
npm run get:post -- --url https://x.com/user/status/123 --url https://linkedin.com/posts/user-post --store
```

#### Update all existing posts

```bash
# Refresh excerpts for all posts in posts.json
npm run sync:posts
```

### Supported Platforms

- **Twitter/X**: Uses oEmbed API (public posts) or Twitter API v2 (if `TWITTER_BEARER_TOKEN` is set)
- **LinkedIn**: Uses Open Graph meta tags for basic content extraction

### Environment Variables

- `TWITTER_BEARER_TOKEN` (optional): For richer Twitter data via API v2

### CLI Options

- `--url <url>`: Post URL (can be repeated for multiple posts)
- `--store`: Save to `public/posts.json`
- `--title <title>`: Custom title for the post
- `--id <id>`: Custom ID for the post
- `--update-existing`: Update all existing posts in posts.json
- `--force`: Force update even if content is empty

## Clippings (`قصاصات`) Pipeline & Bilingual Normalization

The **Clippings** (`قصاصات`) showcase turns GitHub work sessions into bilingual (English + Arabic) editorial stories anchored onto a Three.js living panoramic mural.

- **Database Migrations:** Run `npm run db:migrate:stories` to apply `db/004-commit-stories.sql` through `db/007-clippings-arabic-i18n.sql` (`title_ar`, `explanation_ar`, `project_name`, `project_name_ar`).
- **Automated Sync:** `npm run sync:stories` polls pushed repositories, reads public README context from GitHub, and uses DeepSeek (`deepseek-chat`, OpenAI fallback) to generate normalized EN + AR titles, 2-sentence editorial explanations, and human project names (`c4isr-systems` → `EMAD` / `عماد`, `dawha` → `Dawha` / `دوحة`, `feed-lab` → `Wahb Feed Lab` / `مختبر وهب`).
- **Clippings Studio (`/admin/clippings`):** Manage Volumes, drag/auto-detect mural beacons, manually edit EN + AR copy, or run 1-click **Analyze Repo & Translate** and **Normalize All (EN+AR)** via `/api/admin/clippings/stories`.
- **Editorial Standard:** Full writing blueprint, anti-code-leakage rules, and the canonical EN/AR reference example live in `AGENTS.md` (Section 4).

## Admin MCP Control Plane (`/api/admin/mcp`)

All SalehSpace admin operations (Clippings Studio, Living Mural volumes, bilingual EN/AR normalization, Vision beacons, Repo Sources policy, and visitor analytics) are exposed over Streamable HTTP MCP at `/api/admin/mcp`, secured with `Authorization: Bearer <MCP_ADMIN_TOKEN>`.

- **MCP-First Parity Rule:** Any admin workflow or capability added to SalehSpace must be controllable through `/api/admin/mcp` and documented in the tool guide.
- **Full Guide, 18-Tool Inventory & Official Volume Workflow:** See `AGENTS.md` (Sections 5 & 6) for auth requirements, all registered MCP tools (including `build_next_volume` and the 1-tap **Auto-Build Next** button in Clippings Studio for mobile/phone use), cross-volume deduplication (`unassigned` / `is_skipped`), and the 3-candidate mural art direction & critique workflow.
