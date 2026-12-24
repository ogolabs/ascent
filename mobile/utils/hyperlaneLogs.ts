import { keccak256, toBytes } from "viem";

export const HYPERLANE_DISPATCH_ID_TOPIC = keccak256(
  toBytes("DispatchId(bytes32)")
);

export interface ReceiptLogLike {
  topics?: readonly string[];
}

export function extractHyperlaneMessageId(
  logs: readonly ReceiptLogLike[] | undefined | null
): string | null {
  if (!logs || logs.length === 0) {
    return null;
  }

  const target = HYPERLANE_DISPATCH_ID_TOPIC.toLowerCase();
  for (const log of logs) {
    const topic0 = log.topics?.[0]?.toLowerCase();
    const topic1 = log.topics?.[1];
    if (topic0 === target && topic1 && /^0x[a-fA-F0-9]{64}$/.test(topic1)) {
      return topic1;
    }
  }

  return null;
}
