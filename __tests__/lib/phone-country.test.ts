import { describe, expect, it } from "vitest";
import { detectDefaultPhoneCountry } from "@/lib/phone-country";

describe("detectDefaultPhoneCountry (ENH-02)", () => {
  it("maps known IANA timezones to ISO-2 country codes", () => {
    expect(detectDefaultPhoneCountry("Asia/Manila", "en-US")).toBe("PH");
    expect(detectDefaultPhoneCountry("America/New_York", "en-PH")).toBe("US");
    expect(detectDefaultPhoneCountry("Europe/London", "en-US")).toBe("GB");
    expect(detectDefaultPhoneCountry("Asia/Singapore", "en")).toBe("SG");
  });

  it("falls back to browser language region when timezone is unmapped", () => {
    expect(detectDefaultPhoneCountry("Etc/UTC", "en-AU")).toBe("AU");
    expect(detectDefaultPhoneCountry("Unknown/Zone", "fr-CA")).toBe("CA");
  });

  it("defaults to PH when both timezone and language are indeterminate", () => {
    expect(detectDefaultPhoneCountry("Etc/UTC", "en")).toBe("PH");
    expect(detectDefaultPhoneCountry("", "")).toBe("PH");
  });
});
