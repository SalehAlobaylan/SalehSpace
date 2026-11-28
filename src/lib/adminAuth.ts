import "server-only";

import { timingSafeEqual } from "node:crypto";
import {
  clearSession,
  getAdminSession,
  isAuthenticatedRequest,
  issueSession,
} from "./adminSession";

function safeEqual(aStr: string, bStr: string): boolean {
  const a = Buffer.from(aStr);
  const b = Buffer.from(bStr);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/**
 * Verifies the user's simple ADMIN_PIN passcode (matching existing SalehSpace admin),
 * while also accepting STORIES_INGEST_SECRET for CLI/automation callers.
 */
export function verifyAdminPasscode(provided: string | null | undefined): boolean {
  const input = provided?.trim();
  if (!input) return false;

  const pin = process.env.ADMIN_PIN?.trim();
  if (pin && safeEqual(input, pin)) return true;

  const ingestSecret = process.env.STORIES_INGEST_SECRET?.trim();
  if (ingestSecret && safeEqual(input, ingestSecret)) return true;

  return false;
}

export async function issueClippingsAdminSession(): Promise<void> {
  await issueSession();
}

export async function clearClippingsAdminSession(): Promise<void> {
  await clearSession();
}

export async function isAdminAuthenticated(request?: Request): Promise<boolean> {
  // 1) Support Bearer token for GitHub Actions / CLI calls
  const authHeader = request?.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    if (verifyAdminPasscode(token)) return true;
  }

  // 2) Reuse the exact existing SalehSpace admin session cookie (`auth_session`)
  if (request && isAuthenticatedRequest(request)) {
    return true;
  }
  return getAdminSession();
}
