import { createHmac, timingSafeEqual } from "node:crypto";

const MAX_SIGNATURE_AGE_SECONDS = 300;

export function getPaymongoAuthHeader(secret: string): string {
  const normalized = secret.endsWith(":") ? secret : `${secret}:`;
  return `Basic ${Buffer.from(normalized).toString("base64")}`;
}

export function isPaymongoLiveSecret(secret?: string): boolean {
  return Boolean(secret?.startsWith("sk_live_"));
}

export function validatePaymongoWebhook(
  rawBody: string,
  signatureHeader: string,
  webhookSecret: string,
  options?: { isLiveMode?: boolean; nowSeconds?: number }
): boolean {
  if (!rawBody || !signatureHeader || !webhookSecret) {
    return false;
  }

  const parts = new Map<string, string>();
  for (const segment of signatureHeader.split(",")) {
    const eqIndex = segment.indexOf("=");
    if (eqIndex <= 0) continue;
    parts.set(segment.slice(0, eqIndex).trim(), segment.slice(eqIndex + 1).trim());
  }

  const timestamp = parts.get("t");
  if (!timestamp || !/^\d+$/.test(timestamp)) {
    return false;
  }

  const nowSeconds = options?.nowSeconds ?? Math.floor(Date.now() / 1000);
  const age = Math.abs(nowSeconds - Number(timestamp));
  if (age > MAX_SIGNATURE_AGE_SECONDS) {
    return false;
  }

  const isLive = options?.isLiveMode ?? isPaymongoLiveSecret(process.env.PAYMONGO_SECRET);
  const providedSig = isLive ? parts.get("li") : parts.get("te") || parts.get("li");
  if (!providedSig) {
    return false;
  }

  const expectedSig = createHmac("sha256", webhookSecret)
    .update(`${timestamp}.${rawBody}`)
    .digest("hex");

  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (providedBuf.length !== expectedBuf.length) {
    return false;
  }

  return timingSafeEqual(providedBuf, expectedBuf);
}
