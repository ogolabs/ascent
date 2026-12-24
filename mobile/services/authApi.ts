export interface SyncUserPayload {
  apiUrl: string;
  accessToken: string | null;
  walletAddress: string;
  chainId: number;
  email?: string;
  name?: string;
  avatarUrl?: string;
  linkedProviders?: ("google" | "apple")[];
}

export interface SyncUserResult {
  synced: boolean;
  skipped?: boolean;
  error?: string;
}

export async function syncUserWithBackend(
  payload: SyncUserPayload
): Promise<SyncUserResult> {
  const cleanUrl = payload.apiUrl.trim().replace(/\/+$/, "");
  if (!cleanUrl || !payload.accessToken || !payload.walletAddress) {
    return { synced: false, skipped: true };
  }

  try {
    const response = await fetch(`${cleanUrl}/auth/sync`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${payload.accessToken}`,
      },
      body: JSON.stringify({
        walletAddress: payload.walletAddress,
        chainId: payload.chainId,
        ...(payload.email ? { email: payload.email } : {}),
        ...(payload.name ? { name: payload.name } : {}),
        ...(payload.avatarUrl ? { avatarUrl: payload.avatarUrl } : {}),
        ...(payload.linkedProviders?.length
          ? { linkedProviders: payload.linkedProviders }
          : {}),
      }),
    });

    if (!response.ok) {
      return {
        synced: false,
        error: `Backend sync failed (${response.status})`,
      };
    }

    return { synced: true };
  } catch (error) {
    return {
      synced: false,
      error: error instanceof Error ? error.message : "Network error",
    };
  }
}

export async function fetchShieldEncryptionSession(params: {
  endpoint: string;
  accessToken: string | null;
  otpCode?: string;
  userId?: string;
}): Promise<string> {
  if (!params.endpoint) {
    throw new Error(
      "Missing EXPO_PUBLIC_API_URL for automatic wallet recovery."
    );
  }
  if (!params.accessToken) {
    throw new Error("Please sign in again to recover your wallet.");
  }

  const response = await fetch(params.endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${params.accessToken}`,
    },
    body: JSON.stringify({
      ...(params.otpCode ? { otp_code: params.otpCode } : {}),
      ...(params.userId ? { user_id: params.userId } : {}),
    }),
  });

  if (!response.ok) {
    throw new Error(
      `Failed to create wallet recovery session (${response.status})`
    );
  }

  const body = (await response.json()) as { session?: unknown };
  if (typeof body?.session !== "string" || !body.session) {
    throw new Error("Recovery session response is missing session token.");
  }

  return body.session;
}
