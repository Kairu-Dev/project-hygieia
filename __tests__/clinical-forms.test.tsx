import { fireEvent, render, screen } from "@testing-library/react";
import { useForm } from "react-hook-form";
import { beforeAll, describe, expect, it } from "vitest";
import { CustomInput } from "@/components/custom-input";
import { Form } from "@/components/ui/form";

beforeAll(() => {
  if (typeof globalThis.ResizeObserver === "undefined") {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

function TestClinicalForm({
  onSubmitValues,
}: {
  onSubmitValues?: (values: Record<string, unknown>) => void;
}) {
  const form = useForm({
    defaultValues: {
      patientName: "",
      reason: "",
      type: "",
      consent: false,
      urgent: false,
      gender: "female",
    },
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit((values) => onSubmitValues?.(values))}>
        <CustomInput
          type="input"
          control={form.control}
          name="patientName"
          label="Patient Name"
          placeholder="Enter full name"
        />
        <CustomInput
          type="textarea"
          control={form.control}
          name="reason"
          label="Reason for Visit"
          placeholder="Describe symptoms"
        />
        <CustomInput
          type="select"
          control={form.control}
          name="type"
          label="Appointment Type"
          placeholder="Select type"
          selectList={[
            { label: "General Consultation", value: "General Consultation" },
            { label: "Emergency", value: "Emergency" },
          ]}
        />
        <CustomInput
          type="checkbox"
          control={form.control}
          name="consent"
          label="Treatment Consent"
          placeholder="Patient consents to clinical review."
        />
        <CustomInput
          type="switch"
          control={form.control}
          name="urgent"
          label="Urgent Flag"
          placeholder="Prioritize this intake."
        />
        <CustomInput
          type="radio"
          control={form.control}
          name="gender"
          label="Gender"
          selectList={[
            { label: "Female", value: "female" },
            { label: "Male", value: "male" },
          ]}
        />
        <button type="submit">Submit</button>
      </form>
    </Form>
  );
}

describe("Clinical forms & CustomInput controls", () => {
  it("renders native UI primitives without legacy .shad-* classes", () => {
    const { container } = render(<TestClinicalForm />);

    expect(screen.getByLabelText("Patient Name")).toBeInTheDocument();
    expect(screen.getByLabelText("Reason for Visit")).toBeInTheDocument();
    expect(screen.getByText("Appointment Type")).toBeInTheDocument();
    expect(screen.getByLabelText("Treatment Consent")).toBeInTheDocument();
    expect(screen.getByLabelText("Urgent Flag")).toBeInTheDocument();
    expect(screen.getByText("Female")).toBeInTheDocument();
    expect(screen.getByText("Male")).toBeInTheDocument();

    expect(container.innerHTML).not.toContain("shad-");
    expect(container.innerHTML).not.toContain("bg-black-800");
    expect(container.innerHTML).not.toContain("dark-");
  });

  it("synchronizes controlled state for checkbox, switch, and radio", () => {
    render(<TestClinicalForm />);

    const checkbox = screen.getByRole("checkbox", { name: "Treatment Consent" });
    expect(checkbox).toHaveAttribute("data-state", "unchecked");
    fireEvent.click(checkbox);
    expect(checkbox).toHaveAttribute("data-state", "checked");
    fireEvent.click(checkbox);
    expect(checkbox).toHaveAttribute("data-state", "unchecked");

    const toggle = screen.getByRole("switch", { name: "Urgent Flag" });
    expect(toggle).toHaveAttribute("data-state", "unchecked");
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("data-state", "checked");

    const maleRadio = screen.getByRole("radio", { name: "Male" });
    const femaleRadio = screen.getByRole("radio", { name: "Female" });
    expect(femaleRadio).toHaveAttribute("data-state", "checked");
    fireEvent.click(maleRadio);
    expect(maleRadio).toHaveAttribute("data-state", "checked");
    expect(femaleRadio).toHaveAttribute("data-state", "unchecked");
  });
});
