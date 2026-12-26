import { avalanche, base, mainnet, type Chain } from "viem/chains";
import { keccak256, toBytes } from "viem";

export const ELECTRONEUM_DOMAIN_ID = 52014;
export const HYPERLANE_DISPATCH_ID_TOPIC = keccak256(
  toBytes("DispatchId(bytes32)")
);

export type SupportedSourceChainKey = "ethereum" | "base" | "avalanche";

export interface SourceChainMeta {
  key: SupportedSourceChainKey;
  label: string;
  chain: Chain;
  explorerUrl: string;
  rpcUrl: string;
  nativeSymbol: string;
}

export const SOURCE_CHAINS: Record<SupportedSourceChainKey, SourceChainMeta> = {
  ethereum: {
    key: "ethereum",
    label: "Ethereum",
    chain: mainnet,
    explorerUrl: "https://etherscan.io",
    rpcUrl: "https://ethereum-rpc.publicnode.com",
    nativeSymbol: "ETH",
  },
  base: {
    key: "base",
    label: "Base",
    chain: base,
    explorerUrl: "https://basescan.org",
    rpcUrl: "https://mainnet.base.org",
    nativeSymbol: "ETH",
  },
  avalanche: {
    key: "avalanche",
    label: "Avalanche",
    chain: avalanche,
    explorerUrl: "https://snowtrace.io",
    rpcUrl: "https://api.avax.network/ext/bc/C/rpc",
    nativeSymbol: "AVAX",
  },
};

export function getSourceChainMeta(name: string): SourceChainMeta | null {
  const key = name.trim().toLowerCase() as SupportedSourceChainKey;
  return SOURCE_CHAINS[key] ?? null;
}

export function parseIntentCodeFromLocation(
  pathname: string,
  search: string
): string | null {
  const pathMatch = pathname.match(/^\/pay\/([a-zA-Z0-9_-]{6,64})\/?$/);
  if (pathMatch) {
    return pathMatch[1];
  }
  const params = new URLSearchParams(search);
  const queryCode = params.get("code")?.trim();
  if (queryCode && /^[a-zA-Z0-9_-]{6,64}$/.test(queryCode)) {
    return queryCode;
  }
  return null;
}

export interface ReceiptLogLike {
  topics?: readonly string[];
}

export function extractHyperlaneMessageId(
  logs: readonly ReceiptLogLike[] | undefined | null
): string | null {
  if (!logs || logs.length === 0) {
    return null;
  }
  const target = HYPERLANE_DISPATCH_ID_TOPIC.toLowerCase();
  for (const log of logs) {
    const topic0 = log.topics?.[0]?.toLowerCase();
    const topic1 = log.topics?.[1];
    if (topic0 === target && topic1 && /^0x[a-fA-F0-9]{64}$/.test(topic1)) {
      return topic1;
    }
  }
  return null;
}

export interface Eip1193Provider {
  request: (args: {
    method: string;
    params?: readonly unknown[] | object;
  }) => Promise<unknown>;
  on?: (event: string, listener: (...args: unknown[]) => void) => void;
  removeListener?: (
    event: string,
    listener: (...args: unknown[]) => void
  ) => void;
}

export async function ensureWalletOnChain(
  provider: Eip1193Provider,
  meta: SourceChainMeta
): Promise<void> {
  const hexChainId = `0x${meta.chain.id.toString(16)}`;
  const currentChainId = (await provider.request({
    method: "eth_chainId",
  })) as string;
  if (currentChainId?.toLowerCase() === hexChainId.toLowerCase()) {
    return;
  }

  try {
    await provider.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: hexChainId }],
    });
  } catch (err) {
    const code = (err as { code?: number })?.code;
    if (code === 4902) {
      await provider.request({
        method: "wallet_addEthereumChain",
        params: [
          {
            chainId: hexChainId,
            chainName: meta.chain.name,
            nativeCurrency: meta.chain.nativeCurrency,
            rpcUrls: [meta.rpcUrl],
            blockExplorerUrls: [meta.explorerUrl],
          },
        ],
      });
      return;
    }
    throw err;
  }
}

export function shortAddress(address: string): string {
  if (!address || address.length < 10) return address;
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}
