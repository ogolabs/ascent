import { createPublicClient, http, custom, createWalletClient } from "viem";
import { electroneum } from "viem/chains";

export const createWalletClientInstance = async (provider: any) => {
  return createWalletClient({
    chain: electroneum,
    transport: custom(provider),
  });
};

export const createPublicClientInstance = () => {
  return createPublicClient({
    batch: {
      multicall: true, 
    },
    chain: electroneum,
    transport: http(),
  });
};
