import { useQuery } from "@tanstack/react-query";
import { formatUnits } from "viem";
import { tokenDetails } from "@/constants/tokens";
import { createPublicClientInstance } from "@/config/config";
import ERC20ABI from "@/constants/ERC20ABI.json";
import { Token } from "@/types/interfaces";

const publicClient = createPublicClientInstance();

export const useTokenBalances = (walletAddress: `0x${string}` | undefined, enabled: boolean = true) => {
  const getTokenBalances = async () => {
    if (!walletAddress) {
      throw new Error("No wallet address available");
    }

    try {
      const etnBalance = await publicClient.getBalance({
        address: walletAddress,
      });

      const erc20Balances = await Promise.all(
        tokenDetails
          .filter((token): token is Token & { address: `0x${string}` } => !!token.address)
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
              console.error(`Error fetching balance for ${token.symbol}:`, error);
              return 0n;
            }
          })
      );

      const tokensData: Token[] = tokenDetails.map((token, index) => {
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

      // Add USD values (simplified for this example)
      const tokensWithPrices: Token[] = tokensData.map(token => {
        const balance = token.balance ?? "0";
        const parsedBalance = parseFloat(balance || "0");
        const usdAmount = parsedBalance * 0.1; // Example conversion rate
        return {
          ...token,
          usdAmount,
          value: `$${usdAmount.toFixed(2)}`,
        };
      });

      const totalBalance = tokensWithPrices.reduce(
        (sum, token) => sum + (token.usdAmount || 0),
        0
      );

      return {
        tokens: tokensWithPrices,
        totalBalance,
      };
    } catch (error) {
      console.error("Error fetching token balances:", error);
      throw error;
    }
  };

  return useQuery({
    queryKey: ["tokenBalances", walletAddress],
    queryFn: getTokenBalances,
    enabled: !!walletAddress && enabled,
    staleTime: 30000,
  });
};