const DEFAULT_APP_BASE_URL = "http://localhost:3000";

export function getAppBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_BASE_URL?.trim();
  if (!raw) {
    return DEFAULT_APP_BASE_URL;
  }

  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return DEFAULT_APP_BASE_URL;
    }
    return parsed.origin;
  } catch {
    return DEFAULT_APP_BASE_URL;
  }
}
