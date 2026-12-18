import "server-only";

import { getDbOrNull } from "./db";
import { getClientIp, getGeoFromHeaders, parseDevice } from "./clientIp";
import { hashIp, shortHash } from "./ipHash";

export const PRODUCT_IDS = ["wahb", "silah", "emad", "dawha"] as const;
export type ProductId = (typeof PRODUCT_IDS)[number];

export const INTEREST_INTENTS = ["try", "demo", "partner", "follow"] as const;
export type InterestIntent = (typeof INTEREST_INTENTS)[number];

export interface PublicInterestSummary {
  counts: Record<ProductId, number>;
  intents: Record<ProductId, Record<InterestIntent, number>>;
  mine: Partial<
    Record<
      ProductId,
      {
        intent: InterestIntent;
        hasContact: boolean;
        hasNote: boolean;
      }
    >
  >;
}

export interface ProductInterestBreakdown {
  productId: ProductId;
  total: number;
  inRange: number;
  withContact: number;
  intents: Record<InterestIntent, number>;
}

export interface RecentProductInterest {
  id: number;
  productId: ProductId;
  intent: InterestIntent;
  visitor: string;
  locale: string;
  contact: string | null;
  note: string | null;
  country: string | null;
  device: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdminProductInterestStats {
  totalAllTime: number;
  totalInRange: number;
  withContactAllTime: number;
  uniqueInterested: number;
  byProduct: ProductInterestBreakdown[];
  recent: RecentProductInterest[];
}

let tableReadyPromise: Promise<void> | null = null;

export async function ensureProductInterestsTable(): Promise<boolean> {
  const db = getDbOrNull();
  if (!db) return false;
  if (!tableReadyPromise) {
    tableReadyPromise = (async () => {
      await db`
        CREATE TABLE IF NOT EXISTS product_interests (
          id BIGSERIAL PRIMARY KEY,
          product_id TEXT NOT NULL CHECK (product_id IN ('wahb', 'silah', 'emad', 'dawha')),
          intent TEXT NOT NULL CHECK (intent IN ('try', 'demo', 'partner', 'follow')),
          ip_hash TEXT NOT NULL,
          locale TEXT NOT NULL DEFAULT 'ar',
          contact TEXT,
          note TEXT,
          country TEXT,
          device TEXT,
          is_bot BOOLEAN NOT NULL DEFAULT FALSE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          UNIQUE (product_id, ip_hash)
        )
      `;
      await db`
        CREATE INDEX IF NOT EXISTS idx_product_interests_product_created
        ON product_interests (product_id, created_at DESC)
      `;
      await db`
        CREATE INDEX IF NOT EXISTS idx_product_interests_created
        ON product_interests (created_at DESC)
      `;
    })().catch((err) => {
      tableReadyPromise = null;
      throw err;
    });
  }
  try {
    await tableReadyPromise;
    return true;
  } catch (err) {
    console.error("ensureProductInterestsTable failed:", err);
    return false;
  }
}

export function isValidProductId(v: unknown): v is ProductId {
  return typeof v === "string" && (PRODUCT_IDS as readonly string[]).includes(v);
}

export function isValidIntent(v: unknown): v is InterestIntent {
  return typeof v === "string" && (INTEREST_INTENTS as readonly string[]).includes(v);
}

function emptyCounts(): Record<ProductId, number> {
  return { wahb: 0, silah: 0, emad: 0, dawha: 0 };
}

function emptyIntentCounts(): Record<InterestIntent, number> {
  return { try: 0, demo: 0, partner: 0, follow: 0 };
}

function emptyAllIntents(): Record<ProductId, Record<InterestIntent, number>> {
  return {
    wahb: emptyIntentCounts(),
    silah: emptyIntentCounts(),
    emad: emptyIntentCounts(),
    dawha: emptyIntentCounts(),
  };
}

export function emptyAdminProductInterestStats(): AdminProductInterestStats {
  return {
    totalAllTime: 0,
    totalInRange: 0,
    withContactAllTime: 0,
    uniqueInterested: 0,
    byProduct: PRODUCT_IDS.map((productId) => ({
      productId,
      total: 0,
      inRange: 0,
      withContact: 0,
      intents: emptyIntentCounts(),
    })),
    recent: [],
  };
}

export async function getPublicInterestSummary(headers: Headers): Promise<PublicInterestSummary> {
  const db = getDbOrNull();
  const counts = emptyCounts();
  const intents = emptyAllIntents();
  const mine: PublicInterestSummary["mine"] = {};

  if (!db) return { counts, intents, mine };
  const ready = await ensureProductInterestsTable();
  if (!ready) return { counts, intents, mine };

  try {
    const countRows = await db<{ product_id: ProductId; intent: InterestIntent; count: number }[]>`
      SELECT product_id, intent, COUNT(*)::int AS count
      FROM product_interests
      WHERE NOT is_bot
      GROUP BY product_id, intent
    `;
    for (const row of countRows) {
      if (isValidProductId(row.product_id) && isValidIntent(row.intent)) {
        intents[row.product_id][row.intent] = row.count;
        counts[row.product_id] += row.count;
      }
    }

    const ipHash = hashIp(getClientIp(headers));
    if (ipHash) {
      const myRows = await db<
        { product_id: ProductId; intent: InterestIntent; has_contact: boolean; has_note: boolean }[]
      >`
        SELECT
          product_id,
          intent,
          (contact IS NOT NULL AND length(trim(contact)) > 0) AS has_contact,
          (note IS NOT NULL AND length(trim(note)) > 0) AS has_note
        FROM product_interests
        WHERE ip_hash = ${ipHash}
      `;
      for (const row of myRows) {
        if (isValidProductId(row.product_id) && isValidIntent(row.intent)) {
          mine[row.product_id] = {
            intent: row.intent,
            hasContact: row.has_contact,
            hasNote: row.has_note,
          };
        }
      }
    }
  } catch (err) {
    console.error("getPublicInterestSummary failed:", err);
  }

  return { counts, intents, mine };
}

export async function recordProductInterest(
  headers: Headers,
  input: {
    productId: ProductId;
    intent: InterestIntent;
    locale?: string | null;
    contact?: string | null;
    note?: string | null;
  }
): Promise<{ saved: boolean; count: number; intents: Record<InterestIntent, number> }> {
  const db = getDbOrNull();
  if (!db) return { saved: false, count: 0, intents: emptyIntentCounts() };

  const ready = await ensureProductInterestsTable();
  if (!ready) return { saved: false, count: 0, intents: emptyIntentCounts() };

  const ip = getClientIp(headers);
  const ipHash = hashIp(ip);
  if (!ipHash) return { saved: false, count: 0, intents: emptyIntentCounts() };

  const userAgent = headers.get("user-agent")?.trim().slice(0, 512) || null;
  const geo = getGeoFromHeaders(headers);
  const device = parseDevice(userAgent);
  const locale = input.locale === "en" ? "en" : "ar";
  const contact = input.contact?.trim().slice(0, 160) || null;
  const note = input.note?.trim().slice(0, 500) || null;

  await db`
    INSERT INTO product_interests (
      product_id, intent, ip_hash, locale, contact, note, country, device, is_bot, created_at, updated_at
    ) VALUES (
      ${input.productId}, ${input.intent}, ${ipHash}, ${locale}, ${contact}, ${note},
      ${geo.countryCode}, ${device.device}, ${device.isBot}, NOW(), NOW()
    )
    ON CONFLICT (product_id, ip_hash) DO UPDATE SET
      intent = EXCLUDED.intent,
      locale = EXCLUDED.locale,
      contact = COALESCE(EXCLUDED.contact, product_interests.contact),
      note = COALESCE(EXCLUDED.note, product_interests.note),
      country = COALESCE(EXCLUDED.country, product_interests.country),
      device = COALESCE(EXCLUDED.device, product_interests.device),
      is_bot = product_interests.is_bot OR EXCLUDED.is_bot,
      updated_at = NOW()
  `;

  const intentRows = await db<{ intent: InterestIntent; count: number }[]>`
    SELECT intent, COUNT(*)::int AS count
    FROM product_interests
    WHERE product_id = ${input.productId} AND NOT is_bot
    GROUP BY intent
  `;

  const intents = emptyIntentCounts();
  let total = 0;
  for (const row of intentRows) {
    if (isValidIntent(row.intent)) {
      intents[row.intent] = row.count;
      total += row.count;
    }
  }

  return { saved: true, count: total, intents };
}

export async function removeProductInterest(
  headers: Headers,
  productId: ProductId
): Promise<{ removed: boolean; count: number; intents: Record<InterestIntent, number> }> {
  const db = getDbOrNull();
  if (!db) return { removed: false, count: 0, intents: emptyIntentCounts() };

  const ready = await ensureProductInterestsTable();
  if (!ready) return { removed: false, count: 0, intents: emptyIntentCounts() };

  const ipHash = hashIp(getClientIp(headers));
  if (!ipHash) return { removed: false, count: 0, intents: emptyIntentCounts() };

  await db`
    DELETE FROM product_interests
    WHERE product_id = ${productId} AND ip_hash = ${ipHash}
  `;

  const intentRows = await db<{ intent: InterestIntent; count: number }[]>`
    SELECT intent, COUNT(*)::int AS count
    FROM product_interests
    WHERE product_id = ${productId} AND NOT is_bot
    GROUP BY intent
  `;

  const intents = emptyIntentCounts();
  let total = 0;
  for (const row of intentRows) {
    if (isValidIntent(row.intent)) {
      intents[row.intent] = row.count;
      total += row.count;
    }
  }

  return { removed: true, count: total, intents };
}

export async function getAdminProductInterestStats(
  rangeDays = 30
): Promise<AdminProductInterestStats> {
  const db = getDbOrNull();
  if (!db) return emptyAdminProductInterestStats();

  const ready = await ensureProductInterestsTable();
  if (!ready) return emptyAdminProductInterestStats();

  const days = Math.max(7, Math.min(180, Math.round(rangeDays)));

  try {
    const [totals] = await db<
      {
        total_all: number;
        total_range: number;
        with_contact: number;
        unique_interested: number;
      }[]
    >`
      SELECT
        COUNT(*) FILTER (WHERE NOT is_bot)::int AS total_all,
        COUNT(*) FILTER (WHERE NOT is_bot AND updated_at >= NOW() - make_interval(days => ${days}))::int AS total_range,
        COUNT(*) FILTER (WHERE NOT is_bot AND contact IS NOT NULL AND length(trim(contact)) > 0)::int AS with_contact,
        COUNT(DISTINCT ip_hash) FILTER (WHERE NOT is_bot)::int AS unique_interested
      FROM product_interests
    `;

    const breakdownRaw = await db<
      {
        product_id: ProductId;
        intent: InterestIntent;
        total: number;
        in_range: number;
        with_contact: number;
      }[]
    >`
      SELECT
        product_id,
        intent,
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE updated_at >= NOW() - make_interval(days => ${days}))::int AS in_range,
        COUNT(*) FILTER (WHERE contact IS NOT NULL AND length(trim(contact)) > 0)::int AS with_contact
      FROM product_interests
      WHERE NOT is_bot
      GROUP BY product_id, intent
    `;

    const byProductMap = new Map<ProductId, ProductInterestBreakdown>(
      PRODUCT_IDS.map((productId) => [
        productId,
        {
          productId,
          total: 0,
          inRange: 0,
          withContact: 0,
          intents: { try: 0, demo: 0, partner: 0, follow: 0 },
        },
      ])
    );

    for (const row of breakdownRaw) {
      const bucket = byProductMap.get(row.product_id);
      if (!bucket || !isValidIntent(row.intent)) continue;
      bucket.total += row.total;
      bucket.inRange += row.in_range;
      bucket.withContact += row.with_contact;
      bucket.intents[row.intent] += row.total;
    }

    const recentRaw = await db<
      Array<Omit<RecentProductInterest, "visitor"> & { ip_hash: string }>
    >`
      SELECT
        pi.id::int,
        pi.product_id AS "productId",
        pi.intent,
        pi.ip_hash::text AS ip_hash,
        pi.locale,
        pi.contact,
        pi.note,
        COALESCE(pi.country, v.country) AS country,
        COALESCE(pi.device, v.device) AS device,
        pi.created_at::text,
        pi.updated_at::text
      FROM product_interests pi
      LEFT JOIN visitors v ON v.ip_hash = pi.ip_hash
      WHERE NOT pi.is_bot
      ORDER BY pi.updated_at DESC
      LIMIT 50
    `;

    const recent: RecentProductInterest[] = recentRaw.map(({ ip_hash, ...row }) => ({
      ...row,
      visitor: shortHash(ip_hash),
    }));

    return {
      totalAllTime: totals?.total_all ?? 0,
      totalInRange: totals?.total_range ?? 0,
      withContactAllTime: totals?.with_contact ?? 0,
      uniqueInterested: totals?.unique_interested ?? 0,
      byProduct: PRODUCT_IDS.map((id) => byProductMap.get(id)!),
      recent,
    };
  } catch (err) {
    console.error("getAdminProductInterestStats failed:", err);
    return emptyAdminProductInterestStats();
  }
}
