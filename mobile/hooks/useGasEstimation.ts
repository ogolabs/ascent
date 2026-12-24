import { useState, useEffect, useCallback } from "react";
import { formatUnits, parseUnits } from "viem";
import { Token } from "@/types/interfaces";
import { DEFAULT_GAS_ESTIMATE } from "@/constants/blockchain";

export const useGasEstimation = (
  wallet: any,
  selectedToken: Token | null,
  recipientAddress: string,
  amount: string,
  walletAddress: `0x${string}` | undefined
) => {
  const [nativeGasEstimate, setNativeGasEstimate] = useState(
    DEFAULT_GAS_ESTIMATE
  );
  const [isEstimating, setIsEstimating] = useState(false);

  const isSponsored = Boolean(selectedToken && selectedToken.symbol !== "ETN");

  const estimateGas = useCallback(async (): Promise<string> => {
    if (!selectedToken || selectedToken.symbol !== "ETN") {
      return "0.00";
    }
    if (!recipientAddress || !amount || !walletAddress || !wallet) {
      return DEFAULT_GAS_ESTIMATE;
    }

    setIsEstimating(true);
    try {
      const provider = await wallet.getProvider();
      const gas = await provider.request({
        method: "eth_estimateGas",
        params: [
          {
            from: walletAddress,
            to: recipientAddress,
            value: `0x${parseUnits(amount, selectedToken.decimals).toString(16)}`,
          },
        ],
      });
      const gasPrice = await provider.request({ method: "eth_gasPrice" });
      return formatUnits(BigInt(gas) * BigInt(gasPrice), 18);
    } catch {
      return DEFAULT_GAS_ESTIMATE;
    } finally {
      setIsEstimating(false);
    }
  }, [amount, recipientAddress, selectedToken, wallet, walletAddress]);

  useEffect(() => {
    if (isSponsored || !amount || !selectedToken || !recipientAddress) {
      return;
    }

    let cancelled = false;
    void (async () => {
      const estimate = await estimateGas();
      if (!cancelled) {
        setNativeGasEstimate(estimate);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [amount, estimateGas, isSponsored, recipientAddress, selectedToken]);

  return {
    gasEstimate: isSponsored ? "0.00" : nativeGasEstimate,
    isEstimating: isSponsored ? false : isEstimating,
    isSponsored,
    estimateGas,
  };
};
