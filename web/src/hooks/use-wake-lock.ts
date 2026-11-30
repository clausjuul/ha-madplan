import { useCallback, useEffect, useState } from "react";

export type WakeStatus = "pending" | "active" | "unavailable" | "off";

/**
 * Keeps the screen on while mounted and `enabled` (Screen Wake Lock). The browser drops the lock when the tab
 * is hidden, so it is re-acquired when the page becomes visible again. Without support (or on plain http) the
 * status is "unavailable" so the UI can say so honestly. A new `attempt` number asks again.
 */
export function useWakeLock(enabled = true, attempt = 0): WakeStatus {
  const [status, setStatus] = useState<WakeStatus>(enabled ? "pending" : "off");

  useEffect(() => {
    if (!enabled) {
      setStatus("off");
      return;
    }
    let sentinel: WakeLockSentinel | undefined;
    let cancelled = false;

    const acquire = async (): Promise<void> => {
      if (!("wakeLock" in navigator)) {
        setStatus("unavailable");
        return;
      }
      try {
        const lock = await navigator.wakeLock.request("screen");
        if (cancelled) {
          void lock.release();
          return;
        }
        sentinel = lock;
        setStatus("active");
        lock.addEventListener("release", () => {
          // Hidden: asked for again when the page is back. Otherwise the system took it (e.g. battery saver).
          if (!cancelled) setStatus(document.visibilityState === "visible" ? "unavailable" : "pending");
        });
      } catch {
        if (!cancelled) setStatus("unavailable");
      }
    };

    const onVisibility = (): void => {
      if (document.visibilityState === "visible" && (!sentinel || sentinel.released)) void acquire();
    };

    setStatus("pending");
    void acquire();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisibility);
      void sentinel?.release().catch(() => undefined);
    };
  }, [enabled, attempt]);

  return status;
}

/** Where the choice is remembered, and what it is until one is made. */
export type KeepAwakeView = { key: string; initial: boolean };
export const SHOPPING_AWAKE: KeepAwakeView = { key: "madplan.shopping.keepAwake", initial: false };
export const COOKING_AWAKE: KeepAwakeView = { key: "madplan.cook.keepAwake", initial: true };

/** True when this browser can keep the screen on (Screen Wake Lock API; needs HTTPS). */
export const canKeepAwake = (): boolean =>
  typeof navigator !== "undefined" && "wakeLock" in navigator && (typeof window === "undefined" || window.isSecureContext);

function loadWanted({ key, initial }: KeepAwakeView): boolean {
  try {
    const stored = window.localStorage.getItem(key);
    return stored === null ? initial : stored === "1";
  } catch {
    return initial;
  }
}

function saveWanted({ key }: KeepAwakeView, on: boolean): void {
  try {
    window.localStorage.setItem(key, on ? "1" : "0");
  } catch {
    // Private mode or blocked storage: the choice is just not remembered.
  }
}

export type KeepAwake = {
  /** The choice on this device (remembered between visits). */
  wanted: boolean;
  status: WakeStatus;
  supported: boolean;
  setWanted: (on: boolean) => void;
  /** Asks again after it failed; some browsers only allow it right after a tap. */
  retry: () => void;
};

/** "Hold skærmen tændt": remembered per device and view, only while the view is open. */
export function useKeepAwake(view: KeepAwakeView): KeepAwake {
  const supported = canKeepAwake();
  const [wanted, setWantedState] = useState(() => supported && loadWanted(view));
  const [attempt, setAttempt] = useState(0);
  const status = useWakeLock(wanted, attempt);
  const setWanted = useCallback((on: boolean) => {
    saveWanted(view, on);
    setWantedState(on);
  }, [view]);
  const retry = useCallback(() => setAttempt((count) => count + 1), []);
  return { wanted, status, supported, setWanted, retry };
}
