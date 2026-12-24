import { formatUnits } from "viem";
import { createPublicClientInstance } from "@/config/config";
import ERC20ABI from "@/constants/ERC20ABI.json";
import { tokenDetails } from "@/constants/tokens";
import { getOpenfortConfig } from "@/services/openfortConfig";
import {
  Token,
  TokenBalanceData,
  PriceOracleResponse,
} from "@/types/interfaces";
import { devError, devWarn } from "@/utils/devLog";

const publicClient = createPublicClientInstance();

/**
 * Map wrapped/legacy/testnet token symbols to canonical price oracle symbols.
 */
export const getApiSymbol = (symbol: string): string => {
  if (symbol === "eUSDC" || symbol === "tUSDC") return "USDC";
  if (symbol === "eUSDT" || symbol === "tUSDT") return "USDT";
  return symbol;
};

/**
 * Fetch raw token balances from blockchain
 */
export const fetchRawTokenBalances = async (
  walletAddress: `0x${string}`
): Promise<{ etnBalance: bigint; erc20Balances: bigint[] }> => {
  if (!walletAddress) {
    throw new Error("No wallet address available");
  }

  // Only query native ETN balance if ETN is shown in the token list
  const hasNativeToken = tokenDetails.some((token) => token.symbol === "ETN");
  const etnBalance = hasNativeToken
    ? await publicClient.getBalance({ address: walletAddress })
    : 0n;

  // Get ERC20 token balances
  const erc20Balances = (await Promise.all(
    tokenDetails
      .filter(
        (token): token is Token & { address: `0x${string}` } =>
          !!token.address
      )
      .map(async (token) => {
        try {
          const balance = await publicClient.readContract({
            address: token.address,
            abi: ERC20ABI,
            functionName: "balanceOf",
            args: [walletAddress],
          });
          return balance;
        } catch (error) {
          console.error(
            `Error fetching balance for ${token.symbol}:`,
            error
          );
          return 0n;
        }
      })
  )) as bigint[];

  return { etnBalance, erc20Balances };
};

/**
 * Format raw balances into token objects
 */
export const formatTokenBalances = (
  etnBalance: bigint,
  erc20Balances: bigint[]
): Token[] => {
  return tokenDetails.map((token, index) => {
    if (token.symbol === "ETN") {
      return {
        ...token,
        balance: formatUnits(etnBalance, token.decimals),
      };
    }

    const erc20Index = tokenDetails
      .slice(0, index)
      .filter((t) => t.address).length;
    return {
      ...token,
      balance: formatUnits(
        typeof erc20Balances[erc20Index] === "bigint"
          ? erc20Balances[erc20Index]
          : 0n,
        token.decimals
      ),
    };
  });
};

const FALLBACK_PRICES: PriceOracleResponse = {
  prices: { ETN: 0, USDC: 1, USDT: 1 },
  updatedAt: new Date(0).toISOString(),
  source: "fallback",
};

/**
 * Fetch cached USD prices from Ascent NestJS PriceOracleModule (GET /prices).
 */
export const fetchTokenPrices = async (): Promise<PriceOracleResponse> => {
  const apiUrl = getOpenfortConfig().apiUrl;
  if (!apiUrl) {
    return FALLBACK_PRICES;
  }

  try {
    const response = await fetch(`${apiUrl}/prices`, {
      headers: { Accept: "application/json" },
    });
    if (!response.ok) {
      devWarn("Prices", "GET /prices returned non-OK status", {
        status: response.status,
      });
      return FALLBACK_PRICES;
    }
    const data = (await response.json()) as Partial<PriceOracleResponse>;
    if (!data?.prices || typeof data.prices !== "object") {
      return FALLBACK_PRICES;
    }
    return {
      prices: data.prices,
      updatedAt: data.updatedAt ?? new Date().toISOString(),
      source: data.source ?? "cache",
    };
  } catch (err) {
    devError("Prices", "GET /prices network error", {
      message: err instanceof Error ? err.message : "Unknown error",
    });
    return FALLBACK_PRICES;
  }
};

/**
 * Add USD values to tokens based on PriceOracleResponse data
 */
export const addTokenPrices = (
  tokens: Token[],
  priceData: PriceOracleResponse
): Token[] => {
  return tokens.map((token) => {
    const apiSymbol = getApiSymbol(token.symbol).toUpperCase();
    const tokenPrice = priceData.prices[apiSymbol];

    if (typeof tokenPrice !== "number") {
      return {
        ...token,
        usdAmount: 0,
        value: "$0.00",
        amount: `${parseFloat(token.balance || "0").toFixed(2)} ${
          token.symbol
        }`,
      };
    }

    const tokenValue = tokenPrice * parseFloat(token.balance || "0");

    return {
      ...token,
      usdAmount: tokenValue,
      value: `$${tokenValue.toFixed(2)}`,
      amount: `${parseFloat(token.balance || "0").toFixed(2)} ${
        token.symbol
      }`,
    };
  });
};

/**
 * Calculate total balance from tokens with USD values
 */
export const calculateTotalBalance = (tokens: Token[]): number => {
  return tokens.reduce((sum, token) => sum + (token.usdAmount || 0), 0);
};

/**
 * Main function to get complete token balance data
 */
export const getTokenBalances = async (
  walletAddress: `0x${string}` | undefined
): Promise<TokenBalanceData> => {
  if (!walletAddress) {
    throw new Error("No wallet address available");
  }

  try {
    const [{ etnBalance, erc20Balances }, priceData] = await Promise.all([
      fetchRawTokenBalances(walletAddress),
      fetchTokenPrices(),
    ]);

    const tokensData = formatTokenBalances(etnBalance, erc20Balances);
    const tokensWithPrices = addTokenPrices(tokensData, priceData);
    const totalBalance = calculateTotalBalance(tokensWithPrices);

    return {
      tokens: tokensWithPrices,
      totalBalance,
    };
  } catch (error: unknown) {
    console.error(
      "Token balance fetch error:",
      error instanceof Error ? error.message : String(error)
    );
    throw error;
  }
};
