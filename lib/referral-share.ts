import crypto from "crypto";

const PIN_KEY_LENGTH = 64;
const DEFAULT_EXPIRY_HOURS = 72;

export function generateShareToken(): string {
  return crypto.randomBytes(24).toString("base64url");
}

export function generateSharePin(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export function hashSharePin(pin: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(pin, salt, PIN_KEY_LENGTH).toString("hex");
  return `${salt}:${derived}`;
}

export function verifySharePin(pin: string, storedHash: string | null | undefined): boolean {
  if (!pin || !storedHash || !/^\d{6}$/.test(pin.trim())) {
    return false;
  }
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;

  try {
    const keyBuffer = Buffer.from(keyHex, "hex");
    const derived = crypto.scryptSync(pin.trim(), salt, keyBuffer.length);
    if (derived.length !== keyBuffer.length) return false;
    return crypto.timingSafeEqual(derived, keyBuffer);
  } catch {
    return false;
  }
}

export function buildShareExpiry(hoursFromNow = DEFAULT_EXPIRY_HOURS, now = new Date()): Date {
  const safeHours = Number.isFinite(hoursFromNow) && hoursFromNow > 0 ? Math.min(hoursFromNow, 168) : DEFAULT_EXPIRY_HOURS;
  return new Date(now.getTime() + safeHours * 60 * 60 * 1000);
}

export function isShareExpired(expiresAt: Date | null | undefined, now = new Date()): boolean {
  if (!expiresAt) return true;
  return expiresAt.getTime() <= now.getTime();
}
