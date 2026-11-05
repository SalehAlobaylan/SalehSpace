import "server-only";

import { createHmac } from "node:crypto";

/** Server-side salt for hashing visitor/login IPs. Never falls back to an insecure value in production. */
export function getSiteSalt(): string | null {
  const salt = process.env.SITE_SALT?.trim();
  if (salt) return salt;
  if (process.env.NODE_ENV !== "production") return "insecure-dev-salt";
  return null;
}

/**
 * Deterministic, keyed hash of an IP address.
 * Returns null when SITE_SALT is missing in production — callers must fail closed (skip tracking/logging),
 * never store raw IPs as a fallback.
 */
export function hashIp(ip: string | null | undefined): string | null {
  if (!ip) return null;
  const salt = getSiteSalt();
  if (!salt) return null;
  return createHmac("sha256", salt).update(ip).digest("hex");
}

/** Short, display-safe identifier for a hashed IP. */
export function shortHash(hash: string | null | undefined): string {
  if (!hash) return "unknown";
  return `v:${hash.slice(0, 10)}`;
}
