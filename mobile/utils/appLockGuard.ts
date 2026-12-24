const POST_PROMPT_COOLDOWN_MS = 3_000;

let activePromptCount = 0;
let suppressUntilMs = 0;

/**
 * Tracks active OS/system overlays (mic permission, speech recognition,
 * camera permission, biometric prompt, native share sheet) so transient
 * Android/iOS Activity background events do not trigger auto-lock or
 * cover the screen with InactiveOverlay.
 */
export function setSystemPromptActive(active: boolean): void {
  if (active) {
    activePromptCount += 1;
    return;
  }

  activePromptCount = Math.max(0, activePromptCount - 1);
  suppressUntilMs = Date.now() + POST_PROMPT_COOLDOWN_MS;
}

export function shouldSuppressAutoLock(): boolean {
  return activePromptCount > 0 || Date.now() < suppressUntilMs;
}

export function resetAppLockGuardForTests(): void {
  activePromptCount = 0;
  suppressUntilMs = 0;
}
