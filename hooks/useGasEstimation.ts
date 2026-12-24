import { useState, useEffect, useCallback } from "react";
import { formatUnits, parseUnits, encodeFunctionData, Address } from "viem";
import { Token } from "@/types/interfaces";
import ERC20ABI from "@/constants/ERC20ABI.json";
import { DEFAULT_GAS_ESTIMATE } from "@/constants/blockchain";

export const useGasEstimation = (
  wallet: any,
  selectedToken: Token | null,
  recipientAddress: string,
  amount: string,
  walletAddress: `0x${string}` | undefined
) => {
  const [gasEstimate, setGasEstimate] = useState(DEFAULT_GAS_ESTIMATE);
  const [isEstimating, setIsEstimating] = useState(false);

  const estimateGas = useCallback(async (): Promise<string> => {
    if (!selectedToken || !recipientAddress || !amount || !walletAddress || !wallet) {
      return DEFAULT_GAS_ESTIMATE;
    }

    setIsEstimating(true);
    try {
      const provider = await wallet.getProvider();

      if (selectedToken.symbol === "ETN") {
        try {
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
          const gas = await provider.request({
            method: "eth_estimateGas",
            params: [
              {
                to: recipientAddress,
                value: `0x${parseUnits(amount, selectedToken.decimals).toString(16)}`,
              },
            ],
          });
          const gasPrice = await provider.request({ method: "eth_gasPrice" });
          return formatUnits(BigInt(gas) * BigInt(gasPrice), 18);
        }
      } else {
        const data = encodeFunctionData({
          abi: ERC20ABI,
          functionName: "transfer",
          args: [
            recipientAddress as Address,
            parseUnits(amount, selectedToken.decimals),
          ],
        });

        try {
          const gas = await provider.request({
            method: "eth_estimateGas",
            params: [
              {
                from: walletAddress,
                to: selectedToken.address,
                data,
              },
            ],
          });
          const gasPrice = await provider.request({ method: "eth_gasPrice" });
          return formatUnits(BigInt(gas) * BigInt(gasPrice), 18);
        } catch {
          const gas = await provider.request({
            method: "eth_estimateGas",
            params: [
              {
                to: selectedToken.address,
                data,
              },
            ],
          });
          const gasPrice = await provider.request({ method: "eth_gasPrice" });
          return formatUnits(BigInt(gas) * BigInt(gasPrice), 18);
        }
      }
    } catch (err) {
      console.error("Gas estimation error:", err);
      return DEFAULT_GAS_ESTIMATE;
    } finally {
      setIsEstimating(false);
    }
  }, [amount, recipientAddress, selectedToken, wallet, walletAddress]);

  useEffect(() => {
    if (!amount || !selectedToken || !recipientAddress) {
      return;
    }

    let cancelled = false;
    void (async () => {
      const estimate = await estimateGas();
      if (!cancelled) {
        setGasEstimate(estimate);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [amount, selectedToken, recipientAddress, estimateGas]);

  return { gasEstimate, isEstimating, estimateGas };
};
