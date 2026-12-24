import { describe, expect, it } from "@jest/globals";
import type { IndexedTransactionItem } from "@/services/walletApi";
import { groupTransactionHistory } from "@/utils/historyGrouping";

const ME = "0x1111111111111111111111111111111111111111";
const ALEX = "0x2222222222222222222222222222222222222222";
const TREASURY = "0x3333333333333333333333333333333333333333";
const TOKEN = "0x40f108f252ee156af27f91907087a32cb90ecb53";

describe("groupTransactionHistory", () => {
  const sampleItems: IndexedTransactionItem[] = [
    {
      txHash: "0xaa",
      logIndex: 0,
      blockNumber: 100,
      kind: "erc20_transfer",
      tokenAddress: TOKEN,
      from: ME,
      to: ALEX,
      amountBaseUnits: "5000000",
      chainId: 5201420,
      timestamp: "2026-12-24T10:00:00.000Z",
      counterpartyLabel: "Mom",
    },
    {
      txHash: "0xbb",
      logIndex: 0,
      blockNumber: 100,
      kind: "erc20_transfer",
      tokenAddress: TOKEN,
      from: ME,
      to: TREASURY,
      amountBaseUnits: "500000",
      chainId: 5201420,
      timestamp: "2026-12-24T10:00:02.000Z",
      isServiceFee: true,
    },
    {
      txHash: "0xcc",
      logIndex: 0,
      blockNumber: 90,
      kind: "erc20_transfer",
      tokenAddress: TOKEN,
      from: ALEX,
      to: ME,
      amountBaseUnits: "2000000",
      chainId: 5201420,
      timestamp: "2026-12-24T09:00:00.000Z",
      counterpartyLabel: "@alex",
    },
  ];

  it("pairs outbound principal and Service Fee into one row and keeps counterpartyLabel", () => {
    const all = groupTransactionHistory(sampleItems, ME, "all");
    expect(all).toHaveLength(2);
    expect(all[0].txHash).toBe("0xaa");
    expect(all[0].pairedServiceFeeAmount).toBe("500000");
    expect(all[0].counterpartyLabel).toBe("Mom");
    expect(all[1].txHash).toBe("0xcc");
  });

  it("filters cleanly by sent and received", () => {
    const sent = groupTransactionHistory(sampleItems, ME, "sent");
    expect(sent).toHaveLength(1);
    expect(sent[0].txHash).toBe("0xaa");

    const received = groupTransactionHistory(sampleItems, ME, "received");
    expect(received).toHaveLength(1);
    expect(received[0].txHash).toBe("0xcc");
  });
});
