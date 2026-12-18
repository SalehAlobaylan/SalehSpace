import { NextResponse } from "next/server";

import { getClientIp } from "@/lib/clientIp";
import { hashIp } from "@/lib/ipHash";
import {
  getPublicInterestSummary,
  isValidIntent,
  isValidProductId,
  recordProductInterest,
  removeProductInterest,
} from "@/lib/productInterests";
import { trackVisitor } from "@/lib/visitors";

export const runtime = "nodejs";

const cooldown = new Map<string, number>();
const COOLDOWN_MS = 400;
const MAX_KEYS = 4_000;

function isCooledDown(key: string): boolean {
  const now = Date.now();
  const last = cooldown.get(key);
  if (last && now - last < COOLDOWN_MS) return true;
  if (cooldown.size >= MAX_KEYS) {
    const entries = [...cooldown.entries()].sort((a, b) => a[1] - b[1]);
    for (let i = 0; i < Math.ceil(entries.length / 2); i++) cooldown.delete(entries[i][0]);
  }
  cooldown.set(key, now);
  return false;
}

export async function GET(request: Request) {
  try {
    const summary = await getPublicInterestSummary(request.headers);
    return NextResponse.json(summary, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("GET /api/product-interest failed:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    let body: {
      productId?: unknown;
      intent?: unknown;
      locale?: unknown;
      contact?: unknown;
      note?: unknown;
      path?: unknown;
    } = {};

    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    if (!isValidProductId(body.productId)) {
      return NextResponse.json({ error: "Invalid productId" }, { status: 400 });
    }
    if (!isValidIntent(body.intent)) {
      return NextResponse.json({ error: "Invalid intent" }, { status: 400 });
    }

    const ipHash = hashIp(getClientIp(request.headers));
    if (ipHash && isCooledDown(`${ipHash}:${body.productId}`)) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    const locale = body.locale === "en" ? "en" : "ar";
    const contact =
      typeof body.contact === "string" && body.contact.trim()
        ? body.contact.trim().slice(0, 160)
        : null;
    const note =
      typeof body.note === "string" && body.note.trim()
        ? body.note.trim().slice(0, 500)
        : null;
    const path =
      typeof body.path === "string" && body.path.trim()
        ? body.path.trim().slice(0, 500)
        : `/${locale}`;

    const result = await recordProductInterest(request.headers, {
      productId: body.productId,
      intent: body.intent,
      locale,
      contact,
      note,
    });

    // Also record in visit_events so it integrates with real-time clicks & active visitors
    // eslint-disable-next-line @typescript-eslint/no-floating-promises
    trackVisitor(request.headers, {
      path,
      kind: "click",
      meta: {
        action: "product_interest",
        label: `${body.productId}:${body.intent}`,
        product: body.productId,
        intent: body.intent,
        hasContact: Boolean(contact),
      },
    }).catch((err) => console.error("product_interest visit_events tracking failed:", err));

    return NextResponse.json({
      saved: result.saved,
      count: result.count,
      intents: result.intents,
      productId: body.productId,
      intent: body.intent,
      hasContact: Boolean(contact),
      hasNote: Boolean(note),
    });
  } catch (error) {
    console.error("POST /api/product-interest failed:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const url = new URL(request.url);
    let body: { productId?: unknown; locale?: unknown; path?: unknown } = {};
    try {
      body = await request.json();
    } catch {
      // Allow query-param fallback (?productId=...)
    }

    const productId = body.productId ?? url.searchParams.get("productId");
    if (!isValidProductId(productId)) {
      return NextResponse.json({ error: "Invalid productId" }, { status: 400 });
    }

    const ipHash = hashIp(getClientIp(request.headers));
    if (ipHash && isCooledDown(`${ipHash}:${productId}`)) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    const locale = body.locale === "en" ? "en" : "ar";
    const path =
      typeof body.path === "string" && body.path.trim()
        ? body.path.trim().slice(0, 500)
        : `/${locale}`;

    const result = await removeProductInterest(request.headers, productId);

    // eslint-disable-next-line @typescript-eslint/no-floating-promises
    trackVisitor(request.headers, {
      path,
      kind: "click",
      meta: {
        action: "product_interest_unvote",
        label: productId,
        product: productId,
      },
    }).catch((err) =>
      console.error("product_interest_unvote visit_events tracking failed:", err)
    );

    return NextResponse.json({
      removed: result.removed,
      count: result.count,
      intents: result.intents,
      productId,
    });
  } catch (error) {
    console.error("DELETE /api/product-interest failed:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
