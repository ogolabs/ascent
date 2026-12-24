import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, type AppStateStatus } from "react-native";
import * as SecureStore from "expo-secure-store";
import { shouldSuppressAutoLock } from "@/utils/appLockGuard";

const LOCK_GRACE_MS = 30_000;

export const useAppStateLock = () => {
  const [appStateVisible, setAppStateVisible] = useState<AppStateStatus>(
    (AppState.currentState ?? "active") as AppStateStatus
  );
  const [isLocked, setIsLocked] = useState(false);

  const backgroundedAtRef = useRef<number | null>(null);
  const lockTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearLockTimer = useCallback(() => {
    if (lockTimerRef.current) {
      clearTimeout(lockTimerRef.current);
      lockTimerRef.current = null;
    }
  }, []);

  const unlock = useCallback(async () => {
    backgroundedAtRef.current = null;
    clearLockTimer();
    setIsLocked(false);
    try {
      await SecureStore.setItemAsync("isLocked", "false");
    } catch {
      // Ignore storage write errors during unlock
    }
  }, [clearLockTimer]);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const locked = await SecureStore.getItemAsync("isLocked");
        if (!cancelled) {
          setIsLocked(locked === "true");
        }
      } catch {
        if (!cancelled) {
          setIsLocked(false);
        }
      }
    })();

    const handleAppStateChange = async (nextAppState: AppStateStatus) => {
      if (nextAppState === "background") {
        if (shouldSuppressAutoLock()) {
          setAppStateVisible("active");
          return;
        }

        setAppStateVisible("background");

        try {
          const biometricsEnabled =
            await SecureStore.getItemAsync("biometricsEnabled");
          if (biometricsEnabled !== "true" || cancelled) return;

          backgroundedAtRef.current = Date.now();
          clearLockTimer();

          lockTimerRef.current = setTimeout(() => {
            lockTimerRef.current = null;
            if (cancelled || shouldSuppressAutoLock()) return;
            void (async () => {
              try {
                await SecureStore.setItemAsync("isLocked", "true");
              } catch {
                // Ignore storage write errors
              }
              if (!cancelled && !shouldSuppressAutoLock()) {
                setIsLocked(true);
              }
            })();
          }, LOCK_GRACE_MS);
        } catch {
          // Ignore SecureStore read errors
        }
        return;
      }

      if (nextAppState === "active") {
        clearLockTimer();
        setAppStateVisible("active");

        const backgroundedAt = backgroundedAtRef.current;
        backgroundedAtRef.current = null;

        if (
          backgroundedAt !== null &&
          Date.now() - backgroundedAt >= LOCK_GRACE_MS &&
          !shouldSuppressAutoLock()
        ) {
          try {
            const biometricsEnabled =
              await SecureStore.getItemAsync("biometricsEnabled");
            if (
              biometricsEnabled === "true" &&
              !cancelled &&
              !shouldSuppressAutoLock()
            ) {
              await SecureStore.setItemAsync("isLocked", "true");
              setIsLocked(true);
            }
          } catch {
            // Ignore SecureStore errors
          }
        }
        return;
      }

      // "inactive" transition
      if (!shouldSuppressAutoLock()) {
        setAppStateVisible(nextAppState);
      }
    };

    const subscription = AppState.addEventListener("change", (nextState) => {
      void handleAppStateChange(nextState);
    });

    return () => {
      cancelled = true;
      clearLockTimer();
      subscription.remove();
    };
  }, [clearLockTimer]);

  return { appStateVisible, isLocked, unlock };
};
