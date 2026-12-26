import type { Address } from "viem";
import type { Eip1193Provider } from "./chains";

export interface DiscoveredWallet {
  uuid: string;
  name: string;
  icon?: string;
  rdns: string;
  provider: Eip1193Provider;
}

interface Eip6963AnnounceEvent extends Event {
  detail: {
    info: {
      uuid: string;
      name: string;
      icon?: string;
      rdns: string;
    };
    provider: Eip1193Provider;
  };
}

declare global {
  interface Window {
    ethereum?: Eip1193Provider;
  }
}

export function discoverInjectedWallets(
  onUpdate: (wallets: DiscoveredWallet[]) => void
): () => void {
  const found = new Map<string, DiscoveredWallet>();

  const emit = () => {
    const list = Array.from(found.values());
    if (list.length === 0 && window.ethereum) {
      onUpdate([
        {
          uuid: "window-ethereum",
          name: "Browser Wallet",
          rdns: "window.ethereum",
          provider: window.ethereum,
        },
      ]);
      return;
    }
    onUpdate(list);
  };

  const handleAnnounce = (event: Event) => {
    const custom = event as Eip6963AnnounceEvent;
    const detail = custom?.detail;
    if (!detail?.info?.uuid || !detail.provider) return;
    found.set(detail.info.uuid, {
      uuid: detail.info.uuid,
      name: detail.info.name,
      icon: detail.info.icon,
      rdns: detail.info.rdns,
      provider: detail.provider,
    });
    emit();
  };

  window.addEventListener("eip6963:announceProvider", handleAnnounce);
  window.dispatchEvent(new Event("eip6963:requestProvider"));
  emit();

  return () => {
    window.removeEventListener("eip6963:announceProvider", handleAnnounce);
  };
}

export function subscribeWalletEvents(
  provider: Eip1193Provider,
  handlers: {
    onAccountsChanged: (account: Address | null) => void;
    onChainChanged?: () => void;
  }
): () => void {
  const handleAccountsChanged = (accounts: unknown) => {
    const first = Array.isArray(accounts) ? accounts[0] : null;
    if (typeof first === "string" && /^0x[a-fA-F0-9]{40}$/.test(first)) {
      handlers.onAccountsChanged(first as Address);
      return;
    }
    handlers.onAccountsChanged(null);
  };

  const handleChainChanged = () => {
    handlers.onChainChanged?.();
  };

  provider.on?.("accountsChanged", handleAccountsChanged);
  if (handlers.onChainChanged) {
    provider.on?.("chainChanged", handleChainChanged);
  }

  return () => {
    provider.removeListener?.("accountsChanged", handleAccountsChanged);
    if (handlers.onChainChanged) {
      provider.removeListener?.("chainChanged", handleChainChanged);
    }
  };
}
