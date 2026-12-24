import { encodeFunctionData, pad, parseAbi, type Address, type Hex } from "viem";

export const ELECTRONEUM_HYPERLANE_CORE = {
  domainId: 52014,
  mailbox: "0x3a464f746D23Ab22155710f44dB16dcA53e0775E" as Address,
  interchainGasPaymaster: "0x1A41a365A693b6A7aED1a46316097d290f569F22" as Address,
  storageGasOracle: "0xcDD89f19b2d00DCB9510BB3fBd5eCeCa761fe5Ab" as Address,
  interchainAccountRouterV3: "0x031a42ee1eca5Cb3a5E2aB8CF93c1199413F1689" as Address,
} as const;

export interface RemoteWarpConnection {
  chainName: string;
  domainId: number;
  routerAddress: Address;
  collateralAddress: Address;
}

export interface WarpRouteDefinition {
  routeKey: string;
  symbol: string;
  name: string;
  decimals: number;
  electroneumRouter: Address;
  standard: "EvmHypSynthetic" | "EvmHypCollateral";
  category: "stablecoin" | "gold" | "regional_fiat";
  enabled: boolean;
  connections: RemoteWarpConnection[];
}

export const VERIFIED_HYPERLANE_ROUTES: WarpRouteDefinition[] = [
  {
    routeKey: "USDC-electroneum",
    symbol: "USDC",
    name: "USD Coin",
    decimals: 6,
    electroneumRouter: "0x3187deAd7A2Bd6770F5Fe81495D1B715926AAe6e",
    standard: "EvmHypSynthetic",
    category: "stablecoin",
    enabled: true,
    connections: [
      {
        chainName: "ethereum",
        domainId: 1,
        routerAddress: "0xFC2944e9F1d57Ce82aeD05922887DD660404e50B",
        collateralAddress: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
      },
      {
        chainName: "base",
        domainId: 8453,
        routerAddress: "0xaaDF9558Cf103d394B22b18Ffbaa0D1c0778Ccfa",
        collateralAddress: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
      },
      {
        chainName: "avalanche",
        domainId: 43114,
        routerAddress: "0x3187deAd7A2Bd6770F5Fe81495D1B715926AAe6e",
        collateralAddress: "0xB97EF9Ef8734C71904D8002F8b6Bc66Dd9c48a6E",
      },
    ],
  },
  {
    routeKey: "USDT-electroneum",
    symbol: "USDT",
    name: "Tether USD",
    decimals: 6,
    electroneumRouter: "0x48E722f1458b253c2FB0E573F939318D7Dbd54e7",
    standard: "EvmHypSynthetic",
    category: "stablecoin",
    enabled: true,
    connections: [
      {
        chainName: "ethereum",
        domainId: 1,
        routerAddress: "0x97B80b1d89d10E5d2c9396B0ea0BA2dAf917Dc96",
        collateralAddress: "0xdac17f958d2ee523a2206206994597c13d831ec7",
      },
    ],
  },
];

export const HYPERLANE_WARP_ROUTER_ABI = parseAbi([
  "function transferRemote(uint32 _destination, bytes32 _recipient, uint256 _amountOrId) payable returns (bytes32 messageId)",
  "function quoteGasPayment(uint32 _destinationDomain) view returns (uint256)",
]);

export const HYPERLANE_MAILBOX_ABI = parseAbi([
  "function delivered(bytes32 messageId) view returns (bool)",
]);

export const HYPERLANE_ICA_ROUTER_V3_ABI = parseAbi([
  "function getRemoteInterchainAccount(uint32 _destination, address _owner) view returns (address)",
  "function callRemote(uint32 _destination, (bytes32 to, uint256 value, bytes data)[] _calls) payable returns (bytes32)",
]);

const ERC20_APPROVE_ABI = parseAbi([
  "function approve(address spender, uint256 amount) returns (bool)",
]);

export function addressToBytes32(address: Address): Hex {
  return pad(address, { size: 32 });
}

export function encodeTransferRemoteData(
  destinationDomain: number,
  recipientAddress: Address,
  amountBaseUnits: bigint
): Hex {
  return encodeFunctionData({
    abi: HYPERLANE_WARP_ROUTER_ABI,
    functionName: "transferRemote",
    args: [destinationDomain, addressToBytes32(recipientAddress), amountBaseUnits],
  });
}

export function encodeErc20ApproveData(
  spender: Address,
  amountBaseUnits: bigint
): Hex {
  return encodeFunctionData({
    abi: ERC20_APPROVE_ABI,
    functionName: "approve",
    args: [spender, amountBaseUnits],
  });
}

export interface IcaCallItem {
  to: Address;
  value: bigint;
  data: Hex;
}

export function encodeIcaCallRemoteData(
  destinationDomain: number,
  calls: IcaCallItem[]
): Hex {
  return encodeFunctionData({
    abi: HYPERLANE_ICA_ROUTER_V3_ABI,
    functionName: "callRemote",
    args: [
      destinationDomain,
      calls.map((call) => ({
        to: addressToBytes32(call.to),
        value: call.value,
        data: call.data,
      })),
    ],
  });
}
