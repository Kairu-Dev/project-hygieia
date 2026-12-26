type TriagePriorityLevel = "NORMAL" | "URGENT" | "EMERGENCY";

interface TriageKeyword {
  id?: string;
  keyword: string;
  weight: number;
  isActive?: boolean;
}

export interface TriageKeywordGroup {
  id: string;
  name: string;
  department?: string | null;
  baseScore?: number | null;
  isActive?: boolean;
  keywords: TriageKeyword[];
}

export interface TriageSettings {
  emergencyThreshold: number;
  urgentThreshold: number;
  combinationBonus?: number;
  fuzzyMatchEnabled?: boolean;
}

interface TriageMatch {
  keyword: string;
  groupId: string;
  groupName: string;
  department: string | null;
  weight: number;
  matchType: "exact" | "fuzzy";
  negated: boolean;
}

export interface TriageResult {
  score: number;
  level: TriagePriorityLevel;
  matches: TriageMatch[];
  negatedMatches: TriageMatch[];
  recommendedDepartment: string | null;
}

const DEFAULT_SETTINGS: Required<TriageSettings> = {
  emergencyThreshold: 70,
  urgentThreshold: 40,
  combinationBonus: 10,
  fuzzyMatchEnabled: true,
};

const SINGLE_NEGATION_CUES = new Set([
  "no",
  "not",
  "without",
  "denies",
  "denied",
  "never",
  "absent",
  "none",
  "zero",
]);

const DOUBLE_NEGATION_CUES = new Set([
  "negative for",
  "free of",
  "ruled out",
  "no history",
  "no sign",
  "no signs",
]);

const CLAUSE_BREAK_WORDS = new Set([
  "but",
  "however",
  "except",
  "although",
  "yet",
]);

const NEGATION_WINDOW = 3;

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9'\-\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);

  for (let j = 0; j <= b.length; j++) {
    prev[j] = j;
  }

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost
      );
    }
    for (let j = 0; j <= b.length; j++) {
      prev[j] = curr[j];
    }
  }

  return prev[b.length];
}

export function isBoundedFuzzyMatch(token: string, target: string): boolean {
  if (token === target) return true;

  const minLen = Math.min(token.length, target.length);
  if (minLen <= 3) return false;

  const maxDist = minLen <= 6 ? 1 : 2;
  if (Math.abs(token.length - target.length) > maxDist) return false;

  return levenshteinDistance(token, target) <= maxDist;
}

function splitIntoClauses(rawText: string): string[][] {
  const rawSegments = rawText.split(/[,.;!?\n]+/);
  const clauses: string[][] = [];

  for (const segment of rawSegments) {
    const normalized = normalizeText(segment);
    if (!normalized) continue;

    const tokens = normalized.split(" ");
    let current: string[] = [];

    for (const token of tokens) {
      if (CLAUSE_BREAK_WORDS.has(token)) {
        if (current.length > 0) {
          clauses.push(current);
          current = [];
        }
      } else {
        current.push(token);
      }
    }

    if (current.length > 0) {
      clauses.push(current);
    }
  }

  return clauses;
}

function hasPrecedingNegation(clauseTokens: string[], matchStart: number): boolean {
  const windowStart = Math.max(0, matchStart - NEGATION_WINDOW);

  for (let i = windowStart; i < matchStart; i++) {
    if (SINGLE_NEGATION_CUES.has(clauseTokens[i])) {
      return true;
    }
    if (i + 1 < matchStart) {
      const pair = `${clauseTokens[i]} ${clauseTokens[i + 1]}`;
      if (DOUBLE_NEGATION_CUES.has(pair)) {
        return true;
      }
    }
  }

  return false;
}

function matchKeywordInClause(
  clauseTokens: string[],
  keywordTokens: string[],
  fuzzyEnabled: boolean
): { matched: boolean; matchType: "exact" | "fuzzy"; negated: boolean } {
  const kwLen = keywordTokens.length;
  if (kwLen === 0 || kwLen > clauseTokens.length) {
    return { matched: false, matchType: "exact", negated: false };
  }

  let bestNegated: { matchType: "exact" | "fuzzy" } | null = null;

  for (let start = 0; start <= clauseTokens.length - kwLen; start++) {
    let allExact = true;
    let allMatched = true;

    for (let offset = 0; offset < kwLen; offset++) {
      const token = clauseTokens[start + offset];
      const target = keywordTokens[offset];

      if (token === target) continue;

      allExact = false;
      if (!fuzzyEnabled || !isBoundedFuzzyMatch(token, target)) {
        allMatched = false;
        break;
      }
    }

    if (!allMatched) continue;

    const matchType: "exact" | "fuzzy" = allExact ? "exact" : "fuzzy";
    const negated = hasPrecedingNegation(clauseTokens, start);

    if (!negated) {
      return { matched: true, matchType, negated: false };
    }
    bestNegated = { matchType };
  }

  if (bestNegated) {
    return { matched: true, matchType: bestNegated.matchType, negated: true };
  }

  return { matched: false, matchType: "exact", negated: false };
}

export function evaluateTriage(
  rawSymptoms: string | null | undefined,
  groups: TriageKeywordGroup[],
  settings?: Partial<TriageSettings>
): TriageResult {
  const resolved: Required<TriageSettings> = {
    emergencyThreshold:
      settings?.emergencyThreshold ?? DEFAULT_SETTINGS.emergencyThreshold,
    urgentThreshold:
      settings?.urgentThreshold ?? DEFAULT_SETTINGS.urgentThreshold,
    combinationBonus:
      settings?.combinationBonus ?? DEFAULT_SETTINGS.combinationBonus,
    fuzzyMatchEnabled:
      settings?.fuzzyMatchEnabled ?? DEFAULT_SETTINGS.fuzzyMatchEnabled,
  };

  const trimmed = (rawSymptoms ?? "").trim();
  if (!trimmed || groups.length === 0) {
    return {
      score: 0,
      level: "NORMAL",
      matches: [],
      negatedMatches: [],
      recommendedDepartment: null,
    };
  }

  const clauses = splitIntoClauses(trimmed);
  if (clauses.length === 0) {
    return {
      score: 0,
      level: "NORMAL",
      matches: [],
      negatedMatches: [],
      recommendedDepartment: null,
    };
  }

  const activeMatchMap = new Map<string, TriageMatch>();
  const negatedMatchMap = new Map<string, TriageMatch>();

  for (const group of groups) {
    if (group.isActive === false) continue;

    for (const kw of group.keywords) {
      if (kw.isActive === false) continue;

      const normalizedKw = normalizeText(kw.keyword);
      if (!normalizedKw) continue;

      const keywordTokens = normalizedKw.split(" ");
      const dedupeKey = `${group.id}:${normalizedKw}`;

      let foundActive: "exact" | "fuzzy" | null = null;
      let foundNegated: "exact" | "fuzzy" | null = null;

      for (const clauseTokens of clauses) {
        const res = matchKeywordInClause(
          clauseTokens,
          keywordTokens,
          resolved.fuzzyMatchEnabled
        );
        if (!res.matched) continue;

        if (!res.negated) {
          if (foundActive !== "exact") {
            foundActive = res.matchType;
          }
        } else if (foundNegated !== "exact") {
          foundNegated = res.matchType;
        }
      }

      const resolvedWeight =
        group.baseScore != null && kw.weight > 0 && kw.weight <= 5
          ? Math.round(group.baseScore * (kw.weight / 2))
          : Math.max(0, kw.weight);

      if (foundActive) {
        activeMatchMap.set(dedupeKey, {
          keyword: kw.keyword,
          groupId: group.id,
          groupName: group.name,
          department: group.department ?? null,
          weight: resolvedWeight,
          matchType: foundActive,
          negated: false,
        });
      } else if (foundNegated) {
        negatedMatchMap.set(dedupeKey, {
          keyword: kw.keyword,
          groupId: group.id,
          groupName: group.name,
          department: group.department ?? null,
          weight: resolvedWeight,
          matchType: foundNegated,
          negated: true,
        });
      }
    }
  }

  const matches = Array.from(activeMatchMap.values());
  const negatedMatches = Array.from(negatedMatchMap.values());

  let rawScore = matches.reduce((sum, match) => sum + match.weight, 0);

  const activeGroupIds = new Set(matches.map((m) => m.groupId));
  if (activeGroupIds.size >= 2 && resolved.combinationBonus > 0) {
    rawScore += resolved.combinationBonus;
  }

  const score = Math.max(0, Math.min(100, Math.round(rawScore)));

  let level: TriagePriorityLevel = "NORMAL";
  if (score >= resolved.emergencyThreshold) {
    level = "EMERGENCY";
  } else if (score >= resolved.urgentThreshold) {
    level = "URGENT";
  }

  const deptWeights = new Map<string, number>();
  for (const match of matches) {
    if (!match.department) continue;
    deptWeights.set(
      match.department,
      (deptWeights.get(match.department) ?? 0) + match.weight
    );
  }

  let recommendedDepartment: string | null = null;
  let bestDeptWeight = -1;
  for (const [dept, weight] of deptWeights.entries()) {
    if (weight > bestDeptWeight) {
      bestDeptWeight = weight;
      recommendedDepartment = dept;
    }
  }

  return {
    score,
    level,
    matches,
    negatedMatches,
    recommendedDepartment,
  };
}
