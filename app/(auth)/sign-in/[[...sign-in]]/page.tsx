"use client";

import { useSignIn } from "@clerk/nextjs";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { finalizeClerkAuth, getClerkErrorMessage } from "../../auth-helpers";

type SignInStep =
  | "start"
  | "password"
  | "forgot-password"
  | "reset-code"
  | "reset-password";

const SignInPage = () => {
  const { signIn, errors, fetchStatus } = useSignIn();
  const router = useRouter();

  const [step, setStep] = useState<SignInStep>("start");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const [loadingProvider, setLoadingProvider] = useState<string | null>(null);

  const isBusy = fetchStatus === "fetching";

  const SIGN_IN_FALLBACK_ERROR =
    "Unable to complete sign-in. Please check your details and try again.";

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
    <div className="min-h-screen bg-gray-900 flex flex-col lg:flex-row">
      {/* Left Side - Sign In Form */}
      <div className="flex-1 lg:w-1/2 flex items-center justify-center p-4 sm:p-6 lg:p-8 order-2 lg:order-1">
        <div className="w-full max-w-md">
          <div className="text-center mb-6 lg:mb-8">
            <h2 className="text-2xl sm:text-3xl font-bold text-white mb-2">
              Welcome Back
            </h2>
            <p className="text-gray-400 text-sm sm:text-base">
              Sign in to your Medix account
            </p>
          </div>

          {step === "start" && (
            <form
              onSubmit={handleIdentifierSubmit}
              className="space-y-4 sm:space-y-6"
              noValidate
            >
              {/* Social Sign In Buttons */}
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => handleOAuth("oauth_google")}
                  disabled={loadingProvider !== null || isBusy}
                  className="w-full bg-gray-800 hover:bg-gray-700 border border-gray-700 hover:border-blue-500/50 rounded-xl p-3 text-white flex items-center justify-center gap-3 font-medium transition-all duration-200 group text-sm sm:text-base disabled:opacity-50"
                >
                  <svg
                    viewBox="0 0 24 24"
                    width={20}
                    height={20}
                    className="flex-shrink-0"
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
                  <span className="group-hover:text-blue-400 transition-colors">
                    {loadingProvider === "oauth_google"
                      ? "Connecting..."
                      : "Continue with Google"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleOAuth("oauth_apple")}
                  disabled={loadingProvider !== null || isBusy}
                  className="w-full bg-gray-800 hover:bg-gray-700 border border-gray-700 hover:border-blue-500/50 rounded-xl p-3 text-white flex items-center justify-center gap-3 font-medium transition-all duration-200 group text-sm sm:text-base disabled:opacity-50"
                >
                  <svg
                    viewBox="0 0 24 24"
                    width={20}
                    height={20}
                    className="flex-shrink-0"
                  >
                    <path
                      fill="white"
                      d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z"
                    />
                  </svg>
                  <span className="group-hover:text-blue-400 transition-colors">
                    {loadingProvider === "oauth_apple"
                      ? "Connecting..."
                      : "Continue with Apple"}
                  </span>
                </button>
              </div>

              {/* Divider */}
              <div className="flex items-center gap-4">
                <div className="flex-1 h-px bg-gradient-to-r from-transparent to-gray-700" />
                <span className="text-gray-500 text-xs sm:text-sm font-medium whitespace-nowrap">
                  or continue with email
                </span>
                <div className="flex-1 h-px bg-gradient-to-l from-transparent to-gray-700" />
              </div>

              {/* Email Field */}
              <div className="space-y-2">
                <label
                  htmlFor="signin-identifier"
                  className="text-sm font-medium text-gray-300"
                >
                  Email Address
                </label>
                <input
                  id="signin-identifier"
                  type="email"
                  autoComplete="email"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Enter your email address"
                  className="w-full bg-gray-800 border border-gray-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-xl px-4 py-3 text-white placeholder-gray-500 transition-all duration-200 text-sm sm:text-base"
                />
                {identifierError && (
                  <p className="text-red-400 text-sm" role="alert">
                    {identifierError}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={isBusy}
                className="w-full bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold py-3 px-6 rounded-xl transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98] shadow-lg shadow-blue-500/25 text-sm sm:text-base disabled:opacity-60"
              >
                {isBusy ? "Continuing..." : "Continue"}
              </button>
            </form>
          )}

          {step === "password" && (
            <form
              onSubmit={handlePasswordSubmit}
              className="space-y-4 sm:space-y-6"
              noValidate
            >
              <div className="space-y-2">
                <label
                  htmlFor="signin-password"
                  className="text-sm font-medium text-gray-300"
                >
                  Password
                </label>
                <input
                  id="signin-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full bg-gray-800 border border-gray-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-xl px-4 py-3 text-white placeholder-gray-500 transition-all duration-200 text-sm sm:text-base"
                />
                {passwordError && (
                  <p className="text-red-400 text-sm" role="alert">
                    {passwordError}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-3">
                <button
                  type="submit"
                  disabled={isBusy}
                  className="w-full bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold py-3 px-6 rounded-xl transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98] shadow-lg shadow-blue-500/25 text-sm sm:text-base disabled:opacity-60"
                >
                  {isBusy ? "Signing In..." : "Sign In"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setLocalError(null);
                    setStep("forgot-password");
                  }}
                  className="text-center text-blue-400 hover:text-blue-300 text-sm transition-colors duration-200"
                >
                  Forgot your password?
                </button>
              </div>
            </form>
          )}

          {step === "forgot-password" && (
            <div className="space-y-4 sm:space-y-6">
              <div className="text-center mb-6">
                <h3 className="text-lg sm:text-xl font-semibold text-white mb-2">
                  Reset Password
                </h3>
                <p className="text-gray-400 text-sm sm:text-base">
                  Choose a reset method
                </p>
              </div>

              {localError && (
                <p className="text-red-400 text-sm text-center" role="alert">
                  {localError}
                </p>
              )}

              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
                <button
                  type="button"
                  onClick={handleSendResetCode}
                  disabled={isBusy}
                  className="flex-1 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold py-3 px-6 rounded-xl transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98] shadow-lg shadow-blue-500/25 text-sm sm:text-base text-center disabled:opacity-60"
                >
                  {isBusy ? "Sending..." : "Reset via Email"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setLocalError(null);
                    setStep("password");
                  }}
                  className="flex-1 bg-gray-700 hover:bg-gray-600 text-white font-semibold py-3 px-6 rounded-xl transition-all duration-200 text-center text-sm sm:text-base"
                >
                  Go Back
                </button>
              </div>
            </div>
          )}

          {step === "reset-code" && (
            <form
              onSubmit={handleResetCodeSubmit}
              className="space-y-4 sm:space-y-6"
              noValidate
            >
              <div className="text-center mb-6">
                <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M4 4H20C21.1 4 22 4.9 22 6V18C22 19.1 21.1 20 20 20H4C2.9 20 2 19.1 2 18V6C2 4.9 2.9 4 4 4Z"
                      stroke="white"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="L22 6L12 13L2 6"
                      stroke="white"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
                <h3 className="text-lg sm:text-xl font-semibold text-white mb-2">
                  Check Your Email
                </h3>
                <p className="text-gray-400 text-sm sm:text-base">
                  We sent a reset code to{" "}
                  <span className="text-blue-400 font-medium">{identifier}</span>
                </p>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="signin-reset-code"
                  className="text-sm font-medium text-gray-300"
                >
                  Reset Code
                </label>
                <input
                  id="signin-reset-code"
                  type="text"
                  inputMode="numeric"
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                  placeholder="Enter 6-digit code"
                  className="w-full bg-gray-800 border border-gray-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-xl px-4 py-3 text-white placeholder-gray-500 text-center text-lg tracking-widest transition-all duration-200"
                />
                {codeError && (
                  <p className="text-red-400 text-sm" role="alert">
                    {codeError}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={isBusy}
                className="w-full bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold py-3 px-6 rounded-xl transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98] shadow-lg shadow-blue-500/25 text-sm sm:text-base disabled:opacity-60"
              >
                {isBusy ? "Verifying..." : "Reset Password"}
              </button>
            </form>
          )}

          {step === "reset-password" && (
            <form
              onSubmit={handleNewPasswordSubmit}
              className="space-y-4 sm:space-y-6"
              noValidate
            >
              <div className="text-center mb-6">
                <h3 className="text-lg sm:text-xl font-semibold text-white mb-2">
                  Create New Password
                </h3>
                <p className="text-gray-400 text-sm sm:text-base">
                  Enter your new password below
                </p>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <label
                    htmlFor="signin-new-password"
                    className="text-sm font-medium text-gray-300"
                  >
                    New Password
                  </label>
                  <input
                    id="signin-new-password"
                    type="password"
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Create a strong password"
                    className="w-full bg-gray-800 border border-gray-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-xl px-4 py-3 text-white placeholder-gray-500 transition-all duration-200 text-sm sm:text-base"
                  />
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="signin-confirm-password"
                    className="text-sm font-medium text-gray-300"
                  >
                    Confirm Password
                  </label>
                  <input
                    id="signin-confirm-password"
                    type="password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm your password"
                    className="w-full bg-gray-800 border border-gray-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-xl px-4 py-3 text-white placeholder-gray-500 transition-all duration-200 text-sm sm:text-base"
                  />
                  {passwordError && (
                    <p className="text-red-400 text-sm" role="alert">
                      {passwordError}
                    </p>
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={isBusy}
                className="w-full bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold py-3 px-6 rounded-xl transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98] shadow-lg shadow-blue-500/25 text-sm sm:text-base disabled:opacity-60"
              >
                {isBusy ? "Updating..." : "Update Password"}
              </button>
            </form>
          )}

          {/* Sign Up Link */}
          <div className="mt-6 sm:mt-8 text-center">
            <Link
              href="/sign-up"
              className="inline-flex items-center gap-2 text-gray-400 hover:text-blue-400 transition-colors duration-200 text-sm sm:text-base"
            >
              Don&apos;t have an account?
              <span className="text-blue-400 font-medium">Sign up</span>
            </Link>
          </div>

          {/* Terms */}
          <div className="mt-4 sm:mt-6 text-center px-4">
            <p className="text-xs text-gray-500 leading-relaxed max-w-sm mx-auto">
              By signing in, you agree to our{" "}
              <span className="text-blue-400 hover:text-blue-300 cursor-pointer transition-colors">
                Terms of Service
              </span>{" "}
              and{" "}
              <span className="text-blue-400 hover:text-blue-300 cursor-pointer transition-colors">
                Privacy Policy
              </span>
              , including{" "}
              <span className="text-blue-400 hover:text-blue-300 cursor-pointer transition-colors">
                Cookie Use
              </span>
              .
            </p>
          </div>
        </div>
      </div>

      {/* Right Side - Hero Section with Image */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden order-1 lg:order-2">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-900/20 to-indigo-900/30" />

        <div className="w-full h-full relative">
          <Image
            src="/assets/images/onboarding-img.png"
            alt="Medical Professional"
            fill
            style={{ objectFit: "cover" }}
            priority
            className="opacity-90"
          />

          <div className="absolute inset-0 bg-black/30" />

          <div className="absolute inset-0 bg-gradient-to-t from-gray-900/95 via-gray-900/50 to-gray-900/70 flex flex-col justify-center items-center p-12 text-center">
            <div className="mb-8 relative">
              <div className="w-24 h-24 bg-gradient-to-br from-blue-400 to-indigo-500 rounded-2xl flex items-center justify-center shadow-2xl shadow-blue-500/25">
                <svg
                  width="48"
                  height="48"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M12 2C12.5523 2 13 2.44772 13 3V11H21C21.5523 11 22 11.4477 22 12C22 12.5523 21.5523 13 21 13H13V21C13 21.5523 12.5523 22 12 22C11.4477 22 11 21.5523 11 21V13H3C2.44772 13 2 12.5523 2 12C2 11.4477 2.44772 11 3 11H11V3C11 2.44772 11.4477 2 12 2Z"
                    fill="white"
                  />
                </svg>
              </div>
              <div className="absolute -inset-2 bg-gradient-to-br from-blue-400/20 to-indigo-500/20 rounded-3xl blur-xl" />
            </div>

            <h1 className="text-4xl font-bold text-white mb-4 leading-tight">
              Welcome back to
              <span className="block text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-400">
                Medix System
              </span>
            </h1>

            <p className="text-gray-200 text-lg max-w-md leading-relaxed">
              Continue managing patient care with our healthcare platform.
            </p>
          </div>
        </div>

        <div className="absolute top-1/4 left-1/4 w-3 h-3 bg-blue-400/30 rounded-full animate-pulse" />
        <div className="absolute bottom-1/3 right-1/4 w-2 h-2 bg-indigo-400/40 rounded-full animate-pulse delay-1000" />
        <div className="absolute top-1/3 right-1/3 w-1 h-1 bg-blue-300/50 rounded-full animate-pulse delay-500" />
        <div className="absolute top-2/3 left-1/3 w-2 h-2 bg-blue-400/25 rounded-full animate-pulse delay-700" />
        <div className="absolute bottom-1/4 left-2/3 w-1 h-1 bg-indigo-300/40 rounded-full animate-pulse delay-300" />
      </div>

      {/* Mobile Header */}
      <div className="lg:hidden bg-gray-900 p-6 text-center border-b border-gray-800 order-1">
        <div className="flex items-center justify-center gap-3 mb-2">
          <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-indigo-500 rounded-xl flex items-center justify-center">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 2C12.5523 2 13 2.44772 13 3V11H21C21.5523 11 22 11.4477 22 12C22 12.5523 21.5523 13 21 13H13V21C13 21.5523 12.5523 22 12 22C11.4477 22 11 21.5523 11 21V13H3C2.44772 13 2 12.5523 2 12C2 11.4477 2.44772 11 3 11H11V3C11 2.44772 11.4477 2 12 2Z"
                fill="white"
              />
            </svg>
          </div>
          <h1 className="text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-400">
            Medix System
          </h1>
        </div>
      </div>
    </div>
  );
};

export default SignInPage;
