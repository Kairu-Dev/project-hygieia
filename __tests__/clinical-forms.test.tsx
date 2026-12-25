import { render, screen } from "@testing-library/react";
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

function TestClinicalForm() {
  const form = useForm({
    defaultValues: {
      patientName: "",
      reason: "",
      type: "",
      consent: false,
      gender: "female",
    },
  });

  return (
    <Form {...form}>
      <form>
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
          type="radio"
          control={form.control}
          name="gender"
          label="Gender"
          selectList={[
            { label: "Female", value: "female" },
            { label: "Male", value: "male" },
          ]}
        />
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
    expect(screen.getByText("Female")).toBeInTheDocument();
    expect(screen.getByText("Male")).toBeInTheDocument();

    expect(container.innerHTML).not.toContain("shad-");
    expect(container.innerHTML).not.toContain("bg-black-800");
    expect(container.innerHTML).not.toContain("dark-");
  });
});
