import { defineChain, type Chain } from "viem";

export type NetworkEnv = "mainnet" | "testnet";

export const electroneumMainnet = defineChain({
  id: 52014,
  name: "Electroneum",
  nativeCurrency: {
    name: "Electroneum",
    symbol: "ETN",
    decimals: 18,
  },
  rpcUrls: {
    default: {
      http: ["https://rpc.electroneum.com", "https://rpc.ankr.com/electroneum"],
    },
  },
  blockExplorers: {
    default: {
      name: "Electroneum Explorer",
      url: "https://blockexplorer.electroneum.com",
    },
  },
});

export const electroneumTestnet = defineChain({
  id: 5201420,
  name: "Electroneum Testnet",
  nativeCurrency: {
    name: "Electroneum",
    symbol: "ETN",
    decimals: 18,
  },
  rpcUrls: {
    default: {
      http: [
        "https://rpc.ankr.com/electroneum_testnet",
        "https://api.electroneum.com",
      ],
    },
  },
  blockExplorers: {
    default: {
      name: "Electroneum Testnet Explorer",
      url: "https://testnet-blockexplorer.electroneum.com",
    },
  },
  testnet: true,
});

export function getActiveNetwork(
  envValue: string | undefined = process.env.EXPO_PUBLIC_NETWORK
): NetworkEnv {
  return envValue?.trim().toLowerCase() === "mainnet" ? "mainnet" : "testnet";
}

export function getActiveChain(
  envValue: string | undefined = process.env.EXPO_PUBLIC_NETWORK
): Chain {
  return getActiveNetwork(envValue) === "mainnet"
    ? electroneumMainnet
    : electroneumTestnet;
}

export function getSupportedChains(
  envValue: string | undefined = process.env.EXPO_PUBLIC_NETWORK
): [Chain, ...Chain[]] {
  return getActiveNetwork(envValue) === "mainnet"
    ? [electroneumMainnet, electroneumTestnet]
    : [electroneumTestnet, electroneumMainnet];
}
