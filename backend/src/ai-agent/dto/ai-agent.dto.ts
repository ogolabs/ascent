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
  limitExceeded?: boolean;
  warning?: string;
};

export type AiHistoryCardData = {
  type: "history";
  items: {
    txHash: string;
    direction: "sent" | "received";
    counterparty: string;
    counterpartyLabel?: string;
    amountBaseUnits: string;
    tokenAddress: string;
    timestamp: string;
    isServiceFee?: boolean;
  }[];
};

export const saveSessionReceiptZodSchema = z.object({
  amount: z.string().trim().min(1).max(64),
  recipientReceives: z.string().trim().min(1).max(64),
  serviceFee: z.string().trim().min(1).max(64),
  totalUserDebit: z.string().trim().min(1).max(64),
  feeInclusive: z.boolean(),
  tokenSymbol: z.string().trim().min(1).max(16),
  recipientAddress: z
    .string()
    .regex(/^0x[a-fA-F0-9]{40}$/, "Invalid recipientAddress"),
  recipientLabel: z.string().trim().max(64).optional(),
  txHash: z.string().regex(/^0x[a-fA-F0-9]{64}$/, "Invalid txHash"),
});

export type AiReceiptData = z.infer<typeof saveSessionReceiptZodSchema>;

export class SaveSessionReceiptRequestDto {
  @ApiProperty({ example: "5" })
  amount: string;

  @ApiProperty({ example: "5.00" })
  recipientReceives: string;

  @ApiProperty({ example: "0.50" })
  serviceFee: string;

  @ApiProperty({ example: "5.50" })
  totalUserDebit: string;

  @ApiProperty({ example: false })
  feeInclusive: boolean;

  @ApiProperty({ example: "tUSDC" })
  tokenSymbol: string;

  @ApiProperty({ example: "0x71c7656ec7ab88b098defb751b7401b5f6d8976f" })
  recipientAddress: string;

  @ApiPropertyOptional({ example: "@alex" })
  recipientLabel?: string;

  @ApiProperty({
    example:
      "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
  })
  txHash: string;
}

export class AiSessionSummaryDto {
  @ApiProperty({ example: "default" })
  sessionId: string;

  @ApiProperty({ example: "Send 5 tUSDC to @alex" })
  preview: string;

  @ApiProperty({ example: 4 })
  messageCount: number;

  @ApiPropertyOptional({
    enum: ["transaction_completed", "chat_too_long"],
  })
  endedReason?: "transaction_completed" | "chat_too_long";

  @ApiProperty({ example: "2026-12-24T12:00:00.000Z" })
  updatedAt: string;
}

export class AiSessionsListResponseDto {
  @ApiProperty({ type: [AiSessionSummaryDto] })
  sessions: AiSessionSummaryDto[];
}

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
  amountBaseUnits?: string;
  recipientAddress?: string;
  destinationDomain?: number;
  quoteSource?: "onchain" | "estimate_unavailable";
  network?: "mainnet" | "testnet";
  transactions?: { to: string; value: string; data: string }[];
};

export type AiPaymentLinkCardData = {
  type: "payment_link";
  intentCode: string;
  shareUrl: string;
  deepLink: string;
  symbol: string;
  amount: string;
  sourceChain: string;
  recipientAddress: string;
  memo?: string;
  expiresAt: string;
  status: string;
  purpose?: "fund" | "request";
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
  | AiPaymentLinkCardData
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

  @ApiPropertyOptional({
    enum: ["transaction_completed", "chat_too_long"],
  })
  endedReason?: "transaction_completed" | "chat_too_long";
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
    receipt?: AiReceiptData;
    createdAt: string;
  }[];

  @ApiPropertyOptional({
    example: false,
    description:
      "True when the chat session has reached its turn limit and the user should start a new chat.",
  })
  sessionLimitReached?: boolean;

  @ApiPropertyOptional({
    enum: ["transaction_completed", "chat_too_long"],
  })
  endedReason?: "transaction_completed" | "chat_too_long";
}
