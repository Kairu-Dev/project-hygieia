import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

vi.mock("@/app/actions/medical", () => ({
  addBodyFinding: vi.fn().mockResolvedValue({ success: true, msg: "Saved" }),
  resolveBodyFinding: vi.fn().mockResolvedValue({ success: true, msg: "Resolved" }),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("next/dynamic", () => ({
  default: () => {
    return function MockAnatomyCanvas({
      onSelectPoint,
    }: {
      onSelectPoint?: (p: { x: number; y: number; z: number; bodyRegion: string }) => void;
    }) {
      return (
        <button
          type="button"
          onClick={() => onSelectPoint?.({ x: 0.1, y: 0.8, z: 0.2, bodyRegion: "CHEST" })}
        >
          Mock 3D Mesh
        </button>
      );
    };
  },
}));

import { BodyFindingsPanel } from "@/components/clinical/body-findings-panel";
import type { BodyFindingItem } from "@/utils/services/medical";

const FINDINGS: BodyFindingItem[] = [
  {
    id: "bf_1",
    label: "Left knee mild effusion",
    bodyRegion: "LEFT_LEG",
    coordX: 0.16,
    coordY: -0.46,
    coordZ: 0.1,
    severity: "MODERATE",
    status: "ACTIVE",
    notes: "Tender on flexion",
    createdAt: "2026-12-27",
  },
];

describe("BodyFindingsPanel with 3D anatomy viewer", () => {
  it("falls back cleanly to List Overview message when WebGL is unavailable", () => {
    render(<BodyFindingsPanel patientId="pat_1" findings={FINDINGS} canEdit />);

    expect(screen.getByText("List Overview Mode")).toBeInTheDocument();
    expect(screen.getByText("Left knee mild effusion")).toBeInTheDocument();
  });

  it("toggles cleanly between 3D View and List Overview", () => {
    render(<BodyFindingsPanel patientId="pat_1" findings={FINDINGS} canEdit />);

    fireEvent.click(screen.getByRole("button", { name: "List Overview" }));
    expect(screen.queryByText("List Overview Mode")).not.toBeInTheDocument();
    expect(screen.getByText("Left knee mild effusion")).toBeInTheDocument();
  });
});
