import { createHash, createHmac } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

export interface StorageResult {
  url: string;
  backend: "r2" | "local";
  key: string;
}

interface R2Config {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  publicUrl: string;
}

export function getR2Config(): R2Config | null {
  const accountId = process.env.R2_ACCOUNT_ID?.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
  const bucket = process.env.R2_BUCKET?.trim();
  const publicUrl = process.env.R2_PUBLIC_URL?.trim();

  if (!accountId || !accessKeyId || !secretAccessKey || !bucket || !publicUrl) {
    return null;
  }

  return {
    accountId,
    accessKeyId,
    secretAccessKey,
    bucket,
    publicUrl: publicUrl.replace(/\/+$/, ""),
  };
}

function sha256Hex(data: Buffer | string): string {
  return createHash("sha256").update(data).digest("hex");
}

function hmac(key: Buffer | string, data: string): Buffer {
  return createHmac("sha256", key).update(data).digest();
}

function encodeR2Key(key: string): string {
  return key
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
}

/**
 * Zero-dependency S3/R2 SigV4 PUT upload using Node's native crypto + fetch.
 */
async function uploadToR2(
  config: R2Config,
  key: string,
  buffer: Buffer,
  contentType: string
): Promise<StorageResult> {
  const host = `${config.accountId}.r2.cloudflarestorage.com`;
  const cleanKey = key.replace(/^\/+/, "");
  const canonicalUri = `/${encodeURIComponent(config.bucket)}/${encodeR2Key(cleanKey)}`;
  const endpoint = `https://${host}${canonicalUri}`;

  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);
  const region = "auto";
  const service = "s3";
  const payloadHash = sha256Hex(buffer);

  const canonicalHeaders =
    `content-type:${contentType}\n` +
    `host:${host}\n` +
    `x-amz-content-sha256:${payloadHash}\n` +
    `x-amz-date:${amzDate}\n`;
  const signedHeaders = "content-type;host;x-amz-content-sha256;x-amz-date";

  const canonicalRequest = [
    "PUT",
    canonicalUri,
    "",
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join("\n");

  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join("\n");

  const kDate = hmac(`AWS4${config.secretAccessKey}`, dateStamp);
  const kRegion = hmac(kDate, region);
  const kService = hmac(kRegion, service);
  const kSigning = hmac(kService, "aws4_request");
  const signature = createHmac("sha256", kSigning)
    .update(stringToSign)
    .digest("hex");

  const authorization =
    `AWS4-HMAC-SHA256 Credential=${config.accessKeyId}/${credentialScope}, ` +
    `SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const res = await fetch(endpoint, {
    method: "PUT",
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
      "x-amz-content-sha256": payloadHash,
      "x-amz-date": amzDate,
      Authorization: authorization,
    },
    body: new Uint8Array(buffer),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`R2 upload failed (${res.status}): ${errText.slice(0, 300)}`);
  }

  return {
    url: `${config.publicUrl}/${cleanKey}`,
    backend: "r2",
    key: cleanKey,
  };
}

/**
 * Local dev fallback: writes to public/generated/stories/<key>
 */
async function saveToLocalPublic(
  key: string,
  buffer: Buffer
): Promise<StorageResult> {
  const cleanKey = key.replace(/^\/+/, "");
  const relativePublicPath = path.join("generated", "stories", cleanKey);
  const fullPath = path.join(process.cwd(), "public", relativePublicPath);

  await mkdir(path.dirname(fullPath), { recursive: true });
  await writeFile(fullPath, buffer);

  return {
    url: `/${relativePublicPath.split(path.sep).join("/")}`,
    backend: "local",
    key: cleanKey,
  };
}

/**
 * Stores a generated story or hero image in Cloudflare R2 when configured,
 * or falls back to public/generated/stories/ for local development.
 */
export async function storeStoryImage(
  key: string,
  buffer: Buffer,
  contentType = "image/png"
): Promise<StorageResult> {
  const r2 = getR2Config();
  if (r2) {
    return uploadToR2(r2, key, buffer, contentType);
  }
  return saveToLocalPublic(key, buffer);
}
