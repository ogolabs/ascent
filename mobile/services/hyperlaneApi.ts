import { getOpenfortConfig } from "@/services/openfortConfig";
import { devError, devLog, devWarn } from "@/utils/devLog";

export interface HyperlaneRouteConnection {
  chainName: string;
  domainId: number;
  routerAddress: string;
  collateralAddress: string;
}

export interface HyperlaneRoute {
  routeKey: string;
  symbol: string;
  name: string;
  decimals: number;
  electroneumRouter: string;
  standard: string;
  category: string;
  enabled: boolean;
  connections: HyperlaneRouteConnection[];
}

export interface HyperlaneRoutesResponse {
  core: {
    domainId: number;
    mailbox: string;
    interchainAccountRouterV3: string;
  };
  routes: HyperlaneRoute[];
}

export interface HyperlaneTransactionPayload {
  to: string;
  value: string;
  data: string;
}

export interface HyperlaneQuoteResponse {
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

export interface HyperlaneMessageStatusResponse {
  messageId: string;
  delivered: boolean;
  checkedOnChain: boolean;
  explorerUrl: string;
}

export interface HyperlanePaymentIntentResponse {
  intentCode: string;
  status: string;
  expiresAt: string;
  memo?: string;
  messageId?: string;
  route: HyperlaneQuoteResponse;
}

function getApiBaseUrl(): string {
  return getOpenfortConfig().apiUrl;
}

export async function fetchHyperlaneRoutes(): Promise<HyperlaneRoutesResponse> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new Error("Bridge routes are temporarily unavailable.");
  }

  let response: Response;
  try {
    response = await fetch(`${baseUrl}/hyperlane/routes`, {
      headers: { Accept: "application/json" },
    });
  } catch (err) {
    devError("Hyperlane", "GET /hyperlane/routes network error", {
      message: err instanceof Error ? err.message : "Unknown error",
    });
    throw new Error("We couldn't load bridge routes. Please check your connection.");
  }

  if (!response.ok) {
    devWarn("Hyperlane", "GET /hyperlane/routes non-OK status", {
      status: response.status,
    });
    throw new Error("We couldn't load bridge routes right now.");
  }

  return (await response.json()) as HyperlaneRoutesResponse;
}

export async function quoteHyperlaneBridge(
  accessToken: string | null,
  params: {
    symbol: string;
    direction: "outbound" | "inbound";
    remoteChain: string;
    amountBaseUnits: string;
    recipientAddress: string;
  }
): Promise<HyperlaneQuoteResponse> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new Error("Bridge quotes are temporarily unavailable.");
  }
  if (!accessToken) {
    throw new Error("Please sign in again to continue.");
  }

  let response: Response;
  try {
    response = await fetch(`${baseUrl}/hyperlane/quote-bridge`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(params),
    });
  } catch (err) {
    devError("Hyperlane", "POST /hyperlane/quote-bridge network error", {
      message: err instanceof Error ? err.message : "Unknown error",
    });
    throw new Error("We couldn't fetch a bridge quote. Please check your connection.");
  }

  if (!response.ok) {
    devWarn("Hyperlane", "POST /hyperlane/quote-bridge non-OK status", {
      status: response.status,
    });
    throw new Error("We couldn't quote that bridge route right now.");
  }

  return (await response.json()) as HyperlaneQuoteResponse;
}

export async function fetchHyperlaneStatus(
  messageId: string
): Promise<HyperlaneMessageStatusResponse> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new Error("Bridge status is temporarily unavailable.");
  }

  let response: Response;
  try {
    response = await fetch(
      `${baseUrl}/hyperlane/status/${encodeURIComponent(messageId)}`,
      { headers: { Accept: "application/json" } }
    );
  } catch (err) {
    devError("Hyperlane", "GET /hyperlane/status network error", {
      message: err instanceof Error ? err.message : "Unknown error",
    });
    throw new Error("We couldn't check bridge delivery status right now.");
  }

  if (!response.ok) {
    devWarn("Hyperlane", "GET /hyperlane/status non-OK status", {
      status: response.status,
    });
    throw new Error("We couldn't check bridge delivery status right now.");
  }

  return (await response.json()) as HyperlaneMessageStatusResponse;
}

export async function createHyperlanePaymentIntent(
  accessToken: string | null,
  params: {
    symbol: string;
    sourceChain: string;
    amountBaseUnits: string;
    recipientAddress: string;
    memo?: string;
    expiresInHours?: number;
  }
): Promise<HyperlanePaymentIntentResponse> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new Error("Payment links are temporarily unavailable.");
  }
  if (!accessToken) {
    throw new Error("Please sign in again to continue.");
  }

  let response: Response;
  try {
    response = await fetch(`${baseUrl}/hyperlane/payment-intent`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(params),
    });
  } catch (err) {
    devError("Hyperlane", "POST /hyperlane/payment-intent network error", {
      message: err instanceof Error ? err.message : "Unknown error",
    });
    throw new Error("We couldn't create that payment link. Please check your connection.");
  }

  if (!response.ok) {
    devWarn("Hyperlane", "POST /hyperlane/payment-intent non-OK status", {
      status: response.status,
    });
    throw new Error("We couldn't create that payment link right now.");
  }

  const data = (await response.json()) as HyperlanePaymentIntentResponse;
  devLog("Hyperlane", "Created payment intent", {
    intentCode: data.intentCode,
    symbol: params.symbol,
    sourceChain: params.sourceChain,
  });
  return data;
}

export async function fetchHyperlanePaymentIntent(
  intentCode: string
): Promise<HyperlanePaymentIntentResponse> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new Error("Payment link lookup is temporarily unavailable.");
  }

  let response: Response;
  try {
    response = await fetch(
      `${baseUrl}/hyperlane/payment-intent/${encodeURIComponent(intentCode)}`,
      { headers: { Accept: "application/json" } }
    );
  } catch (err) {
    devError("Hyperlane", "GET /hyperlane/payment-intent network error", {
      message: err instanceof Error ? err.message : "Unknown error",
    });
    throw new Error("We couldn't load that payment link. Please check your connection.");
  }

  if (!response.ok) {
    devWarn("Hyperlane", "GET /hyperlane/payment-intent non-OK status", {
      status: response.status,
    });
    throw new Error("That payment link wasn't found or has expired.");
  }

  return (await response.json()) as HyperlanePaymentIntentResponse;
}
