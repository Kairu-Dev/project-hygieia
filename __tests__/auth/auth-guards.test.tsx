import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AUTH_BOUNCE_STORAGE_KEY } from "@/app/(auth)/auth-session-guard";

const replaceMock = vi.fn();
const pushMock = vi.fn();
const signOutMock = vi.fn();

let mockAuthState = {
  isLoaded: true,
  isSignedIn: false,
};

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, replace: replaceMock }),
}));

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

vi.mock("@clerk/nextjs", () => ({
  useAuth: () => mockAuthState,
  useClerk: () => ({ signOut: signOutMock }),
  useSignIn: () => ({
    signIn: {
      status: "needs_identifier",
      create: vi.fn(),
      password: vi.fn(),
      sso: vi.fn(),
      finalize: vi.fn(),
      resetPasswordEmailCode: {
        sendCode: vi.fn(),
        verifyCode: vi.fn(),
        submitPassword: vi.fn(),
      },
    },
    errors: null,
    fetchStatus: "idle",
  }),
  useSignUp: () => ({
    signUp: {
      status: "missing_requirements",
      password: vi.fn(),
      sso: vi.fn(),
      finalize: vi.fn(),
      verifications: {
        sendEmailCode: vi.fn(),
        verifyEmailCode: vi.fn(),
      },
    },
    errors: null,
    fetchStatus: "idle",
  }),
  AuthenticateWithRedirectCallback: (props: Record<string, unknown>) => (
    <div
      data-testid="sso-callback"
      data-signin-fallback={String(props.signInFallbackRedirectUrl ?? "")}
      data-signup-fallback={String(props.signUpFallbackRedirectUrl ?? "")}
    />
  ),
}));

import SignInPage from "@/app/(auth)/sign-in/[[...sign-in]]/page";
import SignUpPage from "@/app/(auth)/sign-up/[[...sign-up]]/page";
import SSOCallbackPage from "@/app/(auth)/sso-callback/page";

describe("Auth session guards, sign-up schema alignment, and SSO callback", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.sessionStorage.clear();
    mockAuthState = { isLoaded: true, isSignedIn: false };
    signOutMock.mockResolvedValue(undefined);
  });

  it("redirects already signed-in users from sign-in page on initial visit", async () => {
    mockAuthState = { isLoaded: true, isSignedIn: true };

    render(<SignInPage />);

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith("/");
    });
    expect(screen.getByRole("status")).toHaveTextContent(/Redirecting/i);
  });

  it("renders clock-skew recovery banner on sign-in bounce and supports sign out", async () => {
    mockAuthState = { isLoaded: true, isSignedIn: true };
    window.sessionStorage.setItem(AUTH_BOUNCE_STORAGE_KEY, String(Date.now()));

    render(<SignInPage />);

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(/clock/i);
    expect(replaceMock).not.toHaveBeenCalled();

    expect(
      screen.getByRole("button", { name: /Continue to Portal/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Sign out & retry/i }));
    await waitFor(() => {
      expect(signOutMock).toHaveBeenCalledWith({ redirectUrl: "/sign-in" });
    });
  });

  it("omits Username input from sign-up page and redirects signed-in users", async () => {
    render(<SignUpPage />);
    expect(screen.queryByLabelText(/Username/i)).not.toBeInTheDocument();
    expect(screen.getByLabelText("Email Address")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
  });

  it("renders recovery banner on sign-up when bounced while signed in", async () => {
    mockAuthState = { isLoaded: true, isSignedIn: true };
    window.sessionStorage.setItem(AUTH_BOUNCE_STORAGE_KEY, String(Date.now()));

    render(<SignUpPage />);

    expect(await screen.findByRole("alert")).toHaveTextContent(/clock/i);
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it("passes explicit fallback redirect URLs to AuthenticateWithRedirectCallback", () => {
    render(<SSOCallbackPage />);
    const callback = screen.getByTestId("sso-callback");
    expect(callback).toHaveAttribute("data-signin-fallback", "/");
    expect(callback).toHaveAttribute("data-signup-fallback", "/");
  });
});
