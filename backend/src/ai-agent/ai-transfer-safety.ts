import { formatUnits } from "viem";
import type { IndexerService } from "../indexer/indexer.service";

export interface TransferSafetyResult {
  limitExceeded: boolean;
  warnings: string[];
}

const DUPLICATE_WINDOW_MS = 5 * 60 * 1000;

export async function evaluateTransferSafety(params: {
  indexerService: IndexerService;
  playerId: string;
  walletAddress: string;
  recipientAddress: string;
  tokenDecimals: number;
  amountBaseUnits: bigint;
  totalUserDebit: bigint;
  userBalance: bigint;
  isNewRecipient: boolean;
  spendingLimits?: { perTxUsd?: number | null; dailyUsd?: number | null };
}): Promise<TransferSafetyResult> {
  const warnings: string[] = [];
  let limitExceeded = false;

  const totalDebitUsd = Number(
    formatUnits(params.totalUserDebit, params.tokenDecimals)
  );
  const perTxLimit = params.spendingLimits?.perTxUsd;
  const dailyLimit = params.spendingLimits?.dailyUsd;

  if (typeof perTxLimit === "number" && perTxLimit > 0 && totalDebitUsd > perTxLimit) {
    limitExceeded = true;
    warnings.push(
      `Exceeds your per-transfer limit of $${perTxLimit.toFixed(2)}. Update your limit in Settings to continue.`
    );
  }

  const history = await params.indexerService
    .getUserTransactions(params.playerId, 20, 0)
    .catch(() => null);

  if (history && history.items.length > 0) {
    const walletLower = params.walletAddress.toLowerCase();
    const recipientLower = params.recipientAddress.toLowerCase();
    const nowMs = Date.now();
    const startOfDayUtc = new Date();
    startOfDayUtc.setUTCHours(0, 0, 0, 0);
    const startOfDayMs = startOfDayUtc.getTime();

    let spentTodayUsd = 0;
    let foundDuplicate = false;

    for (const tx of history.items) {
      if (tx.kind !== "erc20_transfer") continue;
      if ((tx as { isServiceFee?: boolean }).isServiceFee) continue;
      if (tx.from.toLowerCase() !== walletLower) continue;

      const txTimeMs =
        tx.timestamp instanceof Date
          ? tx.timestamp.getTime()
          : new Date(String(tx.timestamp)).getTime();

      if (Number.isFinite(txTimeMs) && txTimeMs >= startOfDayMs) {
        try {
          spentTodayUsd += Number(
            formatUnits(BigInt(tx.amountBaseUnits), params.tokenDecimals)
          );
        } catch {
          // Ignore malformed amountBaseUnits
        }
      }

      if (
        !foundDuplicate &&
        tx.to.toLowerCase() === recipientLower &&
        tx.amountBaseUnits === params.amountBaseUnits.toString() &&
        Number.isFinite(txTimeMs) &&
        nowMs - txTimeMs <= DUPLICATE_WINDOW_MS
      ) {
        foundDuplicate = true;
      }
    }

    if (
      typeof dailyLimit === "number" &&
      dailyLimit > 0 &&
      spentTodayUsd + totalDebitUsd > dailyLimit
    ) {
      limitExceeded = true;
      warnings.push(
        `Exceeds your daily limit of $${dailyLimit.toFixed(2)} ($${spentTodayUsd.toFixed(2)} sent today).`
      );
    }

    if (foundDuplicate) {
      warnings.push(
        "You sent this same amount to this recipient within the last 5 minutes — double-check before confirming."
      );
    }
  }

  if (params.userBalance > 0n && params.totalUserDebit * 2n >= params.userBalance) {
    warnings.push(
      "This transfer uses 50% or more of this token's balance."
    );
  }

  if (params.isNewRecipient) {
    warnings.push(
      "First time sending to this address — verify it carefully."
    );
  }

  return { limitExceeded, warnings };
}
