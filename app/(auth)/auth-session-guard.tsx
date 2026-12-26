"use client";

import { useAuth, useClerk } from "@clerk/nextjs";
import { AlertTriangle, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

export const AUTH_BOUNCE_STORAGE_KEY = "hygieia:auth-redirect-bounce";
const BOUNCE_WINDOW_MS = 10_000;

function readRecentBounce(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = window.sessionStorage.getItem(AUTH_BOUNCE_STORAGE_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    return Number.isFinite(ts) && Date.now() - ts < BOUNCE_WINDOW_MS;
  } catch {
    return false;
  }
}

function writeBounceTimestamp(): void {
  try {
    window.sessionStorage.setItem(AUTH_BOUNCE_STORAGE_KEY, String(Date.now()));
  } catch {
    return;
  }
}

function clearBounceTimestamp(): void {
  try {
    window.sessionStorage.removeItem(AUTH_BOUNCE_STORAGE_KEY);
  } catch {
    return;
  }
}

export function useAuthSessionGuard() {
  const { isLoaded, isSignedIn } = useAuth();
  const { signOut } = useClerk();
  const router = useRouter();
  const [showRecovery] = useState<boolean>(() => readRecentBounce());
  const [signingOut, setSigningOut] = useState(false);
  const attemptedRef = useRef(false);

  useEffect(() => {
    if (!isLoaded || !isSignedIn || showRecovery || attemptedRef.current) return;
    attemptedRef.current = true;
    writeBounceTimestamp();
    router.replace("/");
  }, [isLoaded, isSignedIn, showRecovery, router]);

  const handleContinue = () => {
    clearBounceTimestamp();
    window.location.assign("/");
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    clearBounceTimestamp();
    await signOut({ redirectUrl: "/sign-in" });
  };

  return {
    isRedirecting: Boolean(isLoaded && isSignedIn && !showRecovery),
    showRecovery: Boolean(isLoaded && isSignedIn && showRecovery),
    signingOut,
    handleContinue,
    handleSignOut,
  };
}

interface AuthSessionRecoveryBannerProps {
  signingOut: boolean;
  onContinue: () => void;
  onSignOut: () => void;
}

export function AuthSessionRecoveryBanner({
  signingOut,
  onContinue,
  onSignOut,
}: AuthSessionRecoveryBannerProps) {
  return (
    <div
      role="alert"
      className="space-y-4 rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-foreground"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle
          className="mt-0.5 size-5 shrink-0 text-amber-600 dark:text-amber-400"
          aria-hidden="true"
        />
        <div className="space-y-1">
          <p className="font-semibold">Session verification mismatch</p>
          <p className="text-muted-foreground">
            You are already signed in, but the server redirected you back here.
            Verify that your device clock is set to sync automatically, then
            continue to your portal or sign out and try again.
          </p>
        </div>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          type="button"
          onClick={onContinue}
          disabled={signingOut}
          className="min-h-[44px] flex-1"
        >
          Continue to Portal
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={onSignOut}
          disabled={signingOut}
          className="min-h-[44px] flex-1"
        >
          {signingOut ? (
            <>
              <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
              Signing out...
            </>
          ) : (
            "Sign out & retry"
          )}
        </Button>
      </div>
    </div>
  );
}

export function AuthRedirectingNotice() {
  return (
    <div
      role="status"
      className="flex items-center gap-3 rounded-lg border border-border bg-surface-subtle p-4 text-sm text-muted-foreground"
    >
      <Loader2 className="size-4 animate-spin text-primary" aria-hidden="true" />
      <span>Already signed in. Redirecting to your portal...</span>
    </div>
  );
}
