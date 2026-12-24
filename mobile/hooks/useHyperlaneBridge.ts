import { useCallback, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import * as LocalAuthentication from "expo-local-authentication";
import { toHex, type Address, type Hex } from "viem";
import { createPublicClientInstance } from "@/config/config";
import { getActiveChain, getActiveNetwork } from "@/constants/chains";
import type { BridgeQuoteCardData } from "@/services/aiApi";
import { setSystemPromptActive } from "@/utils/appLockGuard";
import { devError, devLog, devWarn } from "@/utils/devLog";
import { extractHyperlaneMessageId } from "@/utils/hyperlaneLogs";

const FALLBACK_BRIDGE_GAS_LIMIT = 280_000n;

export interface BridgeExecutionResult {
  success: boolean;
  txHash?: string;
  messageId?: string | null;
  error?: string;
}

function toFriendlyBridgeError(rawMessage: string): string {
  const lower = rawMessage.toLowerCase();
  if (lower.includes("reject") || lower.includes("cancel") || lower.includes("denied")) {
    return "Bridge transaction was cancelled.";
  }
  if (lower.includes("biometric")) {
    return "Biometric verification is required to bridge.";
  }
  if (lower.includes("insufficient")) {
    return "Your wallet doesn't have enough balance to complete this bridge.";
  }
  if (
    lower.includes("network") ||
    lower.includes("fetch failed") ||
    lower.includes("timeout")
  ) {
    return "Network issue while submitting the bridge. Please try again.";
  }
  if (
    lower.includes("invalid_argument") ||
    lower.includes("eip-1559") ||
    lower.includes("revert") ||
    lower.includes("0x") ||
    rawMessage.length > 140
  ) {
    return "We couldn't submit this bridge right now. Please try again.";
  }
  return rawMessage || "We couldn't submit this bridge right now.";
}

async function confirmBridgeBiometrics(): Promise<boolean> {
  try {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const isEnrolled = await LocalAuthentication.isEnrolledAsync();
    if (!hasHardware || !isEnrolled) {
      return true;
    }

    setSystemPromptActive(true);
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: "Confirm cross-chain bridge",
      });
      return result.success;
    } finally {
      setSystemPromptActive(false);
    }
  } catch {
    return false;
  }
}

export function useHyperlaneBridge() {
  const queryClient = useQueryClient();
  const [isBridging, setIsBridging] = useState(false);
  const [txHash, setTxHash] = useState<string | null>(null);
  const [messageId, setMessageId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const executeOutboundBridge = useCallback(
    async (
      wallet: any,
      card: BridgeQuoteCardData
    ): Promise<BridgeExecutionResult> => {
      if (getActiveNetwork() !== "mainnet") {
        const msg = "Live Hyperlane bridging is available on Electroneum Mainnet.";
        setError(msg);
        return { success: false, error: msg };
      }

      const bridgeTx = card.transactions?.[0];
      if (!wallet || !bridgeTx) {
        const msg = "This bridge quote is missing execution details. Please request a fresh quote.";
        setError(msg);
        return { success: false, error: msg };
      }

      const recipientAddress = card.recipientAddress?.trim();
      if (!recipientAddress || !/^0x[a-fA-F0-9]{40}$/.test(recipientAddress)) {
        const msg =
          "Please provide an external 0x wallet or exchange address on the destination network.";
        setError(msg);
        return { success: false, error: msg };
      }

      if (
        wallet.address &&
        recipientAddress.toLowerCase() === wallet.address.toLowerCase()
      ) {
        const msg =
          "You cannot bridge to your Ascent wallet on another network because Ascent only supports Electroneum.";
        setError(msg);
        return { success: false, error: msg };
      }

      const approved = await confirmBridgeBiometrics();
      if (!approved) {
        const msg = "Biometric verification cancelled.";
        devWarn("Hyperlane", "Bridge biometric verification cancelled", {
          symbol: card.tokenSymbol,
          destinationChain: card.destinationChain,
        });
        setError(msg);
        return { success: false, error: msg };
      }

      setIsBridging(true);
      setError(null);

      try {
        const provider = await wallet.getProvider();
        const accounts = (await provider.request({
          method: "eth_requestAccounts",
        })) as string[];
        if (!accounts || accounts.length === 0) {
          throw new Error("No wallet account available.");
        }

        const fromAddress = accounts[0] as Address;
        if (recipientAddress.toLowerCase() === fromAddress.toLowerCase()) {
          const msg =
            "You cannot bridge to your Ascent wallet on another network because Ascent only supports Electroneum.";
          setError(msg);
          return { success: false, error: msg };
        }
        const activeChain = getActiveChain();
        const publicClient = createPublicClientInstance();
        const interchainValue = BigInt(bridgeTx.value || "0");

        const [pendingNonce, gasPrice, feesPerGas, nativeBalance, estimatedGas] =
          await Promise.all([
            publicClient.getTransactionCount({
              address: fromAddress,
              blockTag: "pending",
            }),
            publicClient.getGasPrice(),
            publicClient.estimateFeesPerGas().catch(() => null),
            publicClient.getBalance({ address: fromAddress }),
            publicClient
              .estimateGas({
                account: fromAddress,
                to: bridgeTx.to as Address,
                data: bridgeTx.data as Hex,
                value: interchainValue,
              })
              .catch(() => FALLBACK_BRIDGE_GAS_LIMIT),
          ]);

        const gasLimit = (estimatedGas * 120n) / 100n;
        const maxFeePerGas = (gasPrice * 115n) / 100n;
        const rawPriorityFee = feesPerGas?.maxPriorityFeePerGas ?? gasPrice;
        const maxPriorityFeePerGas =
          rawPriorityFee > maxFeePerGas ? maxFeePerGas : rawPriorityFee;

        const requiredNative = interchainValue + gasLimit * maxFeePerGas;
        if (nativeBalance < requiredNative) {
          const msg =
            "Insufficient network fee coverage to dispatch this cross-chain bridge right now.";
          devWarn("Hyperlane", "Insufficient native balance for bridge", {
            hasRequired: false,
            symbol: card.tokenSymbol,
            destinationChain: card.destinationChain,
          });
          setError(msg);
          return { success: false, error: msg };
        }

        const signedTx = (await provider.request({
          method: "eth_signTransaction",
          params: [
            {
              from: fromAddress,
              to: bridgeTx.to,
              type: "0x2",
              data: bridgeTx.data,
              value: toHex(interchainValue),
              nonce: toHex(pendingNonce),
              gas: toHex(gasLimit),
              maxFeePerGas: toHex(maxFeePerGas),
              maxPriorityFeePerGas: toHex(maxPriorityFeePerGas),
              chainId: toHex(activeChain.id),
            },
          ],
        })) as string;

        const submittedHash = await publicClient.sendRawTransaction({
          serializedTransaction: signedTx as Hex,
        });
        setTxHash(submittedHash);

        const receipt = await publicClient.waitForTransactionReceipt({
          hash: submittedHash,
        });
        const dispatchedId = extractHyperlaneMessageId(receipt.logs);
        setMessageId(dispatchedId);

        devLog("Hyperlane", "Outbound bridge dispatched", {
          symbol: card.tokenSymbol,
          destinationChain: card.destinationChain,
          txHash: submittedHash,
          messageId: dispatchedId,
        });

        void queryClient.invalidateQueries({ queryKey: ["tokenBalances"] });
        void queryClient.invalidateQueries({ queryKey: ["transactions"] });

        return {
          success: true,
          txHash: submittedHash,
          messageId: dispatchedId,
        };
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : "Bridge failed.";
        devError("Hyperlane", "Outbound bridge failed", {
          symbol: card.tokenSymbol,
          destinationChain: card.destinationChain,
          message,
        });
        const friendly = toFriendlyBridgeError(message);
        setError(friendly);
        return { success: false, error: friendly };
      } finally {
        setIsBridging(false);
      }
    },
    [queryClient]
  );

  return {
    isBridging,
    txHash,
    messageId,
    error,
    executeOutboundBridge,
  };
}
