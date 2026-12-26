import { describe, expect, it, vi } from "vitest";
import {
  HYPERLANE_DISPATCH_ID_TOPIC,
  extractHyperlaneMessageId,
  getSourceChainMeta,
  parseIntentCodeFromLocation,
  type Eip1193Provider,
} from "./chains";
import { subscribeWalletEvents } from "./wallets";

describe("web chain helpers", () => {
  it("resolves supported source chains and rejects unknown chains", () => {
    expect(getSourceChainMeta("base")?.chain.id).toBe(8453);
    expect(getSourceChainMeta("Ethereum")?.chain.id).toBe(1);
    expect(getSourceChainMeta("avalanche")?.chain.id).toBe(43114);
    expect(getSourceChainMeta("solana")).toBeNull();
  });

  it("parses intent codes from /pay/:code and ?code=", () => {
    expect(parseIntentCodeFromLocation("/pay/abc123def456", "")).toBe(
      "abc123def456"
    );
    expect(parseIntentCodeFromLocation("/pay/abc123def456/", "")).toBe(
      "abc123def456"
    );
    expect(parseIntentCodeFromLocation("/", "?code=xyz987654321")).toBe(
      "xyz987654321"
    );
    expect(parseIntentCodeFromLocation("/", "")).toBeNull();
  });

  it("extracts bytes32 messageId from DispatchId logs", () => {
    const messageId =
      "0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef";
    expect(
      extractHyperlaneMessageId([
        { topics: [HYPERLANE_DISPATCH_ID_TOPIC, messageId] },
      ])
    ).toBe(messageId);
    expect(extractHyperlaneMessageId([])).toBeNull();
  });

  it("subscribes to accountsChanged and cleans up listeners", () => {
    const listeners = new Map<string, (...args: unknown[]) => void>();
    const on = vi.fn((event: string, fn: (...args: unknown[]) => void) => {
      listeners.set(event, fn);
    });
    const removeListener = vi.fn(
      (event: string, _fn: (...args: unknown[]) => void) => {
        listeners.delete(event);
      }
    );
    const provider: Eip1193Provider = {
      request: vi.fn(),
      on,
      removeListener,
    };
    const onAccountsChanged = vi.fn();

    const unsubscribe = subscribeWalletEvents(provider, { onAccountsChanged });
    const nextAddr = "0x1111111111111111111111111111111111111111";
    listeners.get("accountsChanged")?.([nextAddr]);
    expect(onAccountsChanged).toHaveBeenCalledWith(nextAddr);

    listeners.get("accountsChanged")?.([]);
    expect(onAccountsChanged).toHaveBeenCalledWith(null);

    unsubscribe();
    expect(removeListener).toHaveBeenCalledWith(
      "accountsChanged",
      expect.any(Function)
    );
  });
});
