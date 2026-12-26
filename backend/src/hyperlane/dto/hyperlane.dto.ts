import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { z } from "zod";

const evmAddressRegex = /^0x[a-fA-F0-9]{40}$/;
const positiveUintRegex = /^[1-9][0-9]*$/;
const nonNegativeUintRegex = /^[0-9]+$/;

export const quoteBridgeZodSchema = z.object({
  symbol: z.string().min(2).max(16).transform((s) => s.toUpperCase()),
  direction: z.enum(["outbound", "inbound"]),
  remoteChain: z.string().min(2).max(32).transform((s) => s.toLowerCase()),
  amountBaseUnits: z.string().regex(positiveUintRegex, "Must be a positive integer string"),
  recipientAddress: z.string().regex(evmAddressRegex, "Must be a valid EVM address"),
});

export const createPaymentIntentZodSchema = z.object({
  symbol: z.string().min(2).max(16).transform((s) => s.toUpperCase()),
  sourceChain: z.string().min(2).max(32).transform((s) => s.toLowerCase()),
  amountBaseUnits: z.string().regex(positiveUintRegex, "Must be a positive integer string"),
  recipientAddress: z.string().regex(evmAddressRegex, "Must be a valid EVM address"),
  memo: z.string().max(160).optional(),
  expiresInHours: z.coerce.number().int().min(1).max(168).default(24),
});

export const recordPaymentIntentSubmissionZodSchema = z.object({
  messageId: z
    .string()
    .regex(/^0x[a-fA-F0-9]{64}$/, "messageId must be a 32-byte 0x hex string"),
  sourceTxHash: z
    .string()
    .regex(/^0x[a-fA-F0-9]{64}$/, "sourceTxHash must be a 32-byte 0x hex string")
    .optional(),
});

export const icaCallPreviewZodSchema = z.object({
  destinationDomain: z.coerce.number().int().positive(),
  ownerAddress: z.string().regex(evmAddressRegex, "Must be a valid EVM address"),
  calls: z
    .array(
      z.object({
        to: z.string().regex(evmAddressRegex, "Must be a valid EVM address"),
        value: z.string().regex(nonNegativeUintRegex).default("0"),
        data: z.string().regex(/^0x([a-fA-F0-9]{2})*$/, "Must be valid hex calldata"),
      })
    )
    .min(1)
    .max(5),
});

export class QuoteBridgeRequestDto {
  @ApiProperty({ example: "USDC" })
  symbol: string;

  @ApiProperty({ enum: ["outbound", "inbound"], example: "outbound" })
  direction: "outbound" | "inbound";

  @ApiProperty({ example: "base" })
  remoteChain: string;

  @ApiProperty({
    description: "Amount in smallest token units (e.g., 50_000_000 = $50 USDC)",
    example: "50000000",
  })
  amountBaseUnits: string;

  @ApiProperty({ example: "0x71C7656EC7ab88b098defB751B7401B5f6d8976F" })
  recipientAddress: string;
}

export class CreatePaymentIntentRequestDto {
  @ApiProperty({ example: "USDC" })
  symbol: string;

  @ApiProperty({ example: "base" })
  sourceChain: string;

  @ApiProperty({ example: "25000000" })
  amountBaseUnits: string;

  @ApiProperty({ example: "0x71C7656EC7ab88b098defB751B7401B5f6d8976F" })
  recipientAddress: string;

  @ApiPropertyOptional({ example: "Family support" })
  memo?: string;

  @ApiPropertyOptional({ example: 24, default: 24 })
  expiresInHours?: number;
}

export class RecordPaymentIntentSubmissionDto {
  @ApiProperty({
    description: "Hyperlane DispatchId bytes32 message ID from the source-chain receipt",
    example: "0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef",
  })
  messageId: string;

  @ApiPropertyOptional({
    description: "Optional source-chain transferRemote transaction hash",
    example: "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
  })
  sourceTxHash?: string;
}

export class IcaCallItemDto {
  @ApiProperty({ example: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913" })
  to: string;

  @ApiProperty({ example: "0" })
  value: string;

  @ApiProperty({ example: "0x" })
  data: string;
}

export class IcaCallPreviewRequestDto {
  @ApiProperty({ example: 8453 })
  destinationDomain: number;

  @ApiProperty({ example: "0x71C7656EC7ab88b098defB751B7401B5f6d8976F" })
  ownerAddress: string;

  @ApiProperty({ type: [IcaCallItemDto] })
  calls: IcaCallItemDto[];
}
