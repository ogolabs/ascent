import { devError, devLog, devWarn } from "@/utils/devLog";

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
      devWarn("AuthAPI", "POST /auth/sync returned non-OK status", {
        status: response.status,
        chainId: payload.chainId,
      });
      return {
        synced: false,
        error: `Backend sync failed (${response.status})`,
      };
    }

    devLog("AuthAPI", "POST /auth/sync succeeded", {
      status: response.status,
      chainId: payload.chainId,
    });
    return { synced: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Network error";
    devError("AuthAPI", "POST /auth/sync network error", {
      chainId: payload.chainId,
      message,
    });
    return {
      synced: false,
      error: message,
    };
  }
}

export async function fetchShieldEncryptionSession(params: {
  endpoint: string;
  accessToken: string | null;
  otpCode?: string;
  userId?: string;
}): Promise<string> {
  let endpointOrigin = "";
  try {
    endpointOrigin = params.endpoint ? new URL(params.endpoint).origin : "";
  } catch {
    endpointOrigin = "";
  }

  devLog("AuthAPI", "Requesting Shield encryption session", {
    endpointOrigin,
    hasAccessToken: Boolean(params.accessToken),
  });

  if (!params.endpoint) {
    throw new Error(
      "Missing EXPO_PUBLIC_API_URL for automatic wallet recovery."
    );
  }
  if (!params.accessToken) {
    throw new Error("Please sign in again to recover your wallet.");
  }

  let response: Response;
  try {
    response = await fetch(params.endpoint, {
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
  } catch (error) {
    const message = error instanceof Error ? error.message : "Network error";
    devError("AuthAPI", "Shield encryption session network error", {
      endpointOrigin,
      message,
    });
    throw error;
  }

  if (!response.ok) {
    let serverMessage: string | undefined;
    try {
      const errorBody = (await response.json()) as {
        message?: string | string[];
      };
      if (Array.isArray(errorBody?.message)) {
        serverMessage = errorBody.message.join(", ");
      } else if (
        typeof errorBody?.message === "string" &&
        errorBody.message.trim()
      ) {
        serverMessage = errorBody.message.trim();
      }
    } catch {
      // Ignore non-JSON error body
    }

    devWarn("AuthAPI", "Shield encryption session request failed", {
      status: response.status,
      serverMessage,
    });
    throw new Error(
      serverMessage
        ? `Failed to create wallet recovery session (${response.status}): ${serverMessage}`
        : `Failed to create wallet recovery session (${response.status})`
    );
  }

  const body = (await response.json()) as { session?: unknown };
  if (typeof body?.session !== "string" || !body.session) {
    devError("AuthAPI", "Shield recovery session response missing token");
    throw new Error("Recovery session response is missing session token.");
  }

  devLog("AuthAPI", "Shield encryption session created", {
    status: response.status,
  });
  return body.session;
}
