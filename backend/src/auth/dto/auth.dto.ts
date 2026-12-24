import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { z } from "zod";

export const syncUserZodSchema = z.object({
  walletAddress: z
    .string()
    .regex(/^0x[a-fA-F0-9]{40}$/, "walletAddress must be a valid EVM address"),
  chainId: z.union([z.literal(52014), z.literal(5201420)]),
  email: z.string().email().optional(),
  name: z.string().min(1).max(120).optional(),
  avatarUrl: z.string().url().optional(),
  linkedProviders: z.array(z.enum(["google", "apple"])).optional(),
});

export class SyncUserRequestDto {
  @ApiProperty({
    description: "User's Openfort Embedded EOA wallet address (EVM).",
    example: "0x71C7656EC7ab88b098defB751B7401B5f6d8976F",
    pattern: "^0x[a-fA-F0-9]{40}$",
  })
  walletAddress: string;

  @ApiProperty({
    description:
      "Active Electroneum Smart Chain ID (52014 = Mainnet, 5201420 = Testnet).",
    example: 5201420,
    enum: [52014, 5201420],
  })
  chainId: 52014 | 5201420;

  @ApiPropertyOptional({
    description: "Verified user email address (if available from OAuth).",
    example: "amina@example.com",
  })
  email?: string;

  @ApiPropertyOptional({
    description: "User display name from OAuth provider.",
    example: "Amina Yusuf",
  })
  name?: string;

  @ApiPropertyOptional({
    description: "Profile avatar URL from OAuth provider.",
    example: "https://lh3.googleusercontent.com/a/example",
  })
  avatarUrl?: string;

  @ApiPropertyOptional({
    description: "OAuth providers currently linked to this Openfort user.",
    example: ["google"],
    enum: ["google", "apple"],
    isArray: true,
  })
  linkedProviders?: ("google" | "apple")[];
}

export const updateSpendingLimitsZodSchema = z.object({
  perTxUsd: z.number().positive().max(1_000_000).nullable().optional(),
  dailyUsd: z.number().positive().max(1_000_000).nullable().optional(),
});

export class SpendingLimitsDto {
  @ApiPropertyOptional({ example: 50, nullable: true })
  perTxUsd?: number | null;

  @ApiPropertyOptional({ example: 250, nullable: true })
  dailyUsd?: number | null;
}

export class UserProfileDto {
  @ApiProperty({ example: "usr_01hxyz1234567890abcdef" })
  openfortPlayerId: string;

  @ApiProperty({ example: "0x71c7656ec7ab88b098defb751b7401b5f6d8976f" })
  walletAddress: string;

  @ApiPropertyOptional({ example: "amina" })
  handle?: string;

  @ApiPropertyOptional({ example: "amina@example.com" })
  email?: string;

  @ApiPropertyOptional({ example: "Amina Yusuf" })
  name?: string;

  @ApiPropertyOptional({ example: "https://lh3.googleusercontent.com/a/example" })
  avatarUrl?: string;

  @ApiProperty({
    example: ["google"],
    enum: ["google", "apple"],
    isArray: true,
  })
  linkedProviders: ("google" | "apple")[];

  @ApiProperty({ example: 5201420, enum: [52014, 5201420] })
  chainId: number;

  @ApiPropertyOptional({ type: SpendingLimitsDto })
  spendingLimits?: SpendingLimitsDto;

  @ApiProperty({ example: "2026-12-24T08:00:00.000Z" })
  lastLoginAt: string;
}

export class UserResponseDto {
  @ApiProperty({ type: UserProfileDto })
  user: UserProfileDto;
}
