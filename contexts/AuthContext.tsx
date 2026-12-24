import React, { createContext, use, useCallback, useMemo, useState } from "react";

export type AuthProviderType = "google_oauth" | "apple_oauth" | "wallet";

export interface LinkedAccount {
  type: AuthProviderType;
  email?: string;
  name?: string;
  address?: `0x${string}`;
}

export interface AuthUser {
  id: string;
  email?: string;
  name?: string;
  avatarUrl?: string;
  linked_accounts: LinkedAccount[];
}

export interface EmbeddedWallet {
  address: `0x${string}`;
  getProvider: () => Promise<{
    request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  }>;
}

export interface AuthContextValue {
  isReady: boolean;
  user: AuthUser | null;
  error: Error | null;
  wallets: EmbeddedWallet[];
  logout: () => Promise<void>;
}

const defaultAuthContext: AuthContextValue = {
  isReady: true,
  user: null,
  error: null,
  wallets: [],
  logout: async () => {},
};

const AuthContext = createContext<AuthContextValue>(defaultAuthContext);

/**
 * Phase 0 AuthProvider stub.
 * Phase 1 replaces internals with @openfort/react-native + Shield Automatic Recovery.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [wallets, setWallets] = useState<EmbeddedWallet[]>([]);
  const [error] = useState<Error | null>(null);

  const logout = useCallback(async () => {
    setUser(null);
    setWallets([]);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      isReady: true,
      user,
      error,
      wallets,
      logout,
    }),
    [user, error, wallets, logout]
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
