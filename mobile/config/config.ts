import { createPublicClient, http, custom, createWalletClient } from "viem";
import { getActiveChain } from "@/constants/chains";

export const createWalletClientInstance = async (provider: any) => {
  return createWalletClient({
    chain: getActiveChain(),
    transport: custom(provider),
  });
};

export const createPublicClientInstance = () => {
  const activeChain = getActiveChain();
  return createPublicClient({
    batch: {
      multicall: true,
    },
    chain: activeChain,
    transport: http(activeChain.rpcUrls.default.http[0]),
  });
};
