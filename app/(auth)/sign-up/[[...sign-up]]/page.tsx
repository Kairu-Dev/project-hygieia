"use client";

import { useSignUp } from "@clerk/nextjs";
import { Activity, Loader2, Mail } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { finalizeClerkAuth, getClerkErrorMessage } from "../../auth-helpers";

type SignUpStep = "start" | "continue" | "verify-email";

const SIGN_UP_FALLBACK_ERROR =
  "Unable to complete sign-up. Please review your details and try again.";

const SignUpPage = () => {
  const { signUp, errors, fetchStatus } = useSignUp();
  const router = useRouter();

  const [step, setStep] = useState<SignUpStep>("start");
  const [username, setUsername] = useState("");
  const [emailAddress, setEmailAddress] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const [loadingProvider, setLoadingProvider] = useState<string | null>(null);

  const isBusy = fetchStatus === "fetching";

  const getErrorMessage = (err: unknown): string =>
    getClerkErrorMessage(err, SIGN_UP_FALLBACK_ERROR);

  const navigateAfterFinalize = async () => {
    const errorMessage = await finalizeClerkAuth(
      signUp,
      router,
      SIGN_UP_FALLBACK_ERROR
    );
    if (errorMessage) {
      setLocalError(errorMessage);
    }
  };

  const handleSocialSignUp = async (
    provider: "google" | "apple",
    strategy: "oauth_google" | "oauth_apple"
  ) => {
    setLocalError(null);
    setLoadingProvider(provider);
    const { error } = await signUp.sso({
      strategy,
      redirectUrl: "/",
      redirectCallbackUrl: "/sso-callback",
    });
    if (error) {
      setLoadingProvider(null);
      setLocalError(getErrorMessage(error));
    }
  };

  const handleStartSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    const { error } = await signUp.password({
      username: username.trim() || undefined,
      emailAddress: emailAddress.trim(),
      password,
    });
    if (error) {
      setLocalError(getErrorMessage(error));
      return;
    }

    if (signUp.status === "complete") {
      await navigateAfterFinalize();
      return;
    }

    if (signUp.missingFields?.includes("username")) {
      setStep("continue");
      return;
    }

    const sendRes = await signUp.verifications.sendEmailCode();
    if (sendRes.error) {
      setLocalError(getErrorMessage(sendRes.error));
      return;
    }
    setStep("verify-email");
  };

  const handleContinueSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    if (!username.trim()) {
      setLocalError("Please choose a username.");
      return;
    }
    const { error } = await signUp.update({ username: username.trim() });
    if (error) {
      setLocalError(getErrorMessage(error));
      return;
    }

    if (signUp.status === "complete") {
      await navigateAfterFinalize();
      return;
    }

    if (signUp.unverifiedFields?.includes("email_address")) {
      const sendRes = await signUp.verifications.sendEmailCode();
      if (sendRes.error) {
        setLocalError(getErrorMessage(sendRes.error));
        return;
      }
      setStep("verify-email");
    }
  };

  const handleVerifySubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    if (!code.trim()) {
      setLocalError("Please enter the 6-digit verification code.");
      return;
    }
    const { error } = await signUp.verifications.verifyEmailCode({
      code: code.trim(),
    });
    if (error) {
      setLocalError(getErrorMessage(error));
      return;
    }
    if (signUp.status === "complete") {
      await navigateAfterFinalize();
    } else if (signUp.missingFields?.includes("username")) {
      setStep("continue");
    }
  };

  const usernameError = errors?.fields?.username?.message;
  const emailError = errors?.fields?.emailAddress?.message;
  const passwordError = errors?.fields?.password?.message;
  const codeError = errors?.fields?.code?.message;

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground lg:flex-row">
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between border-r border-border bg-surface-subtle p-12">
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
            Patient &amp; Clinical Onboarding
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">
            Create your Project Hygieia account.
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Book appointments, review medical records, and track billing statements
            from any desktop or mobile device.
          </p>
        </div>

        <p className="text-xs text-muted-foreground">
          © {new Date().getFullYear()} Project Hygieia IHMS
        </p>
      </div>

      <div className="flex items-center gap-2.5 border-b border-border bg-surface-subtle px-5 py-4 lg:hidden">
        <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <Activity className="size-4" aria-hidden="true" />
        </span>
        <span className="text-base font-semibold tracking-tight">
          Project Hygieia
        </span>
      </div>

      <div className="flex flex-1 items-center justify-center p-6 sm:p-8 lg:w-1/2">
        <div className="w-full max-w-md space-y-6">
          <div className="space-y-1.5">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">
              Create Account
            </h2>
            <p className="text-sm text-muted-foreground">
              Register for access to Project Hygieia.
            </p>
          </div>

          {step === "start" && (
            <form
              onSubmit={handleStartSubmit}
              className="space-y-5"
              noValidate
            >
              <div className="space-y-2.5">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleSocialSignUp("google", "oauth_google")}
                  disabled={loadingProvider !== null || isBusy}
                  className="min-h-[44px] w-full justify-center gap-2.5 bg-card"
                >
                  {loadingProvider === "google" ? (
                    <>
                      <Loader2 className="size-4 animate-spin text-primary" />
                      <span>Connecting...</span>
                    </>
                  ) : (
                    <>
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
                      <span>Continue with Google</span>
                    </>
                  )}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleSocialSignUp("apple", "oauth_apple")}
                  disabled={loadingProvider !== null || isBusy}
                  className="min-h-[44px] w-full justify-center gap-2.5 bg-card"
                >
                  {loadingProvider === "apple" ? (
                    <>
                      <Loader2 className="size-4 animate-spin text-primary" />
                      <span>Connecting...</span>
                    </>
                  ) : (
                    <>
                      <svg
                        viewBox="0 0 24 24"
                        width={18}
                        height={18}
                        aria-hidden="true"
                        className="shrink-0 fill-current"
                      >
                        <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
                      </svg>
                      <span>Continue with Apple</span>
                    </>
                  )}
                </Button>
              </div>

              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-border" />
                <span className="text-xs font-medium text-muted-foreground">
                  or continue with email
                </span>
                <div className="h-px flex-1 bg-border" />
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="signup-username">Username</Label>
                  <Input
                    id="signup-username"
                    type="text"
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Choose a username"
                    aria-invalid={Boolean(usernameError)}
                    className="h-11"
                  />
                  {usernameError && (
                    <p className="text-sm text-destructive" role="alert">
                      {usernameError}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="signup-email">Email Address</Label>
                  <Input
                    id="signup-email"
                    type="email"
                    autoComplete="email"
                    value={emailAddress}
                    onChange={(e) => setEmailAddress(e.target.value)}
                    placeholder="name@hospital.org"
                    aria-invalid={Boolean(emailError)}
                    className="h-11"
                  />
                  {emailError && (
                    <p className="text-sm text-destructive" role="alert">
                      {emailError}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="signup-password">Password</Label>
                  <Input
                    id="signup-password"
                    type="password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a strong password"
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

              {localError && (
                <p className="text-sm text-destructive" role="alert">
                  {localError}
                </p>
              )}

              <div id="clerk-captcha" />

              <Button
                type="submit"
                disabled={isBusy}
                className="min-h-[44px] w-full"
              >
                {isBusy ? "Creating Account..." : "Create Account"}
              </Button>
            </form>
          )}

          {step === "continue" && (
            <form
              onSubmit={handleContinueSubmit}
              className="space-y-5"
              noValidate
            >
              <div className="space-y-1">
                <h3 className="text-lg font-semibold text-foreground">
                  Complete Your Profile
                </h3>
                <p className="text-sm text-muted-foreground">
                  Choose a username to finish setting up your account.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="signup-continue-username">Username</Label>
                <Input
                  id="signup-continue-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Choose your username"
                  aria-invalid={Boolean(localError || usernameError)}
                  className="h-11"
                />
                {(localError || usernameError) && (
                  <p className="text-sm text-destructive" role="alert">
                    {localError || usernameError}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                disabled={isBusy}
                className="min-h-[44px] w-full"
              >
                {isBusy ? "Saving..." : "Continue"}
              </Button>
            </form>
          )}

          {step === "verify-email" && (
            <form
              onSubmit={handleVerifySubmit}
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
                  Enter the 6-digit verification code sent to your email address.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="signup-code">Verification Code</Label>
                <Input
                  id="signup-code"
                  type="text"
                  inputMode="numeric"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="000000"
                  aria-invalid={Boolean(localError || codeError)}
                  className="font-clinical h-11 text-center text-lg tracking-[0.25em]"
                />
                {(localError || codeError) && (
                  <p className="text-sm text-destructive" role="alert">
                    {localError || codeError}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                disabled={isBusy}
                className="min-h-[44px] w-full"
              >
                {isBusy ? "Verifying..." : "Verify Email"}
              </Button>
            </form>
          )}

          <div className="border-t border-border pt-5 text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link
              href="/sign-in"
              className="font-medium text-primary hover:underline"
            >
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SignUpPage;
