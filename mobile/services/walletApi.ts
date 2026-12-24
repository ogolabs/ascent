import { getOpenfortConfig } from "@/services/openfortConfig";
import { devError, devLog, devWarn } from "@/utils/devLog";
import { DEFAULT_FEE_CONFIG, type FeeConfigData } from "@/utils/feeCalculator";

export interface ContactLookupResult {
  found: boolean;
  walletAddress?: `0x${string}`;
  handle?: string;
  name?: string;
  avatarUrl?: string;
  isExternal?: boolean;
}

export interface RecentRecipientItem {
  walletAddress: `0x${string}`;
  handle?: string;
  name?: string;
  avatarUrl?: string;
  lastSentAt: string;
}

export interface IndexedTransactionItem {
  txHash: string;
  logIndex: number;
  blockNumber: number;
  kind: "erc20_transfer" | "gas_sponsored";
  tokenAddress: string;
  from: string;
  to: string;
  amountBaseUnits: string;
  chainId: number;
  timestamp: string;
  isServiceFee?: boolean;
  counterpartyLabel?: string;
}

export interface UserTransactionsResponse {
  walletAddress: string;
  items: IndexedTransactionItem[];
  limit: number;
  offset: number;
}

export interface SavedContactItem {
  nickname: string;
  walletAddress: string;
  handle?: string;
  email?: string;
  updatedAt: string;
}

export interface UserSpendingLimits {
  perTxUsd?: number | null;
  dailyUsd?: number | null;
}

export interface UserProfileData {
  openfortPlayerId: string;
  walletAddress: string;
  handle?: string;
  email?: string;
  name?: string;
  avatarUrl?: string;
  linkedProviders: string[];
  chainId: number;
  spendingLimits?: UserSpendingLimits;
  lastLoginAt: string;
}

function getApiBaseUrl(): string {
  return getOpenfortConfig().apiUrl;
}

async function parseErrorMessage(
  response: Response,
  fallback: string
): Promise<string> {
  try {
    const body = (await response.json()) as { message?: string | string[] };
    if (Array.isArray(body?.message)) {
      return body.message.join(", ");
    }
    if (typeof body?.message === "string" && body.message.trim()) {
      return body.message;
    }
  } catch {
    // Ignore invalid JSON body
  }
  return `${fallback} (${response.status})`;
}

export async function fetchFeeConfig(): Promise<FeeConfigData> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    return DEFAULT_FEE_CONFIG;
  }

  try {
    const response = await fetch(`${baseUrl}/relayer/fee-config`, {
      headers: { Accept: "application/json" },
    });
    if (!response.ok) {
      devWarn("WalletAPI", "GET /relayer/fee-config returned non-OK status", {
        status: response.status,
      });
      return DEFAULT_FEE_CONFIG;
    }
    const data = (await response.json()) as Partial<FeeConfigData>;
    return {
      feeBps:
        typeof data.feeBps === "number"
          ? data.feeBps
          : DEFAULT_FEE_CONFIG.feeBps,
      maxFeeAmount:
        typeof data.maxFeeAmount === "string"
          ? data.maxFeeAmount
          : DEFAULT_FEE_CONFIG.maxFeeAmount,
      decimals:
        typeof data.decimals === "number"
          ? data.decimals
          : DEFAULT_FEE_CONFIG.decimals,
      enabled:
        typeof data.enabled === "boolean"
          ? data.enabled
          : DEFAULT_FEE_CONFIG.enabled,
      gasVaultAddress: data.gasVaultAddress ?? null,
      treasuryAddress: data.treasuryAddress ?? null,
    };
  } catch (err) {
    devError("WalletAPI", "GET /relayer/fee-config network error", {
      message: err instanceof Error ? err.message : "Unknown error",
    });
    return DEFAULT_FEE_CONFIG;
  }
}

export async function requestGasSponsorship(
  accessToken: string | null,
  body: {
    intentId: string;
    userWallet: string;
    tokenAddress: string;
    amountBaseUnits: string;
    feeInclusive: boolean;
  }
): Promise<{
  duplicate: boolean;
  intentId: string;
  status: "pending" | "dripped" | "sufficient" | "failed";
  txHash: string | null;
  gasDripWei: string;
  requiredGasWei?: string;
  availableGasWei?: string;
  serviceFeeBaseUnits: string;
}> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new Error("Missing EXPO_PUBLIC_API_URL for gasless transfers.");
  }
  if (!accessToken) {
    throw new Error("Please sign in again to continue.");
  }

  const response = await fetch(`${baseUrl}/relayer/sponsor-gas`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    devWarn("WalletAPI", "POST /relayer/sponsor-gas failed", {
      status: response.status,
      intentId: body.intentId,
    });
    throw new Error(
      await parseErrorMessage(response, "Gas sponsorship failed")
    );
  }

  const result = (await response.json()) as {
    duplicate: boolean;
    intentId: string;
    status: "pending" | "dripped" | "sufficient" | "failed";
    txHash: string | null;
    gasDripWei: string;
    requiredGasWei?: string;
    availableGasWei?: string;
    serviceFeeBaseUnits: string;
  };
  devLog("WalletAPI", "POST /relayer/sponsor-gas succeeded", {
    status: response.status,
    intentId: result.intentId,
    duplicate: result.duplicate,
    dripStatus: result.status,
    gasDripWei: result.gasDripWei,
    availableGasWei: result.availableGasWei ?? null,
    txHash: result.txHash,
  });
  return result;
}

export async function broadcastSignedPair(
  accessToken: string | null,
  body: {
    principalSignedTx: string;
    feeSignedTx: string;
  }
): Promise<{ principalTxHash: string; feeTxHash: string }> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new Error("Missing EXPO_PUBLIC_API_URL for broadcasting transfers.");
  }
  if (!accessToken) {
    throw new Error("Please sign in again to continue.");
  }

  const response = await fetch(`${baseUrl}/relayer/broadcast-pair`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    devWarn("WalletAPI", "POST /relayer/broadcast-pair failed", {
      status: response.status,
    });
    throw new Error(
      await parseErrorMessage(response, "Transaction broadcast failed")
    );
  }

  const result = (await response.json()) as {
    principalTxHash: string;
    feeTxHash: string;
  };
  devLog("WalletAPI", "POST /relayer/broadcast-pair succeeded", {
    status: response.status,
    principalTxHash: result.principalTxHash,
    feeTxHash: result.feeTxHash,
  });
  return result;
}

export async function resolveContact(
  accessToken: string | null,
  query: string
): Promise<ContactLookupResult> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl || !accessToken || !query.trim()) {
    return { found: false };
  }

  const response = await fetch(
    `${baseUrl}/contacts/resolve?query=${encodeURIComponent(query.trim())}`,
    {
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );
  if (!response.ok) {
    devWarn("WalletAPI", "GET /contacts/resolve returned non-OK status", {
      status: response.status,
    });
    return { found: false };
  }
  const result = (await response.json()) as ContactLookupResult;
  devLog("WalletAPI", "GET /contacts/resolve completed", {
    status: response.status,
    found: result.found,
    isExternal: Boolean(result.isExternal),
  });
  return result;
}

export async function reserveUserHandle(
  accessToken: string | null,
  handle: string
): Promise<{ handle: string; walletAddress: string }> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new Error("Missing EXPO_PUBLIC_API_URL.");
  }
  if (!accessToken) {
    throw new Error("Please sign in again to claim a handle.");
  }

  const response = await fetch(`${baseUrl}/users/handle`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ handle }),
  });

  if (!response.ok) {
    devWarn("WalletAPI", "POST /users/handle failed", {
      status: response.status,
    });
    throw new Error(await parseErrorMessage(response, "Unable to save handle"));
  }

  devLog("WalletAPI", "POST /users/handle succeeded", {
    status: response.status,
  });
  return (await response.json()) as { handle: string; walletAddress: string };
}

export async function fetchRecentContacts(
  accessToken: string | null,
  limit = 6
): Promise<RecentRecipientItem[]> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl || !accessToken) {
    return [];
  }

  try {
    const response = await fetch(`${baseUrl}/contacts/recent?limit=${limit}`, {
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
    });
    if (!response.ok) {
      devWarn("WalletAPI", "GET /contacts/recent returned non-OK status", {
        status: response.status,
      });
      return [];
    }
    const data = (await response.json()) as { items?: RecentRecipientItem[] };
    return Array.isArray(data?.items) ? data.items : [];
  } catch (err) {
    devError("WalletAPI", "GET /contacts/recent network error", {
      message: err instanceof Error ? err.message : "Unknown error",
    });
    return [];
  }
}

export async function fetchUserTransactions(
  accessToken: string | null,
  params?: { limit?: number; offset?: number }
): Promise<UserTransactionsResponse> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new Error("Missing EXPO_PUBLIC_API_URL.");
  }
  if (!accessToken) {
    throw new Error("Please sign in to view transaction history.");
  }

  const limit = params?.limit ?? 30;
  const offset = params?.offset ?? 0;

  const response = await fetch(
    `${baseUrl}/transactions?limit=${limit}&offset=${offset}`,
    {
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  if (!response.ok) {
    devWarn("WalletAPI", "GET /transactions failed", {
      status: response.status,
      limit,
      offset,
    });
    throw new Error(
      await parseErrorMessage(response, "Failed to load transactions")
    );
  }

  const data = (await response.json()) as UserTransactionsResponse;
  devLog("WalletAPI", "GET /transactions succeeded", {
    status: response.status,
    count: data.items.length,
    limit,
    offset,
  });
  return data;
}

export async function fetchUserProfile(
  accessToken: string | null
): Promise<UserProfileData | null> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl || !accessToken) {
    return null;
  }

  try {
    const response = await fetch(`${baseUrl}/auth/me`, {
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
    });
    if (!response.ok) {
      devWarn("WalletAPI", "GET /auth/me returned non-OK status", {
        status: response.status,
      });
      return null;
    }

    const body = (await response.json()) as { user?: UserProfileData };
    return body.user ?? null;
  } catch (err) {
    devError("WalletAPI", "GET /auth/me network error", {
      message: err instanceof Error ? err.message : "Unknown error",
    });
    return null;
  }
}

export async function updateSpendingLimits(
  accessToken: string | null,
  limits: UserSpendingLimits
): Promise<UserProfileData> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new Error("Missing EXPO_PUBLIC_API_URL.");
  }
  if (!accessToken) {
    throw new Error("Please sign in again to update spending limits.");
  }

  const response = await fetch(`${baseUrl}/auth/spending-limits`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(limits),
  });
  if (!response.ok) {
    throw new Error(
      await parseErrorMessage(response, "Unable to update spending limits")
    );
  }
  const body = (await response.json()) as { user: UserProfileData };
  return body.user;
}

export async function fetchSavedContacts(
  accessToken: string | null
): Promise<SavedContactItem[]> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl || !accessToken) {
    return [];
  }

  try {
    const response = await fetch(`${baseUrl}/contacts`, {
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
    });
    if (!response.ok) {
      devWarn("WalletAPI", "GET /contacts returned non-OK status", {
        status: response.status,
      });
      return [];
    }
    const body = (await response.json()) as { items?: SavedContactItem[] };
    return Array.isArray(body.items) ? body.items : [];
  } catch (err) {
    devError("WalletAPI", "GET /contacts network error", {
      message: err instanceof Error ? err.message : "Unknown error",
    });
    return [];
  }
}

export async function saveContactNickname(
  accessToken: string | null,
  params: { nickname: string; recipient: string }
): Promise<SavedContactItem> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new Error("Missing EXPO_PUBLIC_API_URL.");
  }
  if (!accessToken) {
    throw new Error("Please sign in again to save contacts.");
  }

  const response = await fetch(`${baseUrl}/contacts/save`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(params),
  });
  if (!response.ok) {
    throw new Error(
      await parseErrorMessage(response, "Unable to save contact")
    );
  }
  return (await response.json()) as SavedContactItem;
}

export async function deleteSavedContact(
  accessToken: string | null,
  nickname: string
): Promise<void> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl || !accessToken) {
    return;
  }

  const response = await fetch(
    `${baseUrl}/contacts/${encodeURIComponent(nickname)}`,
    {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );
  if (!response.ok) {
    throw new Error(
      await parseErrorMessage(response, "Unable to delete contact")
    );
  }
}
