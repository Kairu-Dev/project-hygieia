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

  it("returns false in production even when E2E_TEST is true without dev Clerk keys", () => {
    vi.stubEnv("E2E_TEST", "true");
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "");
    vi.stubEnv("CLERK_SECRET_KEY", "");
    expect(isE2ETestMode()).toBe(false);

    vi.stubEnv("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "pk_live_abc");
    vi.stubEnv("CLERK_SECRET_KEY", "sk_live_xyz");
    expect(isE2ETestMode()).toBe(false);
  });

  // 07-full-functional-e2e-coverage: next start sets NODE_ENV=production during E2E_USE_BUILD=true
  it("allows local production build E2E only when dev Clerk keys are configured and VERCEL_ENV is not production", () => {
    vi.stubEnv("E2E_TEST", "true");
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "pk_test_abc");
    vi.stubEnv("CLERK_SECRET_KEY", "sk_test_xyz");
    vi.stubEnv("VERCEL_ENV", "");
    expect(isE2ETestMode()).toBe(true);

    vi.stubEnv("VERCEL_ENV", "production");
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
