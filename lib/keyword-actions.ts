"use server";

import { PriorityLevel } from "@prisma/client";
import { revalidatePath } from "next/cache";
import {
  isAuthorizationError,
  requireAuth,
  requireRole,
} from "./auth-guard";
import db from "./db";
import { logServerError } from "./logger";
import { DEFAULT_SETTINGS, AdvancedSettings } from "@/components/AdvancedSettings";

export const getKeywordGroups = async () => {
  await requireAuth();

  return db.keywordGroup.findMany({
    include: {
      keywords: {
        where: { isActive: true },
        orderBy: { text: "asc" },
      },
    },
    orderBy: { name: "asc" },
  });
};

export const createKeywordGroup = async (data: {
  name: string;
  department: string;
  priority: PriorityLevel;
  baseScore: number;
  description?: string;
}) => {
  try {
    await requireRole(["admin", "doctor"]);

    const group = await db.keywordGroup.create({
      data: {
        name: data.name,
        department: data.department,
        priority: data.priority,
        baseScore: data.baseScore,
        description: data.description,
      },
      include: {
        keywords: true,
      },
    });

    revalidatePath("/system-settings");
    return { success: true, data: group };
  } catch (error) {
    if (isAuthorizationError(error)) {
      return { success: false, error: error.message };
    }
    logServerError("actions.keywords.createKeywordGroup", error);
    return { success: false, error: "Failed to create keyword group" };
  }
};

export const updateKeywordGroup = async (
  id: string,
  data: {
    name?: string;
    department?: string;
    priority?: PriorityLevel;
    baseScore?: number;
    description?: string;
    isActive?: boolean;
  }
) => {
  try {
    await requireRole(["admin", "doctor"]);

    const group = await db.keywordGroup.update({
      where: { id },
      data,
      include: {
        keywords: true,
      },
    });

    revalidatePath("/system-settings");
    return { success: true, data: group };
  } catch (error) {
    if (isAuthorizationError(error)) {
      return { success: false, error: error.message };
    }
    logServerError("actions.keywords.updateKeywordGroup", error);
    return { success: false, error: "Failed to update keyword group" };
  }
};

export const deleteKeywordGroup = async (id: string) => {
  try {
    await requireRole(["admin", "doctor"]);

    await db.keywordGroup.delete({
      where: { id },
    });

    revalidatePath("/system-settings");
    return { success: true };
  } catch (error) {
    if (isAuthorizationError(error)) {
      return { success: false, error: error.message };
    }
    logServerError("actions.keywords.deleteKeywordGroup", error);
    return { success: false, error: "Failed to delete keyword group" };
  }
};

export const addKeyword = async (
  groupId: string,
  data: {
    text: string;
    weight?: number;
    isPartialMatch?: boolean;
    color?: string;
  }
) => {
  try {
    await requireRole(["admin", "doctor"]);

    const keyword = await db.keyword.create({
      data: {
        text: data.text.toLowerCase().trim(),
        weight: data.weight || 1.0,
        isPartialMatch: data.isPartialMatch || false,
        color: data.color,
        groupId,
      },
    });

    revalidatePath("/system-settings");
    return { success: true, data: keyword };
  } catch (error) {
    if (isAuthorizationError(error)) {
      return { success: false, error: error.message };
    }
    logServerError("actions.keywords.addKeyword", error);
    return { success: false, error: "Failed to add keyword" };
  }
};

export const updateKeyword = async (
  id: string,
  data: {
    text?: string;
    weight?: number;
    isPartialMatch?: boolean;
    isActive?: boolean;
    color?: string;
  }
) => {
  try {
    await requireRole(["admin", "doctor"]);

    const keyword = await db.keyword.update({
      where: { id },
      data: {
        ...data,
        text: data.text ? data.text.toLowerCase().trim() : undefined,
      },
    });

    revalidatePath("/system-settings");
    return { success: true, data: keyword };
  } catch (error) {
    if (isAuthorizationError(error)) {
      return { success: false, error: error.message };
    }
    logServerError("actions.keywords.updateKeyword", error);
    return { success: false, error: "Failed to update keyword" };
  }
};

export const deleteKeyword = async (id: string) => {
  try {
    await requireRole(["admin", "doctor"]);

    await db.keyword.delete({
      where: { id },
    });

    revalidatePath("/system-settings");
    return { success: true };
  } catch (error) {
    if (isAuthorizationError(error)) {
      return { success: false, error: error.message };
    }
    logServerError("actions.keywords.deleteKeyword", error);
    return { success: false, error: "Failed to delete keyword" };
  }
};

export const bulkAddKeywords = async (groupId: string, keywords: string[]) => {
  try {
    await requireRole(["admin", "doctor"]);

    const keywordData = keywords
      .filter((k) => k.trim().length > 0)
      .map((text) => ({
        text: text.toLowerCase().trim(),
        weight: 1.0,
        isPartialMatch: false,
        groupId,
      }));

    await db.keyword.createMany({
      data: keywordData,
      skipDuplicates: true,
    });

    revalidatePath("/system-settings");
    return { success: true };
  } catch (error) {
    if (isAuthorizationError(error)) {
      return { success: false, error: error.message };
    }
    logServerError("actions.keywords.bulkAddKeywords", error);
    return { success: false, error: "Failed to add keywords" };
  }
};

export async function getAdvancedSettings(): Promise<AdvancedSettings> {
  await requireAuth();

  try {
    const settings = await db.advancedSettings.findUnique({
      where: { id: "global" },
    });

    if (!settings) {
      const created = await db.advancedSettings.create({
        data: {
          id: "global",
          ...DEFAULT_SETTINGS,
        },
      });

      return {
        sensitivityLevel: created.sensitivityLevel,
        showPartialMatches: created.showPartialMatches,
        enableSymptomCombinations: created.enableSymptomCombinations,
        urgentThreshold: created.urgentThreshold,
        emergencyThreshold: created.emergencyThreshold,
      };
    }

    return {
      sensitivityLevel: settings.sensitivityLevel,
      showPartialMatches: settings.showPartialMatches,
      enableSymptomCombinations: settings.enableSymptomCombinations,
      urgentThreshold: settings.urgentThreshold,
      emergencyThreshold: settings.emergencyThreshold,
    };
  } catch (error) {
    logServerError("actions.keywords.getAdvancedSettings", error);
    return DEFAULT_SETTINGS;
  }
}

export async function updateAdvancedSettings(
  settings: AdvancedSettings
): Promise<{ success: boolean; error?: string }> {
  try {
    await requireRole(["admin", "doctor"]);

    await db.advancedSettings.upsert({
      where: { id: "global" },
      update: {
        sensitivityLevel: settings.sensitivityLevel,
        showPartialMatches: settings.showPartialMatches,
        enableSymptomCombinations: settings.enableSymptomCombinations,
        urgentThreshold: settings.urgentThreshold,
        emergencyThreshold: settings.emergencyThreshold,
        updatedAt: new Date(),
      },
      create: {
        id: "global",
        sensitivityLevel: settings.sensitivityLevel,
        showPartialMatches: settings.showPartialMatches,
        enableSymptomCombinations: settings.enableSymptomCombinations,
        urgentThreshold: settings.urgentThreshold,
        emergencyThreshold: settings.emergencyThreshold,
      },
    });

    revalidatePath("/system-settings");
    return { success: true };
  } catch (error) {
    if (isAuthorizationError(error)) {
      return { success: false, error: error.message };
    }
    logServerError("actions.keywords.updateAdvancedSettings", error);
    return {
      success: false,
      error: "Failed to update analysis settings",
    };
  }
}

export async function resetAdvancedSettings(): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    await requireRole(["admin", "doctor"]);

    await db.advancedSettings.upsert({
      where: { id: "global" },
      update: {
        ...DEFAULT_SETTINGS,
        updatedAt: new Date(),
      },
      create: {
        id: "global",
        ...DEFAULT_SETTINGS,
      },
    });

    revalidatePath("/system-settings");
    return { success: true };
  } catch (error) {
    if (isAuthorizationError(error)) {
      return { success: false, error: error.message };
    }
    logServerError("actions.keywords.resetAdvancedSettings", error);
    return {
      success: false,
      error: "Failed to reset analysis settings",
    };
  }
}
