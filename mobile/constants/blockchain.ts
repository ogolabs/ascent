import { getActiveChain } from "@/constants/chains";

const activeChain = getActiveChain();

export const ELECTRONEUM_CHAIN_ID = activeChain.id;
export const ELECTRONEUM_EXPLORER = `${activeChain.blockExplorers?.default.url ?? "https://blockexplorer.electroneum.com"}/tx/`;
export const DEFAULT_GAS_ESTIMATE = "0.002";
export const GAS_BUFFER_PERCENTAGE = 1.2; // 20% buffer for gas estimation
