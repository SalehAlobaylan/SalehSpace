import { isIP } from "node:net";

export interface GeoInfo {
  countryCode: string | null;
  region: string | null;
  city: string | null;
}

export interface DeviceInfo {
  device: "mobile" | "tablet" | "desktop" | "unknown";
  os: string | null;
  isBot: boolean;
}

function cleanIp(candidate: string | null | undefined): string | null {
  if (!candidate) return null;
  let ip = candidate.trim().split(",")[0]?.trim() ?? "";
  // Strip brackets [::1] and optional port 1.2.3.4:8080 (ipv4 only)
  if (ip.startsWith("[") && ip.includes("]")) {
    ip = ip.slice(1, ip.indexOf("]"));
  } else if (ip.split(":").length === 2 && !ip.includes("::")) {
    // possible ipv4:port
    const [host, port] = ip.split(":");
    if (port && /^\d+$/.test(port)) ip = host;
  }
  // Strip zone id fe80::1%eth0
  ip = ip.split("%")[0];
  ip = ip.trim().toLowerCase();
  if (!ip || !isIP(ip)) return null;
  return ip;
}

/** Single source of truth for client IP. Validates instead of trusting raw headers. */
export function getClientIp(headers: Headers): string | null {
  const forwardedFor = headers.get("x-forwarded-for");
  const fromForwarded = cleanIp(forwardedFor);
  if (fromForwarded) return fromForwarded;

  const realIp = cleanIp(headers.get("x-real-ip"));
  if (realIp) return realIp;
  return null;
}

/** Geo only from headers set by trusted edges (Vercel / Cloudflare). No external lookup needed. */
export function getGeoFromHeaders(headers: Headers): GeoInfo {
  const countryCode =
    headers.get("x-vercel-ip-country")?.trim().toUpperCase() ||
    headers.get("cf-ipcountry")?.trim().toUpperCase() ||
    null;
  const region = headers.get("x-vercel-ip-country-region")?.trim() || null;
  let city: string | null = null;
  const rawCity = headers.get("x-vercel-ip-city");
  if (rawCity) {
    try {
      city = decodeURIComponent(rawCity.trim());
    } catch {
      city = rawCity.trim();
    }
  }
  return {
    countryCode: countryCode && countryCode !== "XX" ? countryCode : null,
    region,
    city,
  };
}

export function parseDevice(userAgent: string | null | undefined): DeviceInfo {
  const ua = (userAgent || "").toLowerCase();
  const isBot =
    /\b(bot|crawl|spider|slurp|mediapartners|baidu|yandex|sogou|exabot|facebot|ia_archiver|ahrefs|semrush|mj12|dotbot|petalbot|gptbot|claudebot|bytespider)\b/.test(
      ua
    ) || ua.includes("headlesschrome");
  let device: DeviceInfo["device"] = "unknown";
  if (/ipad|tablet|kindle|playbook/.test(ua) || (/android/.test(ua) && !/mobile/.test(ua))) {
    device = "tablet";
  } else if (/mobile|iphone|ipod|android|webos|blackberry|opera mini|iemobile/.test(ua)) {
    device = "mobile";
  } else if (ua) {
    device = "desktop";
  }
  let os: string | null = null;
  if (/windows nt/.test(ua)) os = "Windows";
  else if (/iphone|ipad|ipod/.test(ua)) os = "iOS";
  else if (/mac os x/.test(ua)) os = "macOS";
  else if (/android/.test(ua)) os = "Android";
  else if (/linux/.test(ua)) os = "Linux";
  return { device, os, isBot };
}

export function maskIp(ip: string | null | undefined): string {
  if (!ip) return "unknown";
  if (isIP(ip) === 4) {
    return `${ip.split(".").slice(0, 3).join(".")}.***`;
  }
  if (isIP(ip) === 6) {
    return `${ip.split(":").slice(0, 4).join(":")}::***`;
  }
  return ip;
}
