import { createPublicClient, http, custom, createWalletClient } from "viem";
import { electroneum } from "viem/chains";

export const createWalletClientInstance = (provider: any) => {
  return createWalletClient({
    chain: electroneum,
    transport: custom(provider),
  });
};

export const createPublicClientInstance = () => {
  return createPublicClient({
    chain: electroneum,
    transport: http(),
  });
};
