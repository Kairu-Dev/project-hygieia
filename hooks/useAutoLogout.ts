import { useAuth } from "@clerk/nextjs";
import { useCallback, useEffect, useRef } from "react";
import { toast } from "sonner";

const ACTIVITY_THROTTLE_MS = 1000;

export const useAutoLogout = (timeoutMinutes: number = 2) => {
  const { signOut, isSignedIn } = useAuth();
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const warningTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastResetRef = useRef<number>(0);

  const resetTimeout = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    if (warningTimeoutRef.current) {
      clearTimeout(warningTimeoutRef.current);
    }

    const warningTime = Math.max(0, (timeoutMinutes * 60 - 30) * 1000);
    warningTimeoutRef.current = setTimeout(() => {
      toast.warning("Session will expire in 30 seconds due to inactivity", {
        id: "auto-logout-warning",
        duration: 5000,
      });
    }, warningTime);

    timeoutRef.current = setTimeout(() => {
      toast.error("Session expired due to inactivity", {
        id: "auto-logout-expired",
      });
      if (isSignedIn) {
        signOut();
      }
    }, timeoutMinutes * 60 * 1000);
  }, [isSignedIn, signOut, timeoutMinutes]);

  useEffect(() => {
    if (!isSignedIn) {
      return;
    }

    const events = [
      "mousedown",
      "mousemove",
      "keypress",
      "click",
      "wheel",
      "touchstart",
      "scroll",
      "keydown",
      "input",
    ];

    const resetTimeoutHandler = () => {
      const now = Date.now();
      if (now - lastResetRef.current < ACTIVITY_THROTTLE_MS) return;
      lastResetRef.current = now;
      resetTimeout();
    };

    lastResetRef.current = Date.now();
    resetTimeout();

    events.forEach((event) => {
      document.addEventListener(event, resetTimeoutHandler, {
        capture: true,
        passive: true,
      });
    });

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
      if (warningTimeoutRef.current) {
        clearTimeout(warningTimeoutRef.current);
        warningTimeoutRef.current = null;
      }
      events.forEach((event) => {
        document.removeEventListener(event, resetTimeoutHandler, true);
      });
    };
  }, [isSignedIn, resetTimeout]);
};