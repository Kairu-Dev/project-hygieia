import { expect, type Page } from "@playwright/test";

export const E2E_VIEWPORTS = [
  { name: "desktop", width: 1280, height: 800 },
  { name: "mobile", width: 390, height: 844 },
] as const;

export async function assertNoHorizontalOverflow(page: Page, label: string) {
  const overflow = await page.evaluate(() => {
    const doc = document.documentElement;
    return doc.scrollWidth - doc.clientWidth;
  });
  expect(
    overflow,
    `Horizontal overflow (${overflow}px) detected on ${label}`
  ).toBeLessThanOrEqual(4);
}

export type RuntimeHealthIssues = {
  pageErrors: string[];
  consoleErrors: string[];
  hydrationWarnings: string[];
  serverErrors: string[];
};

const HYDRATION_PATTERNS = [
  /hydration failed/i,
  /hydration mismatch/i,
  /didn't match the client/i,
  /did not match/i,
  /text content does not match/i,
  /tree hydrated but some attributes/i,
];

function sanitizeMessage(text: string): string {
  return text.replace(/\s+/g, " ").trim().slice(0, 300);
}

export function attachRuntimeHealthMonitor(page: Page) {
  const issues: RuntimeHealthIssues = {
    pageErrors: [],
    consoleErrors: [],
    hydrationWarnings: [],
    serverErrors: [],
  };

  page.on("pageerror", (error) => {
    issues.pageErrors.push(sanitizeMessage(error.message || String(error)));
  });

  page.on("console", (msg) => {
    const type = msg.type();
    const text = sanitizeMessage(msg.text());
    if (HYDRATION_PATTERNS.some((pattern) => pattern.test(text))) {
      issues.hydrationWarnings.push(`[${type}] ${text}`);
      return;
    }
    if (type === "error") {
      issues.consoleErrors.push(text);
    }
  });

  page.on("response", (response) => {
    const status = response.status();
    if (status >= 500) {
      const url = response.url();
      issues.serverErrors.push(`${status} ${url}`);
    }
  });

  return {
    getIssues(): RuntimeHealthIssues {
      return {
        pageErrors: [...issues.pageErrors],
        consoleErrors: [...issues.consoleErrors],
        hydrationWarnings: [...issues.hydrationWarnings],
        serverErrors: [...issues.serverErrors],
      };
    },
    reset() {
      issues.pageErrors.length = 0;
      issues.consoleErrors.length = 0;
      issues.hydrationWarnings.length = 0;
      issues.serverErrors.length = 0;
    },
    assertHealthy(contextLabel = "page") {
      const summary = [
        issues.pageErrors.length > 0
          ? `pageErrors(${issues.pageErrors.length}): ${issues.pageErrors.join(" | ")}`
          : null,
        issues.consoleErrors.length > 0
          ? `consoleErrors(${issues.consoleErrors.length}): ${issues.consoleErrors.join(" | ")}`
          : null,
        issues.hydrationWarnings.length > 0
          ? `hydrationWarnings(${issues.hydrationWarnings.length}): ${issues.hydrationWarnings.join(" | ")}`
          : null,
        issues.serverErrors.length > 0
          ? `serverErrors(${issues.serverErrors.length}): ${issues.serverErrors.join(" | ")}`
          : null,
      ]
        .filter(Boolean)
        .join("\n");

      expect(summary, `Runtime health failures on ${contextLabel}`).toBe("");
    },
  };
}
