import { describe, expect, it } from "@jest/globals";
import {
  HYPERLANE_DISPATCH_ID_TOPIC,
  extractHyperlaneMessageId,
} from "../utils/hyperlaneLogs";

describe("hyperlaneLogs", () => {
  it("extracts the bytes32 messageId from a DispatchId log", () => {
    const messageId =
      "0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef";
    const result = extractHyperlaneMessageId([
      {
        topics: [
          "0x0000000000000000000000000000000000000000000000000000000000000001",
        ],
      },
      {
        topics: [HYPERLANE_DISPATCH_ID_TOPIC.toUpperCase().replace("0X", "0x"), messageId],
      },
    ]);

    expect(result).toBe(messageId);
  });

  it("returns null when no matching DispatchId log is present", () => {
    expect(extractHyperlaneMessageId([])).toBeNull();
    expect(extractHyperlaneMessageId(undefined)).toBeNull();
    expect(
      extractHyperlaneMessageId([
        {
          topics: [HYPERLANE_DISPATCH_ID_TOPIC, "0x1234"],
        },
      ])
    ).toBeNull();
  });
});
