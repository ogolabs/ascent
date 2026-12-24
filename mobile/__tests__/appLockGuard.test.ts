import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import {
  resetAppLockGuardForTests,
  setSystemPromptActive,
  shouldSuppressAutoLock,
} from "@/utils/appLockGuard";

describe("appLockGuard", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    resetAppLockGuardForTests();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("suppresses auto-lock while a system prompt is active and during cooldown", () => {
    expect(shouldSuppressAutoLock()).toBe(false);

    setSystemPromptActive(true);
    expect(shouldSuppressAutoLock()).toBe(true);

    setSystemPromptActive(false);
    expect(shouldSuppressAutoLock()).toBe(true);

    jest.advanceTimersByTime(2_500);
    expect(shouldSuppressAutoLock()).toBe(true);

    jest.advanceTimersByTime(600);
    expect(shouldSuppressAutoLock()).toBe(false);
  });

  it("tracks overlapping system prompts without going negative", () => {
    setSystemPromptActive(false);
    expect(shouldSuppressAutoLock()).toBe(true);

    jest.advanceTimersByTime(3_100);
    expect(shouldSuppressAutoLock()).toBe(false);

    setSystemPromptActive(true);
    setSystemPromptActive(true);
    setSystemPromptActive(false);
    expect(shouldSuppressAutoLock()).toBe(true);

    jest.advanceTimersByTime(5_000);
    // One prompt is still active
    expect(shouldSuppressAutoLock()).toBe(true);

    setSystemPromptActive(false);
    jest.advanceTimersByTime(3_100);
    expect(shouldSuppressAutoLock()).toBe(false);
  });
});
