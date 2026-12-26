import type { Country } from "react-phone-number-input";

const TIMEZONE_TO_COUNTRY: Record<string, Country> = {
  "Asia/Manila": "PH",
  "Asia/Singapore": "SG",
  "Asia/Tokyo": "JP",
  "Asia/Seoul": "KR",
  "Asia/Hong_Kong": "HK",
  "Asia/Taipei": "TW",
  "Asia/Bangkok": "TH",
  "Asia/Jakarta": "ID",
  "Asia/Kuala_Lumpur": "MY",
  "Asia/Ho_Chi_Minh": "VN",
  "Asia/Kolkata": "IN",
  "Asia/Dubai": "AE",
  "Asia/Riyadh": "SA",
  "Australia/Sydney": "AU",
  "Australia/Melbourne": "AU",
  "Australia/Brisbane": "AU",
  "Pacific/Auckland": "NZ",
  "Europe/London": "GB",
  "Europe/Dublin": "IE",
  "Europe/Paris": "FR",
  "Europe/Berlin": "DE",
  "Europe/Madrid": "ES",
  "Europe/Rome": "IT",
  "Europe/Amsterdam": "NL",
  "America/New_York": "US",
  "America/Chicago": "US",
  "America/Denver": "US",
  "America/Los_Angeles": "US",
  "America/Phoenix": "US",
  "America/Anchorage": "US",
  "Pacific/Honolulu": "US",
  "America/Toronto": "CA",
  "America/Vancouver": "CA",
  "America/Mexico_City": "MX",
  "America/Sao_Paulo": "BR",
};

const VALID_REGION_RE = /^[A-Z]{2}$/;

export function detectDefaultPhoneCountry(
  timeZone?: string,
  language?: string
): Country {
  const resolvedTz =
    timeZone ??
    (typeof Intl !== "undefined"
      ? Intl.DateTimeFormat().resolvedOptions().timeZone
      : undefined);

  if (resolvedTz && TIMEZONE_TO_COUNTRY[resolvedTz]) {
    return TIMEZONE_TO_COUNTRY[resolvedTz];
  }

  const resolvedLang =
    language ??
    (typeof navigator !== "undefined" ? navigator.language : undefined);

  if (resolvedLang) {
    const parts = resolvedLang.replace("_", "-").split("-");
    const region = parts.length > 1 ? parts[parts.length - 1].toUpperCase() : "";
    if (VALID_REGION_RE.test(region)) {
      return region as Country;
    }
  }

  return "PH";
}
