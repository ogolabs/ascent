import { getActiveNetwork, type NetworkEnv } from "@/constants/chains";
import { Token } from "@/types/interfaces";
import tokenIcons from "./tokenIcons";

export const HYPERLANE_USDC_MAINNET =
  "0x3187deAd7A2Bd6770F5Fe81495D1B715926AAe6e" as `0x${string}`;
export const HYPERLANE_USDT_MAINNET =
  "0x48E722f1458b253c2FB0E573F939318D7Dbd54e7" as `0x${string}`;

export const LEGACY_EUSDC_MAINNET =
  "0x74d64C56926E3D758404600B4B6f3954F4216e51" as `0x${string}`;
export const LEGACY_EUSDT_MAINNET =
  "0xD70B4b2e14cBA41fE011ea0c7021B6E64d960d87" as `0x${string}`;

const ETN_TOKEN: Token = {
  symbol: "ETN",
  name: "Electroneum",
  decimals: 18,
  address: null,
  icon: tokenIcons.ETN,
  value: "",
  amount: "",
};

export const MAINNET_TOKENS: Token[] = [
  ETN_TOKEN,
  {
    symbol: "USDC",
    name: "USD Coin (Hyperlane)",
    decimals: 6,
    address: HYPERLANE_USDC_MAINNET,
    icon: tokenIcons.USDC,
    value: "",
    amount: "",
    isHyperlane: true,
    hyperlaneDomains: ["ethereum", "base", "avalanche"],
  },
  {
    symbol: "USDT",
    name: "Tether USD (Hyperlane)",
    decimals: 6,
    address: HYPERLANE_USDT_MAINNET,
    icon: tokenIcons.USDT,
    value: "",
    amount: "",
    isHyperlane: true,
    hyperlaneDomains: ["ethereum"],
  },
  {
    symbol: "eUSDC",
    name: "Legacy Wrapped USDC",
    decimals: 6,
    address: LEGACY_EUSDC_MAINNET,
    icon: tokenIcons.USDC,
    value: "",
    amount: "",
    isLegacy: true,
  },
  {
    symbol: "eUSDT",
    name: "Legacy Wrapped USDT",
    decimals: 6,
    address: LEGACY_EUSDT_MAINNET,
    icon: tokenIcons.USDT,
    value: "",
    amount: "",
    isLegacy: true,
  },
];

function isAddress(value: string | undefined): value is `0x${string}` {
  return typeof value === "string" && /^0x[a-fA-F0-9]{40}$/.test(value.trim());
}

export function getTokensForNetwork(
  network: NetworkEnv = getActiveNetwork(),
  testnetOverrides?: { usdcAddress?: string; usdtAddress?: string }
): Token[] {
  if (network === "mainnet") {
    return MAINNET_TOKENS;
  }

  const tokens: Token[] = [ETN_TOKEN];
  const usdcAddr =
    testnetOverrides?.usdcAddress ?? process.env.EXPO_PUBLIC_TESTNET_USDC_ADDRESS;
  const usdtAddr =
    testnetOverrides?.usdtAddress ?? process.env.EXPO_PUBLIC_TESTNET_USDT_ADDRESS;

  if (isAddress(usdcAddr)) {
    tokens.push({
      symbol: "tUSDC",
      name: "Test USD Coin",
      decimals: 6,
      address: usdcAddr.trim() as `0x${string}`,
      icon: tokenIcons.USDC,
      value: "",
      amount: "",
    });
  }
  if (isAddress(usdtAddr)) {
    tokens.push({
      symbol: "tUSDT",
      name: "Test Tether USD",
      decimals: 6,
      address: usdtAddr.trim() as `0x${string}`,
      icon: tokenIcons.USDT,
      value: "",
      amount: "",
    });
  }

  return tokens;
}

export const tokenDetails: Token[] = getTokensForNetwork();
