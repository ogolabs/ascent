import { formatUnits } from "viem";
import axios from "axios";
import { createPublicClientInstance } from "@/config/config";
import ERC20ABI from "@/constants/ERC20ABI.json";
import { tokenDetails } from "@/constants/tokens";
import {
  Token,
  TokenBalanceData,
  CoinMarketCapResponse,
} from "@/types/interfaces";

const publicClient = createPublicClientInstance();

/**
 * Map token symbols for API calls - remove 'e' prefix for eUSDC and eUSDT
 */
export const getApiSymbol = (symbol: string): string => {
  if (symbol === 'eUSDC') return 'USDC';
  if (symbol === 'eUSDT') return 'USDT';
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

  // Get ETN balance
  const etnBalance = await publicClient.getBalance({
    address: walletAddress,
  });

  // Get ERC20 token balances
  const erc20Balances = await Promise.all(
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
  ) as bigint[];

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
    } else {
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
    }
  });
};

/**
 * Fetch token prices from CoinMarketCap API
 */
export const fetchTokenPrices = async (): Promise<CoinMarketCapResponse> => {
  const apiSymbols = tokenDetails
    .map((token) => getApiSymbol(token.symbol))
    .join(",");

  const response = await axios.get<CoinMarketCapResponse>(
    "https://pro-api.coinmarketcap.com/v2/cryptocurrency/quotes/latest",
    {
      params: {
        symbol: apiSymbols,
        convert: "USD",
      },
      headers: {
        "X-CMC_PRO_API_KEY": process.env.EXPO_PUBLIC_COINMARKETCAP_API,
        Accept: "application/json",
        "Accept-Encoding": "deflate, gzip",
      },
    }
  );

  if (!response.data || !response.data.data) {
    throw new Error("Invalid CoinMarketCap API response");
  }

  return response.data;
};

/**
 * Add USD values to tokens based on price data
 */
export const addTokenPrices = (
  tokens: Token[],
  priceData: CoinMarketCapResponse
): Token[] => {
  return tokens.map((token) => {
    const apiSymbol = getApiSymbol(token.symbol);
    const tokenData = priceData.data[apiSymbol.toUpperCase()];

    if (!tokenData || !tokenData[0] || !tokenData[0].quote?.USD) {
      console.warn(
        `No price data available for ${token.symbol} (API symbol: ${apiSymbol})`
      );
      return {
        ...token,
        usdAmount: 0,
        value: "$0.00",
        amount: `${parseFloat(token.balance || "0").toFixed(2)} ${
          token.symbol
        }`,
      };
    }

    const tokenPrice = tokenData[0].quote.USD.price || 0;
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
    // Fetch raw balances and prices in parallel
    const [{ etnBalance, erc20Balances }, priceData] = await Promise.all([
      fetchRawTokenBalances(walletAddress),
      fetchTokenPrices(),
    ]);

    // Format tokens with balances
    const tokensData = formatTokenBalances(etnBalance, erc20Balances);

    // Add USD prices
    const tokensWithPrices = addTokenPrices(tokensData, priceData);

    // Calculate total balance
    const totalBalance = calculateTotalBalance(tokensWithPrices);

    return {
      tokens: tokensWithPrices,
      totalBalance,
    };
  } catch (error: any) {
    console.error(
      "Token balance fetch error:",
      error.response?.data || error.message
    );
    throw error;
  }
};