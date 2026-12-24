import type { IndexedTransactionItem } from "@/services/walletApi";

export type HistoryFilterMode = "all" | "sent" | "received";

export interface GroupedTransactionItem extends IndexedTransactionItem {
  pairedServiceFeeAmount?: string;
}

const PAIR_MAX_BLOCK_DIFF = 5;
const PAIR_MAX_TIME_MS = 60_000;

export function groupTransactionHistory(
  items: IndexedTransactionItem[],
  walletAddress: string,
  filter: HistoryFilterMode = "all"
): GroupedTransactionItem[] {
  const walletLower = walletAddress.toLowerCase();
  const erc20Items = items.filter((item) => item.kind === "erc20_transfer");
  const feeItems = erc20Items.filter((item) => Boolean(item.isServiceFee));
  const nonFeeItems = erc20Items.filter((item) => !item.isServiceFee);
  const usedFeeKeys = new Set<string>();

  const grouped: GroupedTransactionItem[] = nonFeeItems.map((principal) => {
    const isOutbound = principal.from.toLowerCase() === walletLower;
    if (!isOutbound) {
      return principal;
    }

    const principalTime = new Date(principal.timestamp).getTime();
    const match = feeItems.find((fee) => {
      const feeKey = `${fee.txHash}-${fee.logIndex}`;
      if (usedFeeKeys.has(feeKey)) return false;
      if (fee.from.toLowerCase() !== principal.from.toLowerCase()) return false;
      if (fee.tokenAddress.toLowerCase() !== principal.tokenAddress.toLowerCase()) {
        return false;
      }
      const blockClose =
        Math.abs(fee.blockNumber - principal.blockNumber) <= PAIR_MAX_BLOCK_DIFF;
      const feeTime = new Date(fee.timestamp).getTime();
      const timeClose =
        Number.isFinite(principalTime) && Number.isFinite(feeTime)
          ? Math.abs(feeTime - principalTime) <= PAIR_MAX_TIME_MS
          : false;
      return blockClose || timeClose;
    });

    if (match) {
      usedFeeKeys.add(`${match.txHash}-${match.logIndex}`);
      return {
        ...principal,
        pairedServiceFeeAmount: match.amountBaseUnits,
      };
    }

    return principal;
  });

  // Preserve any standalone/unpaired fee rows so no transfer is ever hidden
  for (const fee of feeItems) {
    if (!usedFeeKeys.has(`${fee.txHash}-${fee.logIndex}`)) {
      grouped.push(fee);
    }
  }

  grouped.sort((a, b) => {
    if (b.blockNumber !== a.blockNumber) return b.blockNumber - a.blockNumber;
    return b.logIndex - a.logIndex;
  });

  if (filter === "sent") {
    return grouped.filter((item) => item.from.toLowerCase() === walletLower);
  }
  if (filter === "received") {
    return grouped.filter((item) => item.from.toLowerCase() !== walletLower);
  }
  return grouped;
}
