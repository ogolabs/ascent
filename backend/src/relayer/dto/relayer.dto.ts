import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { z } from "zod";

const evmAddressRegex = /^0x[a-fA-F0-9]{40}$/;
const positiveUintRegex = /^[1-9][0-9]*$/;
const signedTxRegex = /^0x[a-fA-F0-9]+$/;

export const sponsorGasZodSchema = z.object({
  intentId: z.string().min(4).max(128),
  userWallet: z.string().regex(evmAddressRegex, "Must be a valid EVM address"),
  tokenAddress: z.string().regex(evmAddressRegex, "Must be a valid EVM address"),
  amountBaseUnits: z
    .string()
    .regex(positiveUintRegex, "Must be a positive integer string"),
  feeInclusive: z.boolean().default(false),
});

export const broadcastPairZodSchema = z.object({
  principalSignedTx: z
    .string()
    .regex(signedTxRegex, "Must be a 0x-prefixed raw signed transaction"),
  feeSignedTx: z
    .string()
    .regex(signedTxRegex, "Must be a 0x-prefixed raw signed transaction"),
});

export class SponsorGasRequestDto {
  @ApiProperty({
    description: "Unique client-generated idempotency key for this transfer",
    example: "tx-intent-01hxyz1234",
  })
  intentId: string;

  @ApiProperty({ example: "0x71C7656EC7ab88b098defB751B7401B5f6d8976F" })
  userWallet: string;

  @ApiProperty({
    description: "ERC-20 stablecoin contract address on Electroneum",
    example: "0x3187deAd7A2Bd6770F5Fe81495D1B715926AAe6e",
  })
  tokenAddress: string;

  @ApiProperty({
    description: "Transfer amount in base units (e.g., 10_000_000 = $10 USDC)",
    example: "10000000",
  })
  amountBaseUnits: string;

  @ApiPropertyOptional({
    description: "false = Fee-on-Top (default), true = Fee-Inclusive",
    default: false,
  })
  feeInclusive?: boolean;
}

export class BroadcastPairRequestDto {
  @ApiProperty({
    description: "Signed raw ERC-20 transfer tx (nonce N) to recipient",
    example: "0x02f8...",
  })
  principalSignedTx: string;

  @ApiProperty({
    description: "Signed raw ERC-20 Service Fee tx (nonce N+1) to treasury",
    example: "0x02f8...",
  })
  feeSignedTx: string;
}
