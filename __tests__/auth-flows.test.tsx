import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockSignIn = {
  status: "complete",
  create: vi.fn(),
  password: vi.fn(),
  sso: vi.fn(),
  finalize: vi.fn(),
  resetPasswordEmailCode: {
    sendCode: vi.fn(),
    verifyCode: vi.fn(),
    submitPassword: vi.fn(),
  },
};

const mockSignUp = {
  status: "missing_requirements",
  missingFields: [] as string[],
  unverifiedFields: ["email_address"] as string[],
  password: vi.fn(),
  sso: vi.fn(),
  update: vi.fn(),
  finalize: vi.fn(),
  verifications: {
    sendEmailCode: vi.fn(),
    verifyEmailCode: vi.fn(),
  },
};

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

vi.mock("@clerk/nextjs", () => ({
  useAuth: () => ({ isLoaded: true, isSignedIn: false }),
  useSignIn: () => ({ signIn: mockSignIn, errors: null, fetchStatus: "idle" }),
  useSignUp: () => ({ signUp: mockSignUp, errors: null, fetchStatus: "idle" }),
  useClerk: () => ({ signOut: vi.fn() }),
}));

import SignInPage from "@/app/(auth)/sign-in/[[...sign-in]]/page";
import SignUpPage from "@/app/(auth)/sign-up/[[...sign-up]]/page";

describe("Hygieia × Fuselab auth flows", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders Obsidian brand panel and Daylight sign-in card with OAuth and email input", () => {
    render(<SignInPage />);
    expect(screen.getByText("Sign in to Hygieia")).toBeInTheDocument();
    expect(
      screen.getByText(/Unified hospital care, triage, and records/i)
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Continue with Google/i })).toBeInTheDocument();
    expect(screen.getByLabelText("Email Address")).toBeInTheDocument();
  });

  it("renders Obsidian brand panel and Daylight sign-up card", () => {
    render(<SignUpPage />);
    expect(screen.getByRole("heading", { name: "Create Account" })).toBeInTheDocument();
    expect(
      screen.getByText(/Create your Project Hygieia account/i)
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Continue with Google/i })).toBeInTheDocument();
  });
});
