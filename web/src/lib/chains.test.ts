import { describe, expect, it } from "vitest";
import {
  HYPERLANE_DISPATCH_ID_TOPIC,
  extractHyperlaneMessageId,
  getSourceChainMeta,
  parseIntentCodeFromLocation,
} from "./chains";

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
});
