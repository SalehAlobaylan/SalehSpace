import "server-only";

import { createHash, timingSafeEqual } from "node:crypto";
import { isAuthenticatedRequest } from "./adminSession";

function hashToken(value: string): Buffer {
  return createHash("sha256").update(value, "utf8").digest();
}

function safeTokenEqual(provided: string, expected: string): boolean {
  return timingSafeEqual(hashToken(provided), hashToken(expected));
}

export interface McpAuthResult {
  authorized: boolean;
  status?: 401 | 503;
  error?: string;
  authMode?: "mcp_bearer" | "admin_session";
}

/**
 * Authenticates requests to /api/admin/mcp.
 *
 * Security invariants:
 * 1. Never falls back to short ADMIN_PIN as a Bearer token.
 * 2. Requires a dedicated high-entropy MCP_ADMIN_TOKEN for Bearer auth,
 *    comparing SHA-256 digests via timingSafeEqual (constant-time, length-safe).
 * 3. Allows an existing signed admin session cookie (`auth_session`) for
 *    same-origin admin UI diagnostics without ever exposing MCP_ADMIN_TOKEN to browsers.
 * 4. Fails closed if MCP_ADMIN_TOKEN is unset and no valid admin session is present.
 */
export function verifyMcpRequest(request: Request): McpAuthResult {
  const configuredToken = process.env.MCP_ADMIN_TOKEN?.trim() || "";
  const authHeader = request.headers.get("authorization");

  if (authHeader?.startsWith("Bearer ")) {
    if (!configuredToken) {
      return {
        authorized: false,
        status: 503,
        error:
          "MCP_ADMIN_TOKEN is not configured on this server. Set a high-entropy MCP_ADMIN_TOKEN in .env and Vercel Environment Variables.",
      };
    }

    const provided = authHeader.slice(7).trim();
    if (provided && safeTokenEqual(provided, configuredToken)) {
      return { authorized: true, authMode: "mcp_bearer" };
    }

    return {
      authorized: false,
      status: 401,
      error: "Invalid Bearer token for /api/admin/mcp.",
    };
  }

  // Allow signed browser admin session cookie (e.g., Clippings Studio test panel)
  if (isAuthenticatedRequest(request)) {
    return { authorized: true, authMode: "admin_session" };
  }

  if (!configuredToken) {
    return {
      authorized: false,
      status: 503,
      error:
        "MCP_ADMIN_TOKEN is not configured on this server. Set MCP_ADMIN_TOKEN in .env and Vercel Environment Variables.",
    };
  }

  return {
    authorized: false,
    status: 401,
    error: "Unauthorized. Provide Authorization: Bearer <MCP_ADMIN_TOKEN>.",
  };
}
