import { afterEach, describe, expect, it, vi } from "vitest";
import { isE2ETestMode } from "@/lib/e2e-mode";

describe("isE2ETestMode", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns true when E2E_TEST is true and NODE_ENV is not production", () => {
    vi.stubEnv("E2E_TEST", "true");
    vi.stubEnv("NODE_ENV", "development");
    expect(isE2ETestMode()).toBe(true);

    vi.stubEnv("NODE_ENV", "test");
    expect(isE2ETestMode()).toBe(true);
  });

  it("returns false in production even when E2E_TEST is true", () => {
    vi.stubEnv("E2E_TEST", "true");
    vi.stubEnv("NODE_ENV", "production");
    expect(isE2ETestMode()).toBe(false);
  });

  it("returns false when E2E_TEST is unset or not true", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("E2E_TEST", "");
    expect(isE2ETestMode()).toBe(false);

    vi.stubEnv("E2E_TEST", "false");
    expect(isE2ETestMode()).toBe(false);
  });
});
