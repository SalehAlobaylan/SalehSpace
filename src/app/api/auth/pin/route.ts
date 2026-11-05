import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";

import { getClientIp } from "@/lib/clientIp";
import { hashIp } from "@/lib/ipHash";
import { issueSession } from "@/lib/adminSession";
import { getDbOrNull } from "@/lib/db";

const MAX_ATTEMPTS = 5;
const LOCKOUT_DURATION = 15 * 60 * 1000; // 15 minutes
// In-memory fallback when DB is not configured. DB is the source of truth when available.
const attemptStore = new Map<string, { count: number; lockedUntil?: number }>();

async function getAttempts(ipHash: string | null, memKey: string): Promise<{ count: number; lockedUntil: number | null }> {
  const db = getDbOrNull();
  if (!db) {
    const mem = attemptStore.get(memKey);
    return { count: mem?.count ?? 0, lockedUntil: mem?.lockedUntil ?? null };
  }
  // No salt in production → fail closed to memory-only; never store raw IPs.
  if (!ipHash) {
    const mem = attemptStore.get(memKey);
    return { count: mem?.count ?? 0, lockedUntil: mem?.lockedUntil ?? null };
  }
  try {
    const [row] = await db<{ attempts: number; locked_until: Date | null }[]>`
      SELECT attempts, locked_until FROM login_attempts WHERE ip_hash = ${ipHash}
    `;
    return { count: row?.attempts ?? 0, lockedUntil: row?.locked_until ? new Date(row.locked_until).getTime() : null };
  } catch {
    const mem = attemptStore.get(memKey);
    return { count: mem?.count ?? 0, lockedUntil: mem?.lockedUntil ?? null };
  }
}

async function recordFailure(ipHash: string | null, memKey: string): Promise<void> {
  const db = getDbOrNull();
  const now = new Date();
  if (!db || !ipHash) {
    const current = attemptStore.get(memKey) || { count: 0 };
    current.count += 1;
    if (current.count >= MAX_ATTEMPTS) current.lockedUntil = Date.now() + LOCKOUT_DURATION;
    attemptStore.set(memKey, current);
    return;
  }
  try {
    await db`
      INSERT INTO login_attempts (ip_hash, attempts, locked_until, last_attempt_at)
      VALUES (${ipHash}, 1, NULL, ${now})
      ON CONFLICT (ip_hash) DO UPDATE SET
        attempts = login_attempts.attempts + 1,
        locked_until = CASE
          WHEN login_attempts.attempts + 1 >= ${MAX_ATTEMPTS}
          THEN ${new Date(Date.now() + LOCKOUT_DURATION)}
          ELSE login_attempts.locked_until END,
        last_attempt_at = EXCLUDED.last_attempt_at
    `;
  } catch (error) {
    console.error("Failed to persist login attempt:", error);
  }
}

async function clearAttempts(ipHash: string | null, memKey: string): Promise<void> {
  attemptStore.delete(memKey);
  const db = getDbOrNull();
  if (!db) return;
  try {
    if (ipHash) await db`DELETE FROM login_attempts WHERE ip_hash = ${ipHash}`;
  } catch {
    // best effort
  }
}

async function logAttempt(ipHash: string | null, success: boolean, userAgent: string | null): Promise<void> {
  const db = getDbOrNull();
  if (!db) return;
  try {
    await db`
      INSERT INTO login_audit_log (ip_hash, success, user_agent)
      VALUES (${ipHash}, ${success}, ${userAgent})
    `;
  } catch (error) {
    console.error("Failed to write login audit log:", error);
  }
}

function constantTimeEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export async function POST(request: Request) {
  try {
    const { pin } = await request.json();
    const ip = getClientIp(request.headers);
    const ipHash = hashIp(ip);
    const memKey = ipHash ?? ip ?? "unknown";
    const userAgent = request.headers.get("user-agent") || null;

    const attempts = await getAttempts(ipHash, memKey);
    if (attempts.lockedUntil && Date.now() < attempts.lockedUntil) {
      return NextResponse.json(
        { success: false, error: "Too many attempts. Please try again later." },
        { status: 429 }
      );
    }

    const adminPin = process.env.ADMIN_PIN;
    if (!adminPin) {
      console.error("ADMIN_PIN not configured");
      return NextResponse.json(
        { success: false, error: "Authentication not configured" },
        { status: 500 }
      );
    }

    if (typeof pin !== "string" || !constantTimeEquals(pin, adminPin)) {
      await recordFailure(ipHash, memKey);
      if (ipHash) await logAttempt(ipHash, false, userAgent);
      return NextResponse.json(
        { success: false, error: "Incorrect PIN" },
        { status: 401 }
      );
    }

    await clearAttempts(ipHash, memKey);
    if (ipHash) await logAttempt(ipHash, true, userAgent);
    await issueSession();

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Auth error:", error);
    return NextResponse.json(
      { success: false, error: "Authentication failed" },
      { status: 500 }
    );
  }
}
