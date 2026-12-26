export interface HyperlaneTransactionPayload {
  to: string;
  value: string;
  data: string;
}

export interface PaymentIntentRoute {
  symbol: string;
  decimals: number;
  direction: "outbound" | "inbound";
  sourceChain: string;
  destinationChain: string;
  destinationDomain: number;
  recipientAddress: string;
  recipientBytes32: string;
  amountBaseUnits: string;
  interchainGasQuoteWei: string;
  quoteSource: "onchain" | "estimate_unavailable";
  transactions: HyperlaneTransactionPayload[];
}

export interface PaymentIntentResponse {
  intentCode: string;
  status: "open" | "submitted" | "delivered" | "expired";
  expiresAt: string;
  memo?: string;
  messageId?: string;
  route: PaymentIntentRoute;
}

export interface HyperlaneStatusResponse {
  messageId: string;
  delivered: boolean;
  checkedOnChain: boolean;
  explorerUrl: string;
}

function getApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  return "http://localhost:3001";
}

function logDev(scope: string, message: string, data?: unknown): void {
  if (!import.meta.env.DEV) return;
  console.info(`[AscentPay:${scope}] ${message}`, data ?? "");
}

function logDevError(scope: string, message: string, data?: unknown): void {
  if (!import.meta.env.DEV) return;
  console.error(`[AscentPay:${scope}] ${message}`, data ?? "");
}

export async function fetchPaymentIntent(
  intentCode: string
): Promise<PaymentIntentResponse> {
  const baseUrl = getApiBaseUrl();
  let response: Response;
  try {
    response = await fetch(
      `${baseUrl}/hyperlane/payment-intent/${encodeURIComponent(intentCode)}`,
      { headers: { Accept: "application/json" } }
    );
  } catch (err) {
    logDevError("API", "Failed to load payment intent", err);
    throw new Error(
      "We couldn't reach Ascent servers. Please check your connection and try again."
    );
  }

  if (response.status === 404) {
    throw new Error("This payment link was not found. Double-check the URL.");
  }
  if (!response.ok) {
    logDevError("API", "GET /hyperlane/payment-intent non-OK", {
      status: response.status,
    });
    throw new Error("We couldn't load this payment link right now.");
  }

  const data = (await response.json()) as PaymentIntentResponse;
  logDev("API", "Loaded payment intent", {
    intentCode: data.intentCode,
    status: data.status,
    sourceChain: data.route.sourceChain,
  });
  return data;
}

export async function recordPaymentIntentSubmission(
  intentCode: string,
  payload: { messageId: string; sourceTxHash?: string }
): Promise<{ intentCode: string; status: string; messageId: string }> {
  const baseUrl = getApiBaseUrl();
  let response: Response;
  try {
    response = await fetch(
      `${baseUrl}/hyperlane/payment-intent/${encodeURIComponent(intentCode)}/submitted`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );
  } catch (err) {
    logDevError("API", "POST submitted network error", err);
    throw new Error(
      "Bridge submitted on-chain, but we couldn't update link status yet."
    );
  }

  if (!response.ok) {
    logDevError("API", "POST submitted non-OK", { status: response.status });
    throw new Error(
      "Bridge submitted on-chain, but we couldn't update link status yet."
    );
  }

  return (await response.json()) as {
    intentCode: string;
    status: string;
    messageId: string;
  };
}

export async function fetchHyperlaneStatus(
  messageId: string
): Promise<HyperlaneStatusResponse> {
  const baseUrl = getApiBaseUrl();
  const response = await fetch(
    `${baseUrl}/hyperlane/status/${encodeURIComponent(messageId)}`,
    { headers: { Accept: "application/json" } }
  );
  if (!response.ok) {
    throw new Error("Unable to check bridge delivery status.");
  }
  return (await response.json()) as HyperlaneStatusResponse;
}
