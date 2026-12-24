import React, {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import * as Linking from "expo-linking";
import {
  AccountTypeEnum,
  OAuthProvider,
  useEmbeddedEthereumWallet,
  useOAuth,
  useOpenfort,
  useSignOut,
  useUser,
} from "@openfort/react-native";
import { getActiveChain } from "@/constants/chains";
import { syncUserWithBackend } from "@/services/authApi";
import { getOpenfortConfig } from "@/services/openfortConfig";
import { devError, devLog, devWarn } from "@/utils/devLog";
import {
  extractLinkedOAuthProviders,
  normalizeOpenfortUser,
  type AuthProviderType,
  type AuthUser,
  type LinkedAccount,
} from "@/utils/authUser";

export { normalizeOpenfortUser };
export type { AuthProviderType, AuthUser, LinkedAccount };

export type WalletLifecycleStatus =
  | "disconnected"
  | "fetching-wallets"
  | "creating"
  | "connecting"
  | "reconnecting"
  | "needs-recovery"
  | "connected"
  | "error";

export interface EmbeddedWallet {
  address: `0x${string}`;
  getProvider: () => Promise<{
    request: (args: {
      method: string;
      params?: readonly unknown[] | object;
    }) => Promise<unknown>;
  }>;
}

export interface AuthContextValue {
  isReady: boolean;
  isConfigured: boolean;
  isAuthLoading: boolean;
  user: AuthUser | null;
  error: Error | null;
  wallets: EmbeddedWallet[];
  walletStatus: WalletLifecycleStatus;
  isWalletBusy: boolean;
  walletError: Error | null;
  getAccessToken: () => Promise<string | null>;
  signInWithOAuth: (provider: "google" | "apple") => Promise<void>;
  linkOAuthProvider: (provider: "google" | "apple") => Promise<void>;
  ensureWalletReady: () => Promise<void>;
  exportPrivateKey: () => Promise<string>;
  logout: () => Promise<void>;
}

const MISSING_ENV_MESSAGE =
  "Openfort is not configured yet. Add EXPO_PUBLIC_OPENFORT_PUBLISHABLE_KEY, EXPO_PUBLIC_OPENFORT_SHIELD_PUBLISHABLE_KEY, and EXPO_PUBLIC_API_URL to mobile/.env.";

const defaultAuthContext: AuthContextValue = {
  isReady: true,
  isConfigured: false,
  isAuthLoading: false,
  user: null,
  error: null,
  wallets: [],
  walletStatus: "disconnected",
  isWalletBusy: false,
  walletError: null,
  getAccessToken: async () => null,
  signInWithOAuth: async () => {
    throw new Error(MISSING_ENV_MESSAGE);
  },
  linkOAuthProvider: async () => {
    throw new Error(MISSING_ENV_MESSAGE);
  },
  ensureWalletReady: async () => {},
  exportPrivateKey: async () => {
    throw new Error(MISSING_ENV_MESSAGE);
  },
  logout: async () => {},
};

const AuthContext = createContext<AuthContextValue>(defaultAuthContext);

function toOpenfortProvider(provider: "google" | "apple"): OAuthProvider {
  return provider === "apple" ? OAuthProvider.APPLE : OAuthProvider.GOOGLE;
}

export function UnconfiguredAuthProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AuthContext value={defaultAuthContext}>{children}</AuthContext>;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const activeChain = useMemo(() => getActiveChain(), []);
  const openfortConfig = useMemo(() => getOpenfortConfig(), []);

  const { isReady, error: openfortError } = useOpenfort();
  const { user: openfortUser, isAuthenticated, getAccessToken } = useUser();
  const { initOAuth, linkOauth, isLoading: isOAuthLoading } = useOAuth();
  const { signOut, isLoading: isSigningOut } = useSignOut();
  const walletHook = useEmbeddedEthereumWallet({ chainId: activeChain.id });

  const [manualWalletError, setManualWalletError] = useState<Error | null>(null);
  const provisioningRef = useRef(false);
  const syncedKeyRef = useRef<string | null>(null);

  const walletStatus: WalletLifecycleStatus = walletHook.status;
  const isWalletBusy =
    walletStatus === "fetching-wallets" ||
    walletStatus === "creating" ||
    walletStatus === "connecting" ||
    walletStatus === "reconnecting";

  const activeWalletAddress =
    walletHook.activeWallet?.address ??
    walletHook.wallets[0]?.address ??
    null;

  const user = useMemo(
    () => normalizeOpenfortUser(openfortUser, activeWalletAddress),
    [openfortUser, activeWalletAddress]
  );

  const walletError = useMemo<Error | null>(() => {
    if (manualWalletError) return manualWalletError;
    if (walletHook.status === "error" && walletHook.error) {
      return new Error(walletHook.error);
    }
    return null;
  }, [manualWalletError, walletHook]);

  const embeddedWallets = useMemo<EmbeddedWallet[]>(() => {
    const targetWallet = walletHook.activeWallet;
    if (!targetWallet?.address || !targetWallet.address.startsWith("0x")) {
      return [];
    }

    return [
      {
        address: targetWallet.address as `0x${string}`,
        getProvider: async () => {
          const provider = await targetWallet.getProvider();
          return {
            request: (args) => provider.request(args),
          };
        },
      },
    ];
  }, [walletHook.activeWallet]);

  const ensureWalletReady = useCallback(async () => {
    if (!isReady || !isAuthenticated || !openfortUser) return;
    if (provisioningRef.current) return;

    if (
      walletHook.status === "connected" ||
      walletHook.status === "fetching-wallets" ||
      walletHook.status === "creating" ||
      walletHook.status === "connecting" ||
      walletHook.status === "reconnecting"
    ) {
      return;
    }

    provisioningRef.current = true;
    setManualWalletError(null);

    try {
      if (walletHook.wallets.length === 0) {
        devLog("Auth", "Creating embedded EOA wallet", {
          chainId: activeChain.id,
        });
        await walletHook.create({
          accountType: AccountTypeEnum.EOA,
          recoveryMethod: "automatic",
          chainId: activeChain.id,
        });
        devLog("Auth", "Embedded EOA wallet created", {
          chainId: activeChain.id,
        });
      } else {
        const existingAddress = walletHook.wallets[0].address;
        if (!existingAddress.startsWith("0x")) {
          throw new Error("Existing wallet address is invalid.");
        }
        devLog("Auth", "Activating existing embedded wallet", {
          chainId: activeChain.id,
          walletCount: walletHook.wallets.length,
        });
        await walletHook.setActive({
          address: existingAddress as `0x${string}`,
          chainId: activeChain.id,
          recoveryMethod: "automatic",
        });
        devLog("Auth", "Embedded wallet activated", {
          chainId: activeChain.id,
        });
      }
    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : "Failed to set up your wallet. Please try again.";
      devError("Auth", "Wallet provisioning/recovery failed", {
        chainId: activeChain.id,
        walletStatus: walletHook.status,
        message: errorMessage,
      });
      setManualWalletError(
        err instanceof Error
          ? err
          : new Error("Failed to set up your wallet. Please try again.")
      );
    } finally {
      provisioningRef.current = false;
    }
  }, [activeChain.id, isAuthenticated, isReady, openfortUser, walletHook]);

  useEffect(() => {
    devLog("Auth", "Auth/wallet state changed", {
      isReady,
      isAuthenticated,
      walletStatus: walletHook.status,
      chainId: activeChain.id,
      hasActiveWallet: Boolean(walletHook.activeWallet?.address),
      walletAddress: activeWalletAddress,
      walletsCount: walletHook.wallets.length,
      walletError: walletError?.message ?? null,
    });
    if (walletError) {
      devError("Auth", "Wallet hook error", {
        chainId: activeChain.id,
        walletStatus: walletHook.status,
        message: walletError.message,
      });
    }
  }, [
    activeChain.id,
    activeWalletAddress,
    isAuthenticated,
    isReady,
    walletError,
    walletHook.activeWallet?.address,
    walletHook.status,
    walletHook.wallets.length,
  ]);

  useEffect(() => {
    if (!isReady || !isAuthenticated || !openfortUser) {
      syncedKeyRef.current = null;
      return;
    }

    if (
      walletHook.status === "disconnected" ||
      walletHook.status === "needs-recovery"
    ) {
      const timer = setTimeout(() => {
        void ensureWalletReady();
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [ensureWalletReady, isAuthenticated, isReady, openfortUser, walletHook.status]);

  useEffect(() => {
    if (
      walletHook.status !== "connected" ||
      !openfortUser?.id ||
      !walletHook.activeWallet?.address
    ) {
      return;
    }

    const syncKey = `${openfortUser.id}:${walletHook.activeWallet.address.toLowerCase()}`;
    if (syncedKeyRef.current === syncKey) {
      return;
    }
    syncedKeyRef.current = syncKey;

    void (async () => {
      const accessToken = await getAccessToken();
      const result = await syncUserWithBackend({
        apiUrl: openfortConfig.apiUrl,
        accessToken,
        walletAddress: walletHook.activeWallet.address,
        chainId: activeChain.id,
        email: openfortUser.email,
        name: openfortUser.name,
        avatarUrl: openfortUser.image,
        linkedProviders: extractLinkedOAuthProviders(user),
      });
      if (result.synced) {
        devLog("Auth", "Backend user sync succeeded", {
          chainId: activeChain.id,
        });
      } else if (result.skipped) {
        devWarn("Auth", "Backend user sync skipped", {
          chainId: activeChain.id,
        });
      } else {
        devWarn("Auth", "Backend user sync failed", {
          chainId: activeChain.id,
          error: result.error,
        });
      }
    })();
  }, [
    activeChain.id,
    getAccessToken,
    openfortConfig.apiUrl,
    openfortUser,
    user,
    walletHook.activeWallet,
    walletHook.status,
  ]);

  const signInWithOAuth = useCallback(
    async (provider: "google" | "apple") => {
      devLog("Auth", "Starting OAuth sign-in", { provider });
      const redirectTo = Linking.createURL("/");
      const result = await initOAuth({
        provider: toOpenfortProvider(provider),
        redirectTo,
      });
      if (result.error) {
        devError("Auth", "OAuth sign-in failed", {
          provider,
          message: result.error.message || "Sign-in failed.",
        });
        throw new Error(result.error.message || "Sign-in failed.");
      }
    },
    [initOAuth]
  );

  const linkOAuthProvider = useCallback(
    async (provider: "google" | "apple") => {
      devLog("Auth", "Starting OAuth account link", { provider });
      const redirectTo = Linking.createURL("/");
      const result = await linkOauth({
        provider: toOpenfortProvider(provider),
        redirectTo,
      });
      if (result.error) {
        devError("Auth", "OAuth account link failed", {
          provider,
          message: result.error.message || "Account linking failed.",
        });
        throw new Error(result.error.message || "Account linking failed.");
      }
    },
    [linkOauth]
  );

  const exportPrivateKey = useCallback(async () => {
    devLog("Auth", "Exporting private key via biometric flow");
    return walletHook.exportPrivateKey();
  }, [walletHook]);

  const logout = useCallback(async () => {
    devLog("Auth", "Signing out");
    syncedKeyRef.current = null;
    setManualWalletError(null);
    await signOut();
  }, [signOut]);

  const value = useMemo<AuthContextValue>(
    () => ({
      isReady,
      isConfigured: true,
      isAuthLoading: isOAuthLoading || isSigningOut,
      user,
      error: openfortError,
      wallets: embeddedWallets,
      walletStatus,
      isWalletBusy,
      walletError,
      getAccessToken,
      signInWithOAuth,
      linkOAuthProvider,
      ensureWalletReady,
      exportPrivateKey,
      logout,
    }),
    [
      embeddedWallets,
      ensureWalletReady,
      exportPrivateKey,
      getAccessToken,
      isOAuthLoading,
      isReady,
      isSigningOut,
      isWalletBusy,
      linkOAuthProvider,
      logout,
      openfortError,
      signInWithOAuth,
      user,
      walletError,
      walletStatus,
    ]
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth(): AuthContextValue {
  return use(AuthContext);
}

export function useEmbeddedWallet(): { wallets: EmbeddedWallet[] } {
  const { wallets } = use(AuthContext);
  return { wallets };
}

interface AuthBoundaryProps {
  loading: React.ReactNode;
  error: (error: Error) => React.ReactNode;
  unauthenticated: React.ReactNode;
  children: React.ReactNode;
}

export function AuthBoundary({
  loading,
  error: renderError,
  unauthenticated,
  children,
}: AuthBoundaryProps) {
  const { isReady, error, user } = useAuth();

  if (!isReady) {
    return <>{loading}</>;
  }

  if (error) {
    return <>{renderError(error)}</>;
  }

  if (!user) {
    return <>{unauthenticated}</>;
  }

  return <>{children}</>;
}
