import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const SESSION_COOKIE = "auth_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24; // 24h

function getSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret === "default-secret-change-me") {
    // Fall back to the PIN only to sign the session — never store the secret itself in the cookie.
    // In production you should set AUTH_SECRET; without it sessions still validate but are stable.
    return process.env.ADMIN_PIN || "change-me";
  }
  return secret;
}

/** Issues an HMAC-signed session token: v1.<exp>.<sig> — the cookie no longer equals the secret. */
export async function issueSession(): Promise<void> {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const payload = `v1.${exp}`;
  const sig = createHmac("sha256", getSecret()).update(payload).digest("base64url");
  const token = `${payload}.${sig}`;

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: SESSION_TTL_SECONDS,
    path: "/",
  });
}

export function validateSessionToken(token: string | null | undefined): boolean {
  if (!token) return false;
  try {
    const parts = token.split(".");
    if (parts.length !== 3 || parts[0] !== "v1") return false;
    const exp = Number(parts[1]);
    if (!Number.isFinite(exp) || exp <= Math.floor(Date.now() / 1000)) return false;
    const expected = createHmac("sha256", getSecret()).update(`v1.${exp}`).digest("base64url");
    const provided = parts[2];
    if (provided.length !== expected.length) return false;
    return timingSafeEqual(Buffer.from(provided), Buffer.from(expected));
  } catch {
    return false;
  }
}

export async function getAdminSession(): Promise<boolean> {
  try {
    const cookieStore = await cookies();
    return validateSessionToken(cookieStore.get(SESSION_COOKIE)?.value);
  } catch {
    return false;
  }
}

export async function clearSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

/** Checks a raw cookie header value (for use in API routes without await cookies()). */
export function isAuthenticatedRequest(request: Request): boolean {
  const cookieHeader = request.headers.get("cookie") || "";
  const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE}=([^;]*)`));
  const token = match ? decodeURIComponent(match[1]) : null;
  return validateSessionToken(token);
}
