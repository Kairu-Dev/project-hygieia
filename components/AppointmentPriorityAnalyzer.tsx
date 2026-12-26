"use client";

import type { Doctor } from "@prisma/client";
import { PriorityLevel } from "@prisma/client";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  HeartPulse,
  Loader2,
  Stethoscope,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { selectBestDoctor } from "@/lib/algorithms/doctor-matching";
import {
  evaluateTriage,
  type TriageKeywordGroup,
  type TriageSettings,
} from "@/lib/algorithms/triage-engine";
import { formatDoctorName } from "@/lib/format-doctor";
import {
  getAdvancedSettings,
  getKeywordGroups,
} from "@/lib/keyword-actions";
import { cn } from "@/lib/utils";

interface AppointmentPriorityAnalyzerProps {
  patientId: string;
  appointmentNote: string;
  doctors: Doctor[];
  onPriorityAssigned: (
    level: PriorityLevel,
    score: number,
    department: string,
    doctorId: string,
    isOverride?: boolean
  ) => void;
  doctorLoadFactors?: Record<string, number>;
}

const DEFAULT_TRIAGE_SETTINGS: TriageSettings = {
  emergencyThreshold: 70,
  urgentThreshold: 40,
  combinationBonus: 10,
  fuzzyMatchEnabled: true,
};

function toPriorityLevel(level: "NORMAL" | "URGENT" | "EMERGENCY"): PriorityLevel {
  if (level === "EMERGENCY") return PriorityLevel.EMERGENCY;
  if (level === "URGENT") return PriorityLevel.URGENT;
  return PriorityLevel.NORMAL;
}

const AppointmentPriorityAnalyzer = ({
  appointmentNote,
  doctors,
  onPriorityAssigned,
  doctorLoadFactors = {},
}: AppointmentPriorityAnalyzerProps) => {
  const [keywordGroups, setKeywordGroups] = useState<TriageKeywordGroup[]>([]);
  const [settings, setSettings] = useState<TriageSettings>(
    DEFAULT_TRIAGE_SETTINGS
  );
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [manualDoctorId, setManualDoctorId] = useState<string | null>(null);
  const [showAllDepartments, setShowAllDepartments] = useState(false);
  const lastEmittedRef = useRef<string>("");

  useEffect(() => {
    let cancelled = false;

    const loadTriageConfig = async () => {
      try {
        const [groups, advSettings] = await Promise.all([
          getKeywordGroups(),
          getAdvancedSettings(),
        ]);
        if (cancelled) return;

        const mappedGroups: TriageKeywordGroup[] = (groups ?? []).map(
          (group) => ({
            id: group.id,
            name: group.name,
            department: group.department,
            baseScore: group.baseScore,
            isActive: group.isActive,
            keywords: (group.keywords ?? []).map((kw) => ({
              id: kw.id,
              keyword: kw.text,
              weight: kw.weight,
              isActive: kw.isActive,
            })),
          })
        );
        setKeywordGroups(mappedGroups);

        if (advSettings) {
          setSettings({
            emergencyThreshold:
              advSettings.emergencyThreshold ??
              DEFAULT_TRIAGE_SETTINGS.emergencyThreshold,
            urgentThreshold:
              advSettings.urgentThreshold ??
              DEFAULT_TRIAGE_SETTINGS.urgentThreshold,
            combinationBonus: advSettings.enableSymptomCombinations ? 10 : 0,
            fuzzyMatchEnabled: advSettings.showPartialMatches ?? true,
          });
        }
      } catch {
        if (!cancelled) {
          setKeywordGroups([]);
          setSettings(DEFAULT_TRIAGE_SETTINGS);
        }
      } finally {
        if (!cancelled) {
          setLoadingConfig(false);
        }
      }
    };

    loadTriageConfig();
    return () => {
      cancelled = true;
    };
  }, []);

  const triage = useMemo(
    () => evaluateTriage(appointmentNote, keywordGroups, settings),
    [appointmentNote, keywordGroups, settings]
  );

  const recommendedSelection = useMemo(
    () =>
      selectBestDoctor(doctors, {
        department: triage.recommendedDepartment ?? "Family Medicine",
        loadByDoctorId: doctorLoadFactors,
      }),
    [doctors, triage.recommendedDepartment, doctorLoadFactors]
  );

  const resolvedDoctor = useMemo(() => {
    if (manualDoctorId) {
      const found = doctors.find((doc) => doc.id === manualDoctorId);
      if (found) return found;
    }
    return recommendedSelection.doctor ?? doctors[0] ?? null;
  }, [manualDoctorId, doctors, recommendedSelection.doctor]);

  const resolvedDoctorId = resolvedDoctor?.id ?? "";
  const resolvedDepartment =
    triage.recommendedDepartment ||
    resolvedDoctor?.department ||
    "General Medicine";

  useEffect(() => {
    if (loadingConfig || !resolvedDoctorId) return;

    const level = toPriorityLevel(triage.level);
    const isOverride = Boolean(
      manualDoctorId && manualDoctorId !== recommendedSelection.doctor?.id
    );
    const signature = `${level}|${triage.score}|${resolvedDepartment}|${resolvedDoctorId}|${isOverride}`;
    if (lastEmittedRef.current === signature) return;

    lastEmittedRef.current = signature;
    onPriorityAssigned(
      level,
      triage.score,
      resolvedDepartment,
      resolvedDoctorId,
      isOverride
    );
  }, [
    loadingConfig,
    triage.level,
    triage.score,
    resolvedDepartment,
    resolvedDoctorId,
    manualDoctorId,
    recommendedSelection.doctor?.id,
    onPriorityAssigned,
  ]);

  const groupedDoctors = useMemo(() => {
    const hasSymptomDepartment = Boolean(triage.recommendedDepartment);
    const recommendedIds = new Set(
      hasSymptomDepartment && recommendedSelection.matchedDepartment
        ? recommendedSelection.candidates.map((doc) => doc.id)
        : []
    );

    const byDept = new Map<string, Doctor[]>();
    const recommendedList: Doctor[] = [];

    for (const doc of doctors) {
      if (recommendedIds.has(doc.id)) {
        recommendedList.push(doc);
      } else {
        const dept = doc.department || "General Medicine";
        const existing = byDept.get(dept) ?? [];
        existing.push(doc);
        byDept.set(dept, existing);
      }
    }

    const sortByLoad = (list: Doctor[]) =>
      [...list].sort((a, b) => {
        const diff = (doctorLoadFactors[a.id] ?? 0) - (doctorLoadFactors[b.id] ?? 0);
        return diff !== 0 ? diff : a.id.localeCompare(b.id);
      });

    const groups: Array<{ label: string; doctors: Doctor[] }> = [];
    if (recommendedList.length > 0) {
      groups.push({
        label: `Recommended · ${triage.recommendedDepartment}`,
        doctors: sortByLoad(recommendedList),
      });
    }

    if (showAllDepartments || recommendedList.length === 0) {
      for (const [dept, list] of Array.from(byDept.entries()).sort(([a], [b]) =>
        a.localeCompare(b)
      )) {
        groups.push({ label: dept, doctors: sortByLoad(list) });
      }
    }

    return groups;
  }, [
    doctors,
    doctorLoadFactors,
    recommendedSelection.matchedDepartment,
    recommendedSelection.candidates,
    triage.recommendedDepartment,
    showAllDepartments,
  ]);

  if (loadingConfig) {
    return (
      <div
        role="status"
        className="flex items-center gap-2 text-xs text-muted-foreground"
      >
        <Loader2 className="size-3.5 animate-spin text-primary" aria-hidden="true" />
        <span>Loading triage configuration...</span>
      </div>
    );
  }

  const levelStyles =
    triage.level === "EMERGENCY"
      ? {
          badge: "bg-status-danger-subtle text-status-danger-foreground border-status-danger/30",
          Icon: AlertTriangle,
        }
      : triage.level === "URGENT"
        ? {
            badge: "bg-status-warning-subtle text-status-warning-foreground border-status-warning/30",
            Icon: Activity,
          }
        : {
            badge: "bg-status-success-subtle text-status-success-foreground border-status-success/30",
            Icon: HeartPulse,
          };

  const LevelIcon = levelStyles.Icon;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          className={cn(
            "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold",
            levelStyles.badge
          )}
        >
          <LevelIcon className="size-3.5" aria-hidden="true" />
          <span>{triage.level}</span>
          <span className="font-clinical opacity-80">· Score {triage.score}/100</span>
        </div>

        <span className="text-xs text-muted-foreground">
          Department:{" "}
          <strong className="font-medium text-foreground">
            {resolvedDepartment}
          </strong>
        </span>
      </div>

      {triage.matches.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {triage.matches.map((match) => (
            <span
              key={`${match.groupId}-${match.keyword}`}
              className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2 py-0.5 text-[11px] font-medium text-foreground"
            >
              <CheckCircle2 className="size-3 text-primary" aria-hidden="true" />
              <span>{match.keyword}</span>
              <span className="font-clinical text-muted-foreground">
                +{match.weight}
              </span>
            </span>
          ))}
        </div>
      )}

      {triage.negatedMatches.length > 0 && (
        <p className="text-[11px] text-muted-foreground">
          Excluded negated mentions:{" "}
          {triage.negatedMatches.map((m) => m.keyword).join(", ")}
        </p>
      )}

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label className="flex items-center gap-1.5 text-xs font-medium text-foreground">
            <Stethoscope className="size-3.5 text-primary" aria-hidden="true" />
            <span>Assigned Physician</span>
          </label>
          {Boolean(triage.recommendedDepartment) &&
            recommendedSelection.matchedDepartment && (
            <button
              type="button"
              onClick={() => setShowAllDepartments((prev) => !prev)}
              className="text-[11px] font-medium text-primary hover:underline"
            >
              {showAllDepartments
                ? "Recommended dept only"
                : "Show all departments"}
            </button>
          )}
        </div>
        <Select
          value={resolvedDoctorId || undefined}
          onValueChange={(value) => setManualDoctorId(value)}
          disabled={doctors.length === 0}
        >
          <SelectTrigger className="w-full bg-background">
            <SelectValue placeholder="Select physician" />
          </SelectTrigger>
          <SelectContent
            position="popper"
            sideOffset={4}
            className="max-h-60 overflow-y-auto"
          >
            {groupedDoctors.map((group) => (
              <SelectGroup key={group.label}>
                <SelectLabel className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {group.label}
                </SelectLabel>
                {group.doctors.map((doctor) => {
                  const isRecommended =
                    doctor.id === recommendedSelection.doctor?.id;
                  const activeLoad = doctorLoadFactors[doctor.id];
                  const loadSuffix =
                    typeof activeLoad === "number"
                      ? ` · ${activeLoad} active`
                      : "";
                  return (
                    <SelectItem key={doctor.id} value={doctor.id}>
                      {formatDoctorName(doctor.name)}
                      {doctor.specialization ? ` — ${doctor.specialization}` : ""}
                      {loadSuffix}
                      {isRecommended ? " (Recommended)" : ""}
                    </SelectItem>
                  );
                })}
              </SelectGroup>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
};

export default AppointmentPriorityAnalyzer;
