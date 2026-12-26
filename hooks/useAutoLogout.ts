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

{/* 
  
   * DYNAMIC TIMEOUT BEHAVIOR BY ROUTE:
 * 
 * Route Pattern    | Timeout Duration | Warning Toast Appears | User Gets Logged Out
 * -----------------|------------------|----------------------|--------------------
 * /admin/*         | 15 minutes       | After 14:30 min     | After 15:00 min
 * /doctor/*        | 10 minutes       | After 9:30 min      | After 10:00 min  
 * /patient/*       | 12 minutes       | After 11:30 min     | After 12:00 min
 * /staff/*         | 8 minutes        | After 7:30 min      | After 8:00 min
 * /record/*        | 10-15 minutes    | 30 sec before       | At timeout
 * Default routes   | 8 minutes        | After 7:30 min      | After 8:00 min
 * 
 * Note: Warning toast always appears 30 seconds before actual logout
 * User activity (tap, scroll, type, etc.) resets the timer back to 0
  
  */}