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

export interface OpenfortLinkedAccountLike {
  provider?: string;
  accountId?: string;
}

export interface OpenfortUserLike {
  id: string;
  email?: string;
  name?: string;
  image?: string;
  linkedAccounts?: OpenfortLinkedAccountLike[];
}

export function normalizeOpenfortUser(
  openfortUser: OpenfortUserLike | null,
  activeWalletAddress?: string | null
): AuthUser | null {
  if (!openfortUser) {
    return null;
  }

  const linked_accounts: LinkedAccount[] = [];
  const rawLinked = openfortUser.linkedAccounts ?? [];

  for (const account of rawLinked) {
    const provider = account.provider?.toLowerCase();
    if (
      provider === "google" &&
      !linked_accounts.some((item) => item.type === "google_oauth")
    ) {
      linked_accounts.push({
        type: "google_oauth",
        email: openfortUser.email,
        name: openfortUser.name,
      });
    } else if (
      provider === "apple" &&
      !linked_accounts.some((item) => item.type === "apple_oauth")
    ) {
      linked_accounts.push({
        type: "apple_oauth",
        email: openfortUser.email,
        name: openfortUser.name,
      });
    }
  }

  if (
    activeWalletAddress &&
    activeWalletAddress.startsWith("0x") &&
    !linked_accounts.some((item) => item.type === "wallet")
  ) {
    linked_accounts.push({
      type: "wallet",
      address: activeWalletAddress as `0x${string}`,
    });
  }

  return {
    id: openfortUser.id,
    email: openfortUser.email,
    name: openfortUser.name,
    avatarUrl: openfortUser.image,
    linked_accounts,
  };
}

export function extractLinkedOAuthProviders(
  user: AuthUser | null
): ("google" | "apple")[] {
  if (!user) return [];
  const providers: ("google" | "apple")[] = [];
  if (user.linked_accounts.some((a) => a.type === "google_oauth")) {
    providers.push("google");
  }
  if (user.linked_accounts.some((a) => a.type === "apple_oauth")) {
    providers.push("apple");
  }
  return providers;
}
