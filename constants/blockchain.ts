import { electroneum } from "viem/chains";

export const ELECTRONEUM_CHAIN_ID = electroneum.id;
export const ELECTRONEUM_EXPLORER = "https://blockexplorer.electroneum.com/tx/";
export const DEFAULT_GAS_ESTIMATE = "0.002";
export const GAS_BUFFER_PERCENTAGE = 1.2; // 20% buffer for gas estimation