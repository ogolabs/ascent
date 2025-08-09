import { useQuery } from "@tanstack/react-query";
import { getTokenBalances } from "@/utils/tokenBalanceUtils";
import { TokenBalanceData, UseTokenBalancesOptions } from "@/types/interfaces";

export const useTokenBalances = (
  walletAddress: `0x${string}` | undefined,
  options: UseTokenBalancesOptions = {}
) => {
  const {
    enabled = true,
    staleTime = 30000, // 30 seconds
    refetchInterval = 900000, // 15 minutes
  } = options;

  return useQuery<TokenBalanceData, Error>({
    queryKey: ["tokenBalances", walletAddress],
    queryFn: () => getTokenBalances(walletAddress),
    enabled: !!walletAddress && enabled,
    staleTime,
    refetchInterval,
  });
};