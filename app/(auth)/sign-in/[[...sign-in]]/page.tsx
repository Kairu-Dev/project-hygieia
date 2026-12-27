"use client";

import { useSignIn } from "@clerk/nextjs";
import { Activity, Mail } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { finalizeClerkAuth, getClerkErrorMessage } from "../../auth-helpers";
import {
  AuthRedirectingNotice,
  AuthSessionRecoveryBanner,
  useAuthSessionGuard,
} from "../../auth-session-guard";

type SignInStep =
  | "start"
  | "password"
  | "forgot-password"
  | "reset-code"
  | "reset-password";

const SIGN_IN_FALLBACK_ERROR =
  "Unable to complete sign-in. Please check your details and try again.";

const SignInPage = () => {
  const { signIn, errors, fetchStatus } = useSignIn();
  const router = useRouter();
  const {
    isRedirecting,
    showRecovery,
    signingOut,
    handleContinue,
    handleSignOut,
  } = useAuthSessionGuard();

  const [step, setStep] = useState<SignInStep>("start");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const [loadingProvider, setLoadingProvider] = useState<string | null>(null);

  const isBusy = fetchStatus === "fetching";

  const getErrorMessage = (err: unknown): string =>
    getClerkErrorMessage(err, SIGN_IN_FALLBACK_ERROR);

  const navigateAfterFinalize = async () => {
    const errorMessage = await finalizeClerkAuth(
      signIn,
      router,
      SIGN_IN_FALLBACK_ERROR
    );
    if (errorMessage) {
      setLocalError(errorMessage);
    }
  };

  const handleOAuth = async (strategy: "oauth_google" | "oauth_apple") => {
    setLocalError(null);
    setLoadingProvider(strategy);
    const { error } = await signIn.sso({
      strategy,
      redirectUrl: "/",
      redirectCallbackUrl: "/sso-callback",
    });
    if (error) {
      setLoadingProvider(null);
      setLocalError(getErrorMessage(error));
    }
  };

  const handleIdentifierSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    if (!identifier.trim()) {
      setLocalError("Please enter your email address.");
      return;
    }
    const { error } = await signIn.create({ identifier: identifier.trim() });
    if (error) {
      setLocalError(getErrorMessage(error));
      return;
    }
    setStep("password");
  };

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    if (!password) {
      setLocalError("Please enter your password.");
      return;
    }
    const { error } = await signIn.password({
      identifier: identifier.trim(),
      password,
    });
    if (error) {
      setLocalError(getErrorMessage(error));
      return;
    }
    if (signIn.status === "complete") {
      await navigateAfterFinalize();
    } else {
      setLocalError("Additional verification is required to complete sign-in.");
    }
  };

  const handleSendResetCode = async () => {
    setLocalError(null);
    if (signIn.status !== "needs_first_factor") {
      const createRes = await signIn.create({ identifier: identifier.trim() });
      if (createRes.error) {
        setLocalError(getErrorMessage(createRes.error));
        return;
      }
    }
    const { error } = await signIn.resetPasswordEmailCode.sendCode();
    if (error) {
      setLocalError(getErrorMessage(error));
      return;
    }
    setStep("reset-code");
  };

  const handleResetCodeSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    if (!resetCode.trim()) {
      setLocalError("Please enter the 6-digit reset code.");
      return;
    }
    const { error } = await signIn.resetPasswordEmailCode.verifyCode({
      code: resetCode.trim(),
    });
    if (error) {
      setLocalError(getErrorMessage(error));
      return;
    }
    if (signIn.status === "needs_new_password") {
      setStep("reset-password");
    }
  };

  const handleNewPasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    if (newPassword !== confirmPassword) {
      setLocalError("Passwords do not match.");
      return;
    }
    const { error } = await signIn.resetPasswordEmailCode.submitPassword({
      password: newPassword,
    });
    if (error) {
      setLocalError(getErrorMessage(error));
      return;
    }
    if (signIn.status === "complete") {
      await navigateAfterFinalize();
    }
  };

  const identifierError = localError || errors?.fields?.identifier?.message;
  const passwordError = localError || errors?.fields?.password?.message;
  const codeError = localError || errors?.fields?.code?.message;

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground lg:flex-row">
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between bg-[#0F172A] p-12 text-white">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <Activity className="size-5" aria-hidden="true" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-white">
            Project Hygieia
          </span>
        </Link>

        <div className="max-w-md space-y-4">
          <p className="font-clinical text-xs font-medium uppercase tracking-widest text-teal-300">
            Clinical &amp; Patient Portal
          </p>
          <h1 className="font-display text-3xl font-bold leading-tight tracking-tight text-white">
            Unified hospital care, triage, and records in one workspace.
          </h1>
          <p className="text-sm leading-relaxed text-slate-300">
            Securely access role-tailored dashboards for physicians, nurses,
            administrators, and patients with encrypted session protection.
          </p>
        </div>

        <p className="font-clinical text-xs text-slate-400">
          © {new Date().getFullYear()} Project Hygieia IHMS
        </p>
      </div>

      <div className="flex items-center gap-2.5 border-b border-border bg-surface-subtle px-5 py-4 lg:hidden">
        <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Activity className="size-4" aria-hidden="true" />
        </span>
        <span className="font-display text-base font-bold tracking-tight">
          Project Hygieia
        </span>
      </div>

      <div className="flex flex-1 items-center justify-center p-6 sm:p-8 lg:w-1/2">
        <div className="w-full max-w-md space-y-6 rounded-2xl border border-border bg-card p-6 sm:p-8">
          <div className="space-y-1.5">
            <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
              Sign in to Hygieia
            </h2>
            <p className="text-sm text-muted-foreground">
              Enter your credentials to access your clinical or patient portal.
            </p>
          </div>

          {showRecovery && (
            <AuthSessionRecoveryBanner
              signingOut={signingOut}
              onContinue={handleContinue}
              onSignOut={handleSignOut}
            />
          )}

          {isRedirecting && <AuthRedirectingNotice />}

          {!showRecovery && !isRedirecting && step === "start" && (
            <form
              onSubmit={handleIdentifierSubmit}
              className="space-y-5"
              noValidate
            >
              <div className="space-y-2.5">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleOAuth("oauth_google")}
                  disabled={loadingProvider !== null || isBusy}
                  className="min-h-[44px] w-full justify-center gap-2.5 bg-card"
                >
                  <svg
                    viewBox="0 0 24 24"
                    width={18}
                    height={18}
                    aria-hidden="true"
                    className="shrink-0"
                  >
                    <path
                      d="M18.977 4.322L16 7.3c-1.023-.838-2.326-1.35-3.768-1.35-2.69 0-4.95 1.73-5.74 4.152l-3.44-2.635c1.656-3.387 5.134-5.705 9.18-5.705 2.605 0 4.93.977 6.745 2.56z"
                      fill="#EA4335"
                    />
                    <path
                      d="M6.186 12c0 .66.102 1.293.307 1.89L3.05 16.533C2.38 15.17 2 13.63 2 12s.38-3.173 1.05-4.533l3.443 2.635c-.204.595-.307 1.238-.307 1.898z"
                      fill="#FBBC05"
                    />
                    <path
                      d="M18.893 19.688c-1.786 1.667-4.168 2.55-6.66 2.55-4.048 0-7.526-2.317-9.18-5.705l3.44-2.635c.79 2.42 3.05 4.152 5.74 4.152 1.32 0 2.474-.308 3.395-.895l3.265 2.533z"
                      fill="#34A853"
                    />
                    <path
                      d="M22 12c0 3.34-1.22 5.948-3.107 7.688l-3.265-2.53c1.07-.67 1.814-1.713 2.093-3.063h-5.488V10.14h9.535c.14.603.233 1.255.233 1.86z"
                      fill="#4285F4"
                    />
                  </svg>
                  <span>
                    {loadingProvider === "oauth_google"
                      ? "Connecting..."
                      : "Continue with Google"}
                  </span>
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleOAuth("oauth_apple")}
                  disabled={loadingProvider !== null || isBusy}
                  className="min-h-[44px] w-full justify-center gap-2.5 bg-card"
                >
                  <svg
                    viewBox="0 0 24 24"
                    width={18}
                    height={18}
                    aria-hidden="true"
                    className="shrink-0 fill-current"
                  >
                    <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
                  </svg>
                  <span>
                    {loadingProvider === "oauth_apple"
                      ? "Connecting..."
                      : "Continue with Apple"}
                  </span>
                </Button>
              </div>

              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-border" />
                <span className="text-xs font-medium text-muted-foreground">
                  or continue with email
                </span>
                <div className="h-px flex-1 bg-border" />
              </div>

              <div className="space-y-2">
                <Label htmlFor="signin-identifier">Email Address</Label>
                <Input
                  id="signin-identifier"
                  type="email"
                  autoComplete="email"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="name@hospital.org"
                  aria-invalid={Boolean(identifierError)}
                  className="h-11"
                />
                {identifierError && (
                  <p className="text-sm text-destructive" role="alert">
                    {identifierError}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                disabled={isBusy}
                className="min-h-[44px] w-full"
              >
                {isBusy ? "Continuing..." : "Continue"}
              </Button>
            </form>
          )}

          {!showRecovery && !isRedirecting && step === "password" && (
            <form
              onSubmit={handlePasswordSubmit}
              className="space-y-5"
              noValidate
            >
              <div className="space-y-2">
                <Label htmlFor="signin-password">Password</Label>
                <Input
                  id="signin-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  aria-invalid={Boolean(passwordError)}
                  className="h-11"
                />
                {passwordError && (
                  <p className="text-sm text-destructive" role="alert">
                    {passwordError}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-3">
                <Button
                  type="submit"
                  disabled={isBusy}
                  className="min-h-[44px] w-full"
                >
                  {isBusy ? "Signing In..." : "Sign In"}
                </Button>

                <button
                  type="button"
                  onClick={() => {
                    setLocalError(null);
                    setStep("forgot-password");
                  }}
                  className="min-h-[44px] text-center text-sm font-medium text-primary hover:underline"
                >
                  Forgot your password?
                </button>
              </div>
            </form>
          )}

          {!showRecovery && !isRedirecting && step === "forgot-password" && (
            <div className="space-y-5">
              <div className="space-y-1">
                <h3 className="text-lg font-semibold text-foreground">
                  Reset Password
                </h3>
                <p className="text-sm text-muted-foreground">
                  Send a 6-digit verification code to your email address.
                </p>
              </div>

              {localError && (
                <p className="text-sm text-destructive" role="alert">
                  {localError}
                </p>
              )}

              <div className="flex flex-col gap-3 sm:flex-row">
                <Button
                  type="button"
                  onClick={handleSendResetCode}
                  disabled={isBusy}
                  className="min-h-[44px] flex-1"
                >
                  {isBusy ? "Sending..." : "Reset via Email"}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setLocalError(null);
                    setStep("password");
                  }}
                  className="min-h-[44px] flex-1"
                >
                  Go Back
                </Button>
              </div>
            </div>
          )}

          {!showRecovery && !isRedirecting && step === "reset-code" && (
            <form
              onSubmit={handleResetCodeSubmit}
              className="space-y-5"
              noValidate
            >
              <div className="space-y-2">
                <div className="flex size-10 items-center justify-center rounded-md border border-border bg-surface-subtle text-primary">
                  <Mail className="size-5" aria-hidden="true" />
                </div>
                <h3 className="text-lg font-semibold text-foreground">
                  Check Your Email
                </h3>
                <p className="text-sm text-muted-foreground">
                  We sent a reset code to{" "}
                  <span className="font-medium text-foreground">{identifier}</span>
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="signin-reset-code">Reset Code</Label>
                <Input
                  id="signin-reset-code"
                  type="text"
                  inputMode="numeric"
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                  placeholder="000000"
                  aria-invalid={Boolean(codeError)}
                  className="font-clinical h-11 text-center text-lg tracking-[0.25em]"
                />
                {codeError && (
                  <p className="text-sm text-destructive" role="alert">
                    {codeError}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                disabled={isBusy}
                className="min-h-[44px] w-full"
              >
                {isBusy ? "Verifying..." : "Reset Password"}
              </Button>
            </form>
          )}

          {!showRecovery && !isRedirecting && step === "reset-password" && (
            <form
              onSubmit={handleNewPasswordSubmit}
              className="space-y-5"
              noValidate
            >
              <div className="space-y-1">
                <h3 className="text-lg font-semibold text-foreground">
                  Create New Password
                </h3>
                <p className="text-sm text-muted-foreground">
                  Enter and confirm your new account password.
                </p>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="signin-new-password">New Password</Label>
                  <Input
                    id="signin-new-password"
                    type="password"
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Create a strong password"
                    className="h-11"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="signin-confirm-password">
                    Confirm Password
                  </Label>
                  <Input
                    id="signin-confirm-password"
                    type="password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm your password"
                    aria-invalid={Boolean(passwordError)}
                    className="h-11"
                  />
                  {passwordError && (
                    <p className="text-sm text-destructive" role="alert">
                      {passwordError}
                    </p>
                  )}
                </div>
              </div>

              <Button
                type="submit"
                disabled={isBusy}
                className="min-h-[44px] w-full"
              >
                {isBusy ? "Updating..." : "Update Password"}
              </Button>
            </form>
          )}

          <div className="border-t border-border pt-5 text-center text-sm text-muted-foreground">
            Don&apos;t have an account?{" "}
            <Link
              href="/sign-up"
              className="font-medium text-primary hover:underline"
            >
              Sign up
            </Link>
          </div>
        </div>
      </div>

      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between border-l border-border bg-surface-subtle p-12">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Activity className="size-5" aria-hidden="true" />
          </span>
          <span className="text-lg font-semibold tracking-tight text-foreground">
            Project Hygieia
          </span>
        </Link>

        <div className="max-w-md space-y-4">
          <p className="font-clinical text-xs font-medium uppercase tracking-wider text-primary">
            Clinical Operations Platform
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">
            Built for clear clinical handoffs across every shift.
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Access patient queues, vital signs, diagnoses, referrals, and billing
            with role-scoped permissions and daylight or night-shift visibility.
          </p>
        </div>

        <p className="text-xs text-muted-foreground">
          © {new Date().getFullYear()} Project Hygieia IHMS
        </p>
      </div>
    </div>
  );
};

export default SignInPage;
