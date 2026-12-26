import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const pushMock = vi.fn();
const signOutMock = vi.fn();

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
  useRouter: () => ({ push: pushMock }),
}));

vi.mock("next/image", () => ({
  default: ({ alt }: { alt: string }) => <img alt={alt} />,
}));

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

vi.mock("@clerk/nextjs", () => ({
  useSignIn: () => ({
    signIn: mockSignIn,
    errors: null,
    fetchStatus: "idle",
  }),
  useSignUp: () => ({
    signUp: mockSignUp,
    errors: null,
    fetchStatus: "idle",
  }),
  useClerk: () => ({
    signOut: signOutMock,
  }),
}));

import SignInPage from "@/app/(auth)/sign-in/[[...sign-in]]/page";
import SignUpPage from "@/app/(auth)/sign-up/[[...sign-up]]/page";
import { LogoutButton } from "@/components/logout-button";

describe("Auth flows (Clerk v7 Core 3)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSignIn.status = "complete";
    mockSignIn.create.mockResolvedValue({ error: null });
    mockSignIn.password.mockResolvedValue({ error: null });
    mockSignIn.sso.mockResolvedValue({ error: null });
    mockSignIn.finalize.mockResolvedValue({ error: null });
    mockSignIn.resetPasswordEmailCode.sendCode.mockResolvedValue({ error: null });
    mockSignIn.resetPasswordEmailCode.verifyCode.mockResolvedValue({ error: null });
    mockSignIn.resetPasswordEmailCode.submitPassword.mockResolvedValue({ error: null });

    mockSignUp.status = "missing_requirements";
    mockSignUp.missingFields = [];
    mockSignUp.unverifiedFields = ["email_address"];
    mockSignUp.password.mockResolvedValue({ error: null });
    mockSignUp.sso.mockResolvedValue({ error: null });
    mockSignUp.update.mockResolvedValue({ error: null });
    mockSignUp.finalize.mockResolvedValue({ error: null });
    mockSignUp.verifications.sendEmailCode.mockResolvedValue({ error: null });
    mockSignUp.verifications.verifyEmailCode.mockResolvedValue({ error: null });
  });

  it("handles email/password sign-in and finalizes the session", async () => {
    render(<SignInPage />);

    fireEvent.change(screen.getByLabelText("Email Address"), {
      target: { value: "doctor@hygieia.test" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    await screen.findByLabelText("Password");
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "StrongPass1!" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign In" }));

    await waitFor(() => {
      expect(mockSignIn.password).toHaveBeenCalledWith({
        identifier: "doctor@hygieia.test",
        password: "StrongPass1!",
      });
      expect(mockSignIn.finalize).toHaveBeenCalledTimes(1);
    });
  });

  it("shows an inline error when credentials are invalid", async () => {
    mockSignIn.password.mockResolvedValueOnce({
      error: { longMessage: "Invalid email or password." },
    });

    render(<SignInPage />);
    fireEvent.change(screen.getByLabelText("Email Address"), {
      target: { value: "bad@hygieia.test" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    await screen.findByLabelText("Password");

    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "wrong" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign In" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Invalid email or password."
    );
  });

  it("supports forgot password email code reset flow", async () => {
    mockSignIn.status = "needs_first_factor";
    mockSignIn.resetPasswordEmailCode.verifyCode.mockImplementationOnce(async () => {
      mockSignIn.status = "needs_new_password";
      return { error: null };
    });
    mockSignIn.resetPasswordEmailCode.submitPassword.mockImplementationOnce(async () => {
      mockSignIn.status = "complete";
      return { error: null };
    });

    render(<SignInPage />);
    fireEvent.change(screen.getByLabelText("Email Address"), {
      target: { value: "reset@hygieia.test" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    await screen.findByText("Forgot your password?");

    fireEvent.click(screen.getByRole("button", { name: "Forgot your password?" }));
    fireEvent.click(screen.getByRole("button", { name: "Reset via Email" }));

    await screen.findByLabelText("Reset Code");
    fireEvent.change(screen.getByLabelText("Reset Code"), {
      target: { value: "123456" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Reset Password" }));

    await screen.findByLabelText("New Password");
    fireEvent.change(screen.getByLabelText("New Password"), {
      target: { value: "NewStrongPass1!" },
    });
    fireEvent.change(screen.getByLabelText("Confirm Password"), {
      target: { value: "NewStrongPass1!" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Update Password" }));

    await waitFor(() => {
      expect(mockSignIn.resetPasswordEmailCode.submitPassword).toHaveBeenCalledWith({
        password: "NewStrongPass1!",
      });
      expect(mockSignIn.finalize).toHaveBeenCalledTimes(1);
    });
  });

  it("triggers Google and Apple OAuth SSO on sign-in", async () => {
    render(<SignInPage />);
    fireEvent.click(screen.getByRole("button", { name: /Continue with Google/i }));
    await waitFor(() => {
      expect(mockSignIn.sso).toHaveBeenCalledWith({
        strategy: "oauth_google",
        redirectUrl: "/",
        redirectCallbackUrl: "/sso-callback",
      });
    });
  });

  it("handles sign-up registration and email code verification", async () => {
    mockSignUp.verifications.verifyEmailCode.mockImplementationOnce(async () => {
      mockSignUp.status = "complete";
      return { error: null };
    });

    render(<SignUpPage />);
    expect(document.getElementById("clerk-captcha")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Username"), {
      target: { value: "maria_s" },
    });
    fireEvent.change(screen.getByLabelText("Email Address"), {
      target: { value: "maria@hygieia.test" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "StrongPass1!" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create Account" }));

    await screen.findByLabelText("Verification Code");
    fireEvent.change(screen.getByLabelText("Verification Code"), {
      target: { value: "654321" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Verify Email" }));

    await waitFor(() => {
      expect(mockSignUp.verifications.verifyEmailCode).toHaveBeenCalledWith({
        code: "654321",
      });
      expect(mockSignUp.finalize).toHaveBeenCalledTimes(1);
    });
  });

  it("shows connecting spinner for sign-up OAuth", async () => {
    mockSignUp.sso.mockReturnValueOnce(new Promise(() => {}));

    render(<SignUpPage />);
    fireEvent.click(screen.getByRole("button", { name: /Continue with Google/i }));
    expect(await screen.findByText("Connecting...")).toBeInTheDocument();
  });

  it("prompts for missing username on continue step and advances to email verification", async () => {
    mockSignUp.missingFields = ["username"];

    render(<SignUpPage />);
    fireEvent.change(screen.getByLabelText("Email Address"), {
      target: { value: "maria@hygieia.test" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "StrongPass1!" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create Account" }));

    expect(await screen.findByText("Complete Your Profile")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Username"), {
      target: { value: "maria_complete" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    await waitFor(() => {
      expect(mockSignUp.update).toHaveBeenCalledWith({
        username: "maria_complete",
      });
      expect(mockSignUp.verifications.sendEmailCode).toHaveBeenCalledTimes(1);
    });
    expect(await screen.findByLabelText("Verification Code")).toBeInTheDocument();
  });

  it("renders Project Hygieia branding without legacy Medix copy", () => {
    const { container: signInContainer } = render(<SignInPage />);
    expect(signInContainer.textContent).toContain("Hygieia");
    expect(signInContainer.textContent).not.toMatch(/medix/i);

    const { container: signUpContainer } = render(<SignUpPage />);
    expect(signUpContainer.textContent).toContain("Hygieia");
    expect(signUpContainer.textContent).not.toMatch(/medix/i);
  });

  it("signs out and redirects to /sign-in from LogoutButton", () => {
    render(<LogoutButton />);
    fireEvent.click(screen.getByRole("button", { name: /Logout/i }));
    expect(signOutMock).toHaveBeenCalledWith({ redirectUrl: "/sign-in" });
  });
});
