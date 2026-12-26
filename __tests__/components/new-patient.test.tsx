import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

beforeAll(() => {
  if (typeof globalThis.ResizeObserver === "undefined") {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

const pushMock = vi.fn();
const createNewPatientMock = vi.fn();
const updatePatientMock = vi.fn();
const toastSuccessMock = vi.fn();
const toastErrorMock = vi.fn();

let mockUser: {
  id: string;
  firstName?: string | null;
  lastName?: string | null;
  emailAddresses?: Array<{ emailAddress: string }>;
  phoneNumbers?: Array<{ phoneNumber: string }>;
} | null = {
  id: "user_1",
  firstName: "Maria",
  lastName: "Santos",
  emailAddresses: [{ emailAddress: "maria@example.com" }],
  phoneNumbers: [],
};

vi.mock("@clerk/nextjs", () => ({
  useUser: () => ({ user: mockUser }),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

vi.mock("@/app/actions/patient-action", () => ({
  createNewPatient: (...args: unknown[]) => createNewPatientMock(...args),
  updatePatient: (...args: unknown[]) => updatePatientMock(...args),
}));

vi.mock("sonner", () => ({
  toast: {
    success: (...args: unknown[]) => toastSuccessMock(...args),
    error: (...args: unknown[]) => toastErrorMock(...args),
  },
}));

import { NewPatient } from "@/components/new-patient";

describe("NewPatient focus-safe hydration, select prompts, and submit UX", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUser = {
      id: "user_1",
      firstName: "Maria",
      lastName: "Santos",
      emailAddresses: [{ emailAddress: "maria@example.com" }],
      phoneNumbers: [],
    };
  });

  it("preserves user-entered fields when Clerk user object reference changes on tab focus (BUG-08)", () => {
    const { rerender } = render(<NewPatient type="create" />);

    const addressInput = screen.getByLabelText("Address") as HTMLInputElement;
    fireEvent.change(addressInput, {
      target: { value: "456 Mabini Street, Makati" },
    });
    expect(addressInput.value).toBe("456 Mabini Street, Makati");

    mockUser = {
      id: "user_1",
      firstName: "Maria",
      lastName: "Santos",
      emailAddresses: [{ emailAddress: "maria@example.com" }],
      phoneNumbers: [],
    };
    rerender(<NewPatient type="create" />);

    expect(
      (screen.getByLabelText("Address") as HTMLInputElement).value
    ).toBe("456 Mabini Street, Makati");
  });

  it("renders explicit muted select prompts instead of pre-filled Male/Single/Mother (BUG-07)", () => {
    render(<NewPatient type="create" />);
    expect(screen.getByText("Select gender")).toBeInTheDocument();
    expect(screen.getByText("Select marital status")).toBeInTheDocument();
    expect(screen.getByText("Select relationship")).toBeInTheDocument();
  });

  it("shows summary toast when submitting an incomplete form (BUG-09)", async () => {
    render(<NewPatient type="create" />);
    fireEvent.click(screen.getByRole("button", { name: "Submit" }));

    await waitFor(() => {
      expect(toastErrorMock).toHaveBeenCalledWith(
        expect.stringMatching(/highlighted field/i),
        expect.objectContaining({ id: "patient-form-invalid" })
      );
    });
  });
});
