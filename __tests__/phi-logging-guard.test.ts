import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

function collectSourceFiles(dir: string): string[] {
  const results: string[] = [];
  if (!fs.existsSync(dir)) return results;

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectSourceFiles(fullPath));
    } else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) {
      results.push(fullPath);
    }
  }
  return results;
}

describe("PHI logging guard", () => {
  it("contains zero console.log calls in app/actions, app/api, components, and utils/services", () => {
    const root = path.resolve(__dirname, "..");
    const targetDirs = ["app/actions", "app/api", "components", "utils/services"];
    const violations: string[] = [];
    let scannedFiles = 0;

    for (const relDir of targetDirs) {
      const files = collectSourceFiles(path.join(root, relDir));
      scannedFiles += files.length;
      for (const file of files) {
        const content = fs.readFileSync(file, "utf8");
        const lines = content.split(/\r?\n/);
        lines.forEach((line, index) => {
          if (/\bconsole\.log\s*\(/.test(line)) {
            violations.push(`${path.relative(root, file)}:${index + 1}`);
          }
        });
      }
    }

    expect(scannedFiles).toBeGreaterThan(0);
    expect(violations).toEqual([]);
  });
});
