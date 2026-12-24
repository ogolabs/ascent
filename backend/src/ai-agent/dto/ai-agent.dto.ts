import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { z } from "zod";

export const aiChatRequestZodSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, "Please enter a message.")
    .max(1000, "Message must be 1,000 characters or fewer."),
  sessionId: z.string().trim().min(1).max(64).optional(),
  locale: z.string().trim().min(2).max(16).optional(),
});

export type AiChatRequestParsed = z.infer<typeof aiChatRequestZodSchema>;

export class AiChatRequestDto {
  @ApiProperty({
    example: "Send 5 tUSDC to @alex",
    description: "User voice transcript or text prompt (max 1,000 chars).",
  })
  message: string;

  @ApiPropertyOptional({
    example: "default",
    description: "Optional conversation session identifier.",
  })
  sessionId?: string;

  @ApiPropertyOptional({
    example: "en-US",
    description: "Optional BCP-47 locale tag for replies.",
  })
  locale?: string;
}

export type AiBalanceCardData = {
  type: "balance";
  totalUsd: string;
  tokens: {
    symbol: string;
    name: string;
    address: string;
    decimals: number;
    balance: string;
    usdValue: string;
  }[];
};

export type AiTransferConfirmCardData = {
  type: "transfer_confirm";
  tokenSymbol: string;
  tokenAddress: string;
  tokenDecimals: number;
  amount: string;
  recipientAddress: string;
  recipientLabel?: string;
  isNewRecipient: boolean;
  feeInclusive: boolean;
  feeBps: number;
  serviceFee: string;
  recipientReceives: string;
  totalUserDebit: string;
  isCapped: boolean;
  sufficientBalance: boolean;
  warning?: string;
};

export type AiHistoryCardData = {
  type: "history";
  items: {
    txHash: string;
    direction: "sent" | "received";
    counterparty: string;
    amountBaseUnits: string;
    tokenAddress: string;
    timestamp: string;
    isServiceFee?: boolean;
  }[];
};

export type AiReceiveCardData = {
  type: "receive";
  walletAddress: string;
  handle?: string;
  email?: string;
  networkName: string;
  supportedTokens: string[];
};

export type AiBridgeQuoteCardData = {
  type: "bridge_quote";
  tokenSymbol: string;
  sourceChain: string;
  destinationChain: string;
  amount: string;
  estimatedFeeWei: string;
  summary: string;
};

export type AiMiniAppCardData = {
  type: "mini_app";
  items: {
    id: string;
    name: string;
    category: string;
    description: string;
    status: "coming_soon";
  }[];
};

export type AiGoalCardData = {
  type: "goal";
  title: string;
  subtitle: string;
  eligibleUsd: string;
  annualGivingUsd: string;
  note: string;
};

export type AiInlineCardData =
  | AiBalanceCardData
  | AiTransferConfirmCardData
  | AiHistoryCardData
  | AiReceiveCardData
  | AiBridgeQuoteCardData
  | AiMiniAppCardData
  | AiGoalCardData;

export class AiChatResponseDto {
  @ApiProperty({ example: "default" })
  sessionId: string;

  @ApiProperty({ example: "gemini" })
  mode: "gemini" | "local";

  @ApiProperty({ example: "gemini-3.1-flash-lite" })
  model: string;

  @ApiProperty({
    example:
      "I prepared a draft transfer of 5.00 tUSDC. Review the fees below and confirm with biometrics to send.",
  })
  reply: string;

  @ApiPropertyOptional({
    description: "Optional branded inline card payload to render in the stream.",
  })
  card?: AiInlineCardData;

  @ApiProperty({
    example: false,
    description: "Always false: AI never signs or submits transactions automatically.",
  })
  requiresUserConfirmation: boolean;

  @ApiPropertyOptional({
    example: false,
    description:
      "True when the chat session has reached its turn limit and the user should start a new chat.",
  })
  sessionLimitReached?: boolean;
}

export class AiHistoryResponseDto {
  @ApiProperty({ example: "default" })
  sessionId: string;

  @ApiProperty({
    description: "Recent saved conversation turns (auto-expires after 30 days).",
  })
  messages: {
    role: "user" | "assistant";
    text: string;
    cardType?: string;
    card?: AiInlineCardData;
    createdAt: string;
  }[];

  @ApiPropertyOptional({
    example: false,
    description:
      "True when the chat session has reached its turn limit and the user should start a new chat.",
  })
  sessionLimitReached?: boolean;
}
