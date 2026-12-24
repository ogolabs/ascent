import { BadRequestException } from "@nestjs/common";

export interface FeeCalculationInput {
  amountBaseUnits: bigint;
  feeBps: number;
  maxFeeAmount: bigint;
  feeInclusive: boolean;
}

export interface FeeCalculationResult {
  serviceFee: bigint;
  recipientReceives: bigint;
  totalUserDebit: bigint;
}

export function calculateServiceFee(
  input: FeeCalculationInput
): FeeCalculationResult {
  if (input.amountBaseUnits <= 0n) {
    throw new BadRequestException("Transfer amount must be greater than zero.");
  }
  if (input.feeBps < 0 || input.feeBps > 10_000) {
    throw new BadRequestException("Invalid feeBps configuration.");
  }

  const rawFee = (input.amountBaseUnits * BigInt(input.feeBps)) / 10_000n;
  const serviceFee =
    rawFee > input.maxFeeAmount ? input.maxFeeAmount : rawFee;

  if (input.feeInclusive) {
    if (input.amountBaseUnits <= serviceFee) {
      throw new BadRequestException(
        "Amount must be greater than the Service Fee when using Fee-Inclusive mode."
      );
    }
    return {
      serviceFee,
      recipientReceives: input.amountBaseUnits - serviceFee,
      totalUserDebit: input.amountBaseUnits,
    };
  }

  return {
    serviceFee,
    recipientReceives: input.amountBaseUnits,
    totalUserDebit: input.amountBaseUnits + serviceFee,
  };
}
