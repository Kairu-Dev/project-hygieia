import fs from "node:fs";
import path from "node:path";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";

describe("Core UI primitives (Precision Clinical Utility)", () => {
  it("renders Input with aria-invalid error styling and uncontrolled defaultValue", () => {
    render(<Input aria-label="Patient ID" defaultValue="PAT-0042" aria-invalid="true" />);
    const input = screen.getByLabelText("Patient ID") as HTMLInputElement;
    expect(input.value).toBe("PAT-0042");
    expect(input.className).toContain("aria-[invalid=true]:border-destructive");
  });

  it("allows typing into an uncontrolled Input with onChange and no defaultValue", () => {
    const onChange = vi.fn();
    render(<Input aria-label="MRN" onChange={onChange} />);
    const input = screen.getByLabelText("MRN") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "MRN-9001" } });
    expect(input.value).toBe("MRN-9001");
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("renders clinical status Badge variants", () => {
    const { container } = render(
      <>
        <Badge variant="success">Completed</Badge>
        <Badge variant="warning">Pending</Badge>
        <Badge variant="danger">Critical</Badge>
        <Badge variant="info">In Progress</Badge>
      </>
    );

    expect(screen.getByText("Completed").className).toContain("bg-status-success-subtle");
    expect(screen.getByText("Pending").className).toContain("bg-status-warning-subtle");
    expect(screen.getByText("Critical").className).toContain("bg-status-danger-subtle");
    expect(screen.getByText("In Progress").className).toContain("bg-status-info-subtle");
    expect(container.innerHTML).not.toContain("border-l-4");
  });

  it("renders clinical Alert variants without side-stripe accents", () => {
    render(
      <Alert variant="warning">
        <AlertTitle>Pending Triage</AlertTitle>
        <AlertDescription>Awaiting vital signs entry.</AlertDescription>
      </Alert>
    );

    const alert = screen.getByRole("alert");
    expect(alert.className).toContain("bg-status-warning-subtle");
    expect(alert.className).not.toContain("border-l-4");
  });

  it("renders Button, Card, and Switch with accessible focus-visible rings", () => {
    render(
      <Card>
        <CardHeader>
          <CardTitle>Vitals</CardTitle>
        </CardHeader>
        <CardContent>
          <Button>Save Record</Button>
          <Switch aria-label="Auto-refresh queue" />
        </CardContent>
      </Card>
    );

    expect(screen.getByRole("button", { name: "Save Record" }).className).toContain(
      "focus-visible:ring-ring"
    );
    expect(screen.getByRole("switch", { name: "Auto-refresh queue" })).toBeInTheDocument();
  });

  // 02b-role-dashboards-and-clinical-records-revamp: block legacy CSS alias regressions
  it("contains zero legacy compatibility CSS classes across app/ and components/", () => {
    const legacyPattern =
      /bg-black-800|dark-[2-7]00|light-200|shad-(primary|danger|gray|input|textArea|select|dialog|error|alert)|doctorCard|text-(12|14|16|18|24|32|36)-(bold|semibold|medium|regular)/;
    const rootDir = process.cwd();
    const targetDirs = [path.join(rootDir, "app"), path.join(rootDir, "components")];
    const violations: string[] = [];

    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          walk(fullPath);
        } else if (/\.(ts|tsx|css)$/.test(entry.name)) {
          const content = fs.readFileSync(fullPath, "utf8");
          if (legacyPattern.test(content)) {
            violations.push(path.relative(rootDir, fullPath));
          }
        }
      }
    };

    targetDirs.forEach(walk);
    expect(violations).toEqual([]);
  });
});
