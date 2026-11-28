import { timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";

import {
  getStorySyncContext,
  ingestCommitStories,
} from "@/lib/commitStories";
import type { IngestPayload } from "@/lib/commitStoryTypes";
import { DatabaseNotConfiguredError } from "@/lib/db";

export const runtime = "nodejs";

function constantTimeEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

function isAuthorized(request: Request): boolean {
  const secret = process.env.STORIES_INGEST_SECRET?.trim();
  if (!secret) return false; // fail closed

  const authHeader = request.headers.get("authorization") ?? "";
  const bearer = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";

  if (!bearer) return false;
  return constantTimeEquals(bearer, secret);
}

/**
 * GET /api/stories/ingest
 * Returns current sync cursor, known SHAs, latest Hero ledger, and Style Anchor URL
 * so the GitHub Action / CLI sync script stays stateless.
 */
export async function GET(request: Request) {
  try {
    if (!isAuthorized(request)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const context = await getStorySyncContext();
    return NextResponse.json(context);
  } catch (error) {
    if (error instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: "DATABASE_URL is not configured" },
        { status: 503 }
      );
    }
    console.error("GET /api/stories/ingest failed:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}

/**
 * POST /api/stories/ingest
 * Persists normalized commit stories, raw commit audit rows, and Hero snapshots,
 * then revalidates the bilingual homepages.
 */
export async function POST(request: Request) {
  try {
    if (!isAuthorized(request)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await request.json()) as IngestPayload;
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const result = await ingestCommitStories(body);

    revalidatePath("/en");
    revalidatePath("/ar");

    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    if (error instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: "DATABASE_URL is not configured" },
        { status: 503 }
      );
    }
    console.error("POST /api/stories/ingest failed:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
