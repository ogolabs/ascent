import { getOpenfortConfig } from "@/services/openfortConfig";
import { devError, devLog, devWarn } from "@/utils/devLog";

export interface BalanceCardData {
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
}

export interface TransferConfirmCardData {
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
}

export interface HistoryCardData {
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
}

export interface InlineReceiptPayload {
  amount: string;
  recipientReceives: string;
  serviceFee: string;
  totalUserDebit: string;
  feeInclusive: boolean;
  tokenSymbol: string;
  recipientAddress: string;
  recipientLabel?: string;
  txHash: string;
}

export interface AiSessionSummary {
  sessionId: string;
  preview: string;
  messageCount: number;
  endedReason?: "transaction_completed" | "chat_too_long";
  updatedAt: string;
}

export interface AiSessionsListResponse {
  sessions: AiSessionSummary[];
}

export interface ReceiveCardData {
  type: "receive";
  walletAddress: string;
  handle?: string;
  email?: string;
  networkName: string;
  supportedTokens: string[];
}

export interface BridgeQuoteCardData {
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
}

export interface PaymentLinkCardData {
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
}

export interface MiniAppCardData {
  type: "mini_app";
  items: {
    id: string;
    name: string;
    category: string;
    description: string;
    status: "coming_soon";
  }[];
}

export interface GoalCardData {
  type: "goal";
  title: string;
  subtitle: string;
  eligibleUsd: string;
  annualGivingUsd: string;
  note: string;
}

export type AiInlineCardData =
  | BalanceCardData
  | TransferConfirmCardData
  | HistoryCardData
  | ReceiveCardData
  | BridgeQuoteCardData
  | PaymentLinkCardData
  | MiniAppCardData
  | GoalCardData;

export interface AiChatResponse {
  sessionId: string;
  mode: "gemini" | "local";
  model: string;
  reply: string;
  card?: AiInlineCardData;
  requiresUserConfirmation: boolean;
  sessionLimitReached?: boolean;
  endedReason?: "transaction_completed" | "chat_too_long";
}

export interface AiHistoryResponse {
  sessionId: string;
  messages: {
    role: "user" | "assistant";
    text: string;
    cardType?: string;
    card?: AiInlineCardData;
    receipt?: InlineReceiptPayload;
    createdAt: string;
  }[];
  sessionLimitReached?: boolean;
  endedReason?: "transaction_completed" | "chat_too_long";
}

function getApiBaseUrl(): string {
  return getOpenfortConfig().apiUrl;
}

export async function sendAiChatMessage(
  accessToken: string | null,
  params: {
    message: string;
    sessionId?: string;
    locale?: string;
  }
): Promise<AiChatResponse> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new Error("Assistant is temporarily unavailable. Please try again.");
  }
  if (!accessToken) {
    throw new Error("Please sign in again to continue.");
  }

  devLog("AI", "Sending chat request", {
    hasMessage: Boolean(params.message.trim()),
    length: params.message.length,
    locale: params.locale ?? "en-US",
  });

  let response: Response;
  try {
    response = await fetch(`${baseUrl}/ai/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(params),
    });
  } catch (err) {
    devError("AI", "POST /ai/chat network error", {
      message: err instanceof Error ? err.message : "Unknown error",
    });
    throw new Error(
      "We couldn't reach Ascent right now. Please check your connection."
    );
  }

  if (!response.ok) {
    let serverMessage = "";
    try {
      const body = (await response.json()) as { message?: string | string[] };
      serverMessage = Array.isArray(body?.message)
        ? body.message.join(", ")
        : typeof body?.message === "string"
          ? body.message
          : "";
    } catch {
      serverMessage = "";
    }

    devWarn("AI", "POST /ai/chat returned non-OK status", {
      status: response.status,
      serverMessage,
    });

    if (response.status === 429) {
      throw new Error(
        "You're sending messages a bit fast. Please wait a moment and try again."
      );
    }
    throw new Error(
      "I couldn't process that right now. Please try again in a moment."
    );
  }

  const data = (await response.json()) as AiChatResponse;
  devLog("AI", "POST /ai/chat succeeded", {
    mode: data.mode,
    model: data.model,
    cardType: data.card?.type ?? null,
  });
  return data;
}

export async function fetchAiHistory(
  accessToken: string | null,
  sessionId = "default"
): Promise<AiHistoryResponse> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl || !accessToken) {
    return { sessionId, messages: [] };
  }

  try {
    const response = await fetch(
      `${baseUrl}/ai/history?sessionId=${encodeURIComponent(sessionId)}`,
      {
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );
    if (!response.ok) {
      devWarn("AI", "GET /ai/history returned non-OK status", {
        status: response.status,
      });
      return { sessionId, messages: [] };
    }
    return (await response.json()) as AiHistoryResponse;
  } catch (err) {
    devError("AI", "GET /ai/history network error", {
      message: err instanceof Error ? err.message : "Unknown error",
    });
    return { sessionId, messages: [] };
  }
}

export async function fetchAiSessions(
  accessToken: string | null,
  limit = 20
): Promise<AiSessionsListResponse> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl || !accessToken) {
    return { sessions: [] };
  }

  try {
    const response = await fetch(`${baseUrl}/ai/sessions?limit=${limit}`, {
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
    });
    if (!response.ok) {
      devWarn("AI", "GET /ai/sessions returned non-OK status", {
        status: response.status,
      });
      return { sessions: [] };
    }
    return (await response.json()) as AiSessionsListResponse;
  } catch (err) {
    devError("AI", "GET /ai/sessions network error", {
      message: err instanceof Error ? err.message : "Unknown error",
    });
    return { sessions: [] };
  }
}

export async function saveAiSessionReceipt(
  accessToken: string | null,
  sessionId: string,
  receipt: InlineReceiptPayload
): Promise<boolean> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl || !accessToken || !sessionId) {
    return false;
  }

  try {
    const response = await fetch(
      `${baseUrl}/ai/sessions/${encodeURIComponent(sessionId)}/receipt`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(receipt),
      }
    );
    if (!response.ok) {
      devWarn("AI", "POST /ai/sessions/:sessionId/receipt failed", {
        status: response.status,
      });
      return false;
    }
    return true;
  } catch (err) {
    devError("AI", "POST /ai/sessions/:sessionId/receipt network error", {
      message: err instanceof Error ? err.message : "Unknown error",
    });
    return false;
  }
}

export async function clearAiHistory(
  accessToken: string | null,
  sessionId = "default"
): Promise<void> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl || !accessToken) {
    return;
  }

  try {
    const response = await fetch(
      `${baseUrl}/ai/history?sessionId=${encodeURIComponent(sessionId)}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );
    if (!response.ok) {
      devWarn("AI", "DELETE /ai/history returned non-OK status", {
        status: response.status,
      });
    }
  } catch (err) {
    devError("AI", "DELETE /ai/history network error", {
      message: err instanceof Error ? err.message : "Unknown error",
    });
  }
}
