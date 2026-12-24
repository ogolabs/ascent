import { formatUnits, parseUnits } from "viem";

export interface FeeConfigData {
  feeBps: number;
  maxFeeAmount: string;
  decimals: number;
  enabled: boolean;
  gasVaultAddress: string | null;
  treasuryAddress: string | null;
}

export const DEFAULT_FEE_CONFIG: FeeConfigData = {
  feeBps: 1000, // 10%
  maxFeeAmount: "1500000", // $1.50 for 6-decimal stablecoins
  decimals: 6,
  enabled: true,
  gasVaultAddress: null,
  treasuryAddress: null,
};

export interface ComputedStablecoinFee {
  amountBaseUnits: bigint;
  serviceFeeBaseUnits: bigint;
  recipientReceivesBaseUnits: bigint;
  totalUserDebitBaseUnits: bigint;
  serviceFeeFormatted: string;
  recipientReceivesFormatted: string;
  totalUserDebitFormatted: string;
  feeInclusive: boolean;
  isCapped: boolean;
  feeBps: number;
}

export function scaleCapForDecimals(
  maxFeeAmount: bigint,
  configDecimals: number,
  tokenDecimals: number
): bigint {
  if (tokenDecimals === configDecimals) {
    return maxFeeAmount;
  }
  if (tokenDecimals > configDecimals) {
    return maxFeeAmount * 10n ** BigInt(tokenDecimals - configDecimals);
  }
  return maxFeeAmount / 10n ** BigInt(configDecimals - tokenDecimals);
}

export function formatTrimmedUnits(value: bigint, decimals: number): string {
  const raw = formatUnits(value, decimals);
  if (!raw.includes(".")) return `${raw}.00`;
  const [whole, frac] = raw.split(".");
  const trimmed = frac.replace(/0+$/, "");
  if (!trimmed) return `${whole}.00`;
  if (trimmed.length === 1) return `${whole}.${trimmed}0`;
  return `${whole}.${trimmed}`;
}

export function computeStablecoinFee(params: {
  amountInput: string;
  tokenDecimals: number;
  feeConfig: FeeConfigData;
  feeInclusive: boolean;
}): ComputedStablecoinFee {
  const cleaned = params.amountInput.trim();
  if (!cleaned || !/^\d+(\.\d+)?$/.test(cleaned)) {
    throw new Error("Enter a valid positive amount.");
  }

  let amountBaseUnits: bigint;
  try {
    amountBaseUnits = parseUnits(cleaned, params.tokenDecimals);
  } catch {
    throw new Error(`Amount supports at most ${params.tokenDecimals} decimals.`);
  }

  if (amountBaseUnits <= 0n) {
    throw new Error("Amount must be greater than zero.");
  }

  const feeBps = Math.max(0, Math.min(10_000, params.feeConfig.feeBps));
  const rawCap = BigInt(params.feeConfig.maxFeeAmount || "0");
  const scaledCap = scaleCapForDecimals(
    rawCap,
    params.feeConfig.decimals,
    params.tokenDecimals
  );

  const rawFee = (amountBaseUnits * BigInt(feeBps)) / 10_000n;
  const isCapped = scaledCap > 0n && rawFee >= scaledCap;
  const serviceFeeBaseUnits =
    scaledCap > 0n && rawFee > scaledCap ? scaledCap : rawFee;

  let recipientReceivesBaseUnits: bigint;
  let totalUserDebitBaseUnits: bigint;

  if (params.feeInclusive) {
    if (amountBaseUnits <= serviceFeeBaseUnits) {
      throw new Error(
        "Amount must be larger than the Service Fee when using Fee-Inclusive mode."
      );
    }
    recipientReceivesBaseUnits = amountBaseUnits - serviceFeeBaseUnits;
    totalUserDebitBaseUnits = amountBaseUnits;
  } else {
    recipientReceivesBaseUnits = amountBaseUnits;
    totalUserDebitBaseUnits = amountBaseUnits + serviceFeeBaseUnits;
  }

  return {
    amountBaseUnits,
    serviceFeeBaseUnits,
    recipientReceivesBaseUnits,
    totalUserDebitBaseUnits,
    serviceFeeFormatted: formatTrimmedUnits(
      serviceFeeBaseUnits,
      params.tokenDecimals
    ),
    recipientReceivesFormatted: formatTrimmedUnits(
      recipientReceivesBaseUnits,
      params.tokenDecimals
    ),
    totalUserDebitFormatted: formatTrimmedUnits(
      totalUserDebitBaseUnits,
      params.tokenDecimals
    ),
    feeInclusive: params.feeInclusive,
    isCapped,
    feeBps,
  };
}

export function computeMaxSendableInput(balanceStr: string | undefined): string {
  const cleaned = (balanceStr ?? "").trim();
  if (!cleaned || !/^\d+(\.\d+)?$/.test(cleaned)) {
    return "0";
  }
  const num = parseFloat(cleaned);
  if (!Number.isFinite(num) || num <= 0) {
    return "0";
  }
  return cleaned;
}
