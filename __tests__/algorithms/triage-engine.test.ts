import { describe, expect, it } from "vitest";
import {
  evaluateTriage,
  isBoundedFuzzyMatch,
  levenshteinDistance,
  type TriageKeywordGroup,
} from "@/lib/algorithms/triage-engine";

const SAMPLE_GROUPS: TriageKeywordGroup[] = [
  {
    id: "grp-cardio",
    name: "Cardiac & Respiratory",
    department: "Cardiology",
    isActive: true,
    keywords: [
      { keyword: "chest pain", weight: 75, isActive: true },
      { keyword: "shortness of breath", weight: 50, isActive: true },
      { keyword: "palpitations", weight: 30, isActive: true },
    ],
  },
  {
    id: "grp-neuro",
    name: "Neurological",
    department: "Neurology",
    isActive: true,
    keywords: [
      { keyword: "severe headache", weight: 45, isActive: true },
      { keyword: "headache", weight: 14, isActive: true },
      { keyword: "dizziness", weight: 20, isActive: true },
    ],
  },
  {
    id: "grp-general",
    name: "General",
    department: "General Medicine",
    isActive: true,
    keywords: [
      { keyword: "fever", weight: 15, isActive: true },
      { keyword: "cough", weight: 10, isActive: true },
    ],
  },
];

const SETTINGS = {
  emergencyThreshold: 70,
  urgentThreshold: 40,
  combinationBonus: 10,
  fuzzyMatchEnabled: true,
};

describe("triage-engine (Phase 2A)", () => {
  it("computes Levenshtein distance and bounded fuzzy matching accurately", () => {
    expect(levenshteinDistance("chest", "chest")).toBe(0);
    expect(levenshteinDistance("pain", "pian")).toBe(2);
    expect(isBoundedFuzzyMatch("shortnes", "shortness")).toBe(true);
    expect(isBoundedFuzzyMatch("no", "on")).toBe(false);
  });

  it("suppresses negated emergency symptoms and scores only affirmative symptoms", () => {
    const result = evaluateTriage(
      "no chest pain, mild headache",
      SAMPLE_GROUPS,
      SETTINGS
    );

    expect(result.negatedMatches.map((m) => m.keyword)).toContain("chest pain");
    expect(result.matches.map((m) => m.keyword)).toEqual(["headache"]);
    expect(result.score).toBe(14);
    expect(result.level).toBe("NORMAL");
  });

  it("maps low scores strictly to NORMAL (Score: 14 != URGENT)", () => {
    const result = evaluateTriage("mild headache", SAMPLE_GROUPS, SETTINGS);
    expect(result.score).toBe(14);
    expect(result.level).toBe("NORMAL");
  });

  it("respects clause breaks so negation does not bleed across 'but'", () => {
    const result = evaluateTriage(
      "denies fever but has chest pain",
      SAMPLE_GROUPS,
      SETTINGS
    );
    expect(result.negatedMatches.map((m) => m.keyword)).toContain("fever");
    expect(result.matches.map((m) => m.keyword)).toContain("chest pain");
    expect(result.score).toBe(75);
    expect(result.level).toBe("EMERGENCY");
    expect(result.recommendedDepartment).toBe("Cardiology");
  });

  it("matches minor spelling typos via bounded fuzzy matching", () => {
    const result = evaluateTriage(
      "experiencing shortnes of breth",
      SAMPLE_GROUPS,
      SETTINGS
    );
    expect(result.matches.map((m) => m.keyword)).toContain(
      "shortness of breath"
    );
    expect(result.matches[0]?.matchType).toBe("fuzzy");
    expect(result.score).toBe(50);
    expect(result.level).toBe("URGENT");
  });

  it("applies cross-group combination bonus and clamps score to [0, 100]", () => {
    const combined = evaluateTriage(
      "palpitations and dizziness",
      SAMPLE_GROUPS,
      SETTINGS
    );
    expect(combined.score).toBe(60); // 30 + 20 + 10 bonus
    expect(combined.level).toBe("URGENT");

    const capped = evaluateTriage(
      "chest pain and shortness of breath and severe headache",
      SAMPLE_GROUPS,
      SETTINGS
    );
    expect(capped.score).toBe(100);
    expect(capped.level).toBe("EMERGENCY");
  });

  it("degrades safely for empty, whitespace, or non-clinical text", () => {
    for (const input of ["", "   ", "hello world routine check", null, undefined]) {
      const result = evaluateTriage(input, SAMPLE_GROUPS, SETTINGS);
      expect(result.score).toBe(0);
      expect(result.level).toBe("NORMAL");
      expect(result.matches).toEqual([]);
      expect(result.recommendedDepartment).toBeNull();
    }
  });
});
