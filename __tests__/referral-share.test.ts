import { describe, expect, it } from "vitest";
import {
  buildShareExpiry,
  generateSharePin,
  generateShareToken,
  hashSharePin,
  isShareExpired,
  verifySharePin,
} from "@/lib/referral-share";

describe("referral share crypto helpers", () => {
  it("generates a URL-safe token and 6-digit numeric PIN", () => {
    const token = generateShareToken();
    const pin = generateSharePin();

    expect(token.length).toBeGreaterThanOrEqual(24);
    expect(token).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(pin).toMatch(/^\d{6}$/);
  });

  it("hashes and verifies matching PINs with unique salts", () => {
    const pin = "482910";
    const hashA = hashSharePin(pin);
    const hashB = hashSharePin(pin);

    expect(hashA).not.toBe(hashB);
    expect(hashA).toContain(":");
    expect(verifySharePin(pin, hashA)).toBe(true);
    expect(verifySharePin(pin, hashB)).toBe(true);
  });

  it("rejects wrong, malformed, or missing PINs", () => {
    const hash = hashSharePin("123456");

    expect(verifySharePin("654321", hash)).toBe(false);
    expect(verifySharePin("12345", hash)).toBe(false);
    expect(verifySharePin("abcdef", hash)).toBe(false);
    expect(verifySharePin("123456", null)).toBe(false);
    expect(verifySharePin("123456", "invalid-hash")).toBe(false);
  });

  it("evaluates share expiry accurately", () => {
    const now = new Date("2026-12-27T12:00:00Z");
    const expiry = buildShareExpiry(72, now);

    expect(isShareExpired(expiry, now)).toBe(false);
    expect(isShareExpired(new Date("2026-12-27T11:59:59Z"), now)).toBe(true);
    expect(isShareExpired(null, now)).toBe(true);
  });
});
