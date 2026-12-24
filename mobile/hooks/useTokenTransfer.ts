import { useCallback, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as LocalAuthentication from "expo-local-authentication";
import { encodeFunctionData, parseUnits, toHex, type Address } from "viem";
import { createPublicClientInstance } from "@/config/config";
import { getActiveChain } from "@/constants/chains";
import ERC20ABI from "@/constants/ERC20ABI.json";
import { useAuth } from "@/contexts/AuthContext";
import {
  broadcastSignedPair,
  fetchFeeConfig,
  requestGasSponsorship,
  type UserProfileData,
} from "@/services/walletApi";
import type { FeeBreakdown, Token, TransferResult } from "@/types/interfaces";
import { setSystemPromptActive } from "@/utils/appLockGuard";
import { devError, devLog, devWarn } from "@/utils/devLog";
import {
  DEFAULT_FEE_CONFIG,
  computeStablecoinFee,
  type FeeConfigData,
} from "@/utils/feeCalculator";

const NATIVE_TRANSFER_GAS_LIMIT = 25_000n;
const ERC20_TRANSFER_GAS_LIMIT = 70_000n;

function toFriendlyTransferError(rawMessage: string): string {
  const lower = rawMessage.toLowerCase();
  if (lower.includes("reject") || lower.includes("cancel") || lower.includes("denied")) {
    return "Transfer was cancelled.";
  }
  if (lower.includes("biometric")) {
    return "Biometric verification is required to send.";
  }
  if (lower.includes("insufficient")) {
    return "Insufficient balance to complete this transfer.";
  }
  if (lower.includes("rate limit") || lower.includes("429") || lower.includes("too many")) {
    return "Too many requests right now. Please wait a moment and try again.";
  }
  if (
    lower.includes("network") ||
    lower.includes("fetch failed") ||
    lower.includes("connectexception") ||
    lower.includes("timeout") ||
    lower.includes("econnrefused")
  ) {
    return "We couldn't reach Ascent servers. Please check your connection and try again.";
  }
  if (
    lower.includes("treasury") ||
    lower.includes("not configured") ||
    lower.includes("temporarily paused") ||
    lower.includes("503")
  ) {
    return "Transfers are temporarily unavailable. Please try again shortly.";
  }
  if (
    lower.includes("invalid_argument") ||
    lower.includes("eip-1559") ||
    lower.includes("maxfeepergas") ||
    lower.includes("nonce") ||
    lower.includes("revert") ||
    lower.includes("gas") ||
    lower.includes("0x") ||
    rawMessage.includes("{") ||
    rawMessage.length > 140
  ) {
    return "We couldn't complete your transfer right now. Please try again.";
  }
  return rawMessage || "We couldn't complete your transfer right now. Please try again.";
}

function buildIntentId(): string {
  return `ascent-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}

async function confirmBiometricsIfAvailable(): Promise<boolean> {
  try {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const isEnrolled = await LocalAuthentication.isEnrolledAsync();
    if (!hasHardware || !isEnrolled) {
      return true;
    }

    setSystemPromptActive(true);
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: "Confirm Ascent transfer",
      });
      return result.success;
    } finally {
      setSystemPromptActive(false);
    }
  } catch {
    return false;
  }
}

export const useTokenTransfer = () => {
  const { getAccessToken } = useAuth();
  const queryClient = useQueryClient();

  const [isSending, setIsSending] = useState(false);
  const [txHash, setTxHash] = useState<string | null>(null);
  const [serviceFeeHash, setServiceFeeHash] = useState<string | null>(null);
  const [lastFeeBreakdown, setLastFeeBreakdown] = useState<FeeBreakdown | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);

  const { data: feeConfig = DEFAULT_FEE_CONFIG } = useQuery<FeeConfigData>({
    queryKey: ["feeConfig"],
    queryFn: fetchFeeConfig,
    staleTime: 60_000,
    placeholderData: DEFAULT_FEE_CONFIG,
  });

  const getFeeBreakdown = useCallback(
    (
      selectedToken: Token | null,
      amount: string,
      gasEstimate: string,
      feeInclusive = false
    ): FeeBreakdown => {
      if (!selectedToken) {
        return {
          networkFee: "0.00",
          serviceFee: "0.00",
          totalFee: "0.00",
          platformAddress: feeConfig.treasuryAddress || "",
          isSponsoredGas: true,
          feeInclusive,
          isCapped: false,
          recipientReceives: "0.00",
          totalUserDebit: "0.00",
          feeBps: feeConfig.feeBps,
        };
      }

      if (selectedToken.symbol === "ETN") {
        const cleanAmount = amount.trim() || "0";
        const netFee = gasEstimate || "0.002";
        const totalDebit = (
          parseFloat(cleanAmount) + parseFloat(netFee)
        ).toFixed(6);
        return {
          networkFee: netFee,
          serviceFee: "0",
          totalFee: netFee,
          platformAddress: "",
          isSponsoredGas: false,
          feeInclusive: false,
          isCapped: false,
          recipientReceives: cleanAmount,
          totalUserDebit: totalDebit,
          feeBps: 0,
        };
      }

      try {
        const computed = computeStablecoinFee({
          amountInput: amount,
          tokenDecimals: selectedToken.decimals,
          feeConfig,
          feeInclusive,
        });

        return {
          networkFee: "0.00",
          serviceFee: computed.serviceFeeFormatted,
          totalFee: computed.serviceFeeFormatted,
          platformAddress: feeConfig.treasuryAddress || "",
          isSponsoredGas: true,
          feeInclusive: computed.feeInclusive,
          isCapped: computed.isCapped,
          recipientReceives: computed.recipientReceivesFormatted,
          totalUserDebit: computed.totalUserDebitFormatted,
          feeBps: computed.feeBps,
        };
      } catch {
        return {
          networkFee: "0.00",
          serviceFee: "0.00",
          totalFee: "0.00",
          platformAddress: feeConfig.treasuryAddress || "",
          isSponsoredGas: true,
          feeInclusive,
          isCapped: false,
          recipientReceives: amount || "0.00",
          totalUserDebit: amount || "0.00",
          feeBps: feeConfig.feeBps,
        };
      }
    },
    [feeConfig]
  );

  const validateTransaction = useCallback(
    (
      wallet: any,
      selectedToken: Token | null,
      recipientAddress: string,
      amount: string,
      userBalance?: string,
      feeInclusive = false
    ): { isValid: boolean; error?: string } => {
      if (!selectedToken || !recipientAddress || !amount || !wallet) {
        return { isValid: false, error: "Missing required fields." };
      }
      if (!/^0x[a-fA-F0-9]{40}$/.test(recipientAddress)) {
        return { isValid: false, error: "Invalid recipient address." };
      }

      if (selectedToken.symbol === "ETN") {
        const num = parseFloat(amount);
        if (Number.isNaN(num) || num <= 0) {
          return { isValid: false, error: "Enter a valid positive amount." };
        }
        if (userBalance !== undefined && num > parseFloat(userBalance || "0")) {
          return { isValid: false, error: "Insufficient ETN balance." };
        }
        return { isValid: true };
      }

      if (!selectedToken.address) {
        return { isValid: false, error: "Selected token contract is missing." };
      }

      try {
        const computed = computeStablecoinFee({
          amountInput: amount,
          tokenDecimals: selectedToken.decimals,
          feeConfig,
          feeInclusive,
        });
        if (userBalance !== undefined && userBalance.trim() !== "") {
          const balBase = parseUnits(userBalance.trim(), selectedToken.decimals);
          if (balBase < computed.totalUserDebitBaseUnits) {
            return {
              isValid: false,
              error: feeInclusive
                ? "Insufficient balance for this transfer."
                : "Insufficient balance including Service Fee. Try Fee Inclusive mode.",
            };
          }
        }
        return { isValid: true };
      } catch (err) {
        return {
          isValid: false,
          error:
            err instanceof Error ? err.message : "Invalid transfer amount.",
        };
      }
    },
    [feeConfig]
  );

  const sendTransaction = useCallback(
    async (
      wallet: any,
      selectedToken: Token,
      recipientAddress: string,
      amount: string,
      gasEstimate: string,
      userBalance?: string,
      feeInclusive = false
    ): Promise<TransferResult> => {
      const validation = validateTransaction(
        wallet,
        selectedToken,
        recipientAddress,
        amount,
        userBalance,
        feeInclusive
      );
      if (!validation.isValid) {
        const msg = validation.error || "Validation failed.";
        devWarn("Transfer", "Transfer validation failed", {
          symbol: selectedToken?.symbol,
          reason: msg,
        });
        setError(msg);
        return { success: false, error: msg };
      }

      if (selectedToken.symbol !== "ETN" && wallet?.address) {
        const cachedProfile = queryClient.getQueryData<UserProfileData | null>([
          "userProfile",
          wallet.address,
        ]);
        const perTxLimit = cachedProfile?.spendingLimits?.perTxUsd;
        if (typeof perTxLimit === "number" && perTxLimit > 0) {
          const computedCheck = computeStablecoinFee({
            amountInput: amount,
            tokenDecimals: selectedToken.decimals,
            feeConfig,
            feeInclusive,
          });
          const debitUsd = Number(computedCheck.totalUserDebitFormatted);
          if (Number.isFinite(debitUsd) && debitUsd > perTxLimit) {
            const msg = `This transfer exceeds your per-transfer limit of $${perTxLimit.toFixed(2)}. Update your limit in Settings to continue.`;
            setError(msg);
            return { success: false, error: msg };
          }
        }
      }

      const approved = await confirmBiometricsIfAvailable();
      if (!approved) {
        const msg = "Biometric verification cancelled.";
        devWarn("Transfer", "Biometric verification cancelled", {
          symbol: selectedToken.symbol,
        });
        setError(msg);
        return { success: false, error: msg };
      }

      setIsSending(true);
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
        const activeChain = getActiveChain();

        devLog("Transfer", "Initiating transfer", {
          symbol: selectedToken.symbol,
          chainId: activeChain.id,
          feeInclusive,
        });

        // Native ETN transfer: single standard send
        if (selectedToken.symbol === "ETN") {
          const amountWei = parseUnits(amount, selectedToken.decimals);
          const hash = (await provider.request({
            method: "eth_sendTransaction",
            params: [
              {
                from: fromAddress,
                to: recipientAddress,
                value: toHex(amountWei),
                gas: toHex(NATIVE_TRANSFER_GAS_LIMIT),
              },
            ],
          })) as string;

          const breakdown = getFeeBreakdown(
            selectedToken,
            amount,
            gasEstimate,
            false
          );
          devLog("Transfer", "Native ETN transfer submitted", {
            chainId: activeChain.id,
            txHash: hash,
            networkFee: breakdown.networkFee,
          });
          setLastFeeBreakdown(breakdown);
          setTxHash(hash);
          void queryClient.invalidateQueries({ queryKey: ["tokenBalances"] });
          void queryClient.invalidateQueries({ queryKey: ["transactions"] });
          return { success: true, txHash: hash };
        }

        // Stablecoin gasless flow: sponsorGas drip -> sign (nonce N, N+1) -> broadcast-pair
        const tokenAddress = selectedToken.address as Address;
        if (!feeConfig.treasuryAddress) {
          throw new Error(
            "Treasury address is not configured on the backend yet."
          );
        }

        const computed = computeStablecoinFee({
          amountInput: amount,
          tokenDecimals: selectedToken.decimals,
          feeConfig,
          feeInclusive,
        });
        devLog("Transfer", "Computed stablecoin fee breakdown", {
          symbol: selectedToken.symbol,
          chainId: activeChain.id,
          feeInclusive: computed.feeInclusive,
          isCapped: computed.isCapped,
          serviceFee: computed.serviceFeeFormatted,
          recipientReceives: computed.recipientReceivesFormatted,
          totalUserDebit: computed.totalUserDebitFormatted,
        });
        const accessToken = await getAccessToken();
        const intentId = buildIntentId();

        // Step 1: Ask AscentGasVault relayer to drip exact ETN gas (never checks user ETN balance)
        const sponsorship = await requestGasSponsorship(accessToken, {
          intentId,
          userWallet: fromAddress,
          tokenAddress,
          amountBaseUnits: computed.amountBaseUnits.toString(),
          feeInclusive,
        });
        devLog("Transfer", "Gas sponsorship response", {
          intentId: sponsorship.intentId,
          duplicate: sponsorship.duplicate,
          status: sponsorship.status,
          txHash: sponsorship.txHash,
          gasDripWei: sponsorship.gasDripWei,
          availableGasWei: sponsorship.availableGasWei ?? null,
        });

        // Step 2: Sign direct ERC-20 transfer pair locally in memory
        const publicClient = createPublicClientInstance();
        const [pendingNonce, gasPrice, feesPerGas] = await Promise.all([
          publicClient.getTransactionCount({
            address: fromAddress,
            blockTag: "pending",
          }),
          publicClient.getGasPrice(),
          publicClient.estimateFeesPerGas().catch(() => null),
        ]);
        const bufferedGasPrice = (gasPrice * 115n) / 100n;
        const gasBudgetWei = BigInt(
          sponsorship.availableGasWei ??
            sponsorship.requiredGasWei ??
            sponsorship.gasDripWei
        );
        const maxAffordableGasPrice =
          gasBudgetWei > 0n
            ? gasBudgetWei / (ERC20_TRANSFER_GAS_LIMIT * 2n)
            : 0n;
        const txGasPrice =
          maxAffordableGasPrice > 0n && bufferedGasPrice > maxAffordableGasPrice
            ? maxAffordableGasPrice
            : bufferedGasPrice;
        const rawPriorityFee = feesPerGas?.maxPriorityFeePerGas ?? gasPrice;
        const txPriorityFee =
          rawPriorityFee > txGasPrice ? txGasPrice : rawPriorityFee;

        const principalData = encodeFunctionData({
          abi: ERC20ABI,
          functionName: "transfer",
          args: [
            recipientAddress as Address,
            computed.recipientReceivesBaseUnits,
          ],
        });

        const feeData = encodeFunctionData({
          abi: ERC20ABI,
          functionName: "transfer",
          args: [
            feeConfig.treasuryAddress as Address,
            computed.serviceFeeBaseUnits,
          ],
        });

        const principalSignedTx = (await provider.request({
          method: "eth_signTransaction",
          params: [
            {
              from: fromAddress,
              to: tokenAddress,
              type: "0x2",
              data: principalData,
              value: "0x0",
              nonce: toHex(pendingNonce),
              gas: toHex(ERC20_TRANSFER_GAS_LIMIT),
              maxFeePerGas: toHex(txGasPrice),
              maxPriorityFeePerGas: toHex(txPriorityFee),
              chainId: toHex(activeChain.id),
            },
          ],
        })) as string;

        const feeSignedTx = (await provider.request({
          method: "eth_signTransaction",
          params: [
            {
              from: fromAddress,
              to: tokenAddress,
              type: "0x2",
              data: feeData,
              value: "0x0",
              nonce: toHex(pendingNonce + 1),
              gas: toHex(ERC20_TRANSFER_GAS_LIMIT),
              maxFeePerGas: toHex(txGasPrice),
              maxPriorityFeePerGas: toHex(txPriorityFee),
              chainId: toHex(activeChain.id),
            },
          ],
        })) as string;

        // Step 3: Broadcast both signed transactions back-to-back via NestJS
        const { principalTxHash, feeTxHash } = await broadcastSignedPair(
          accessToken,
          { principalSignedTx, feeSignedTx }
        );
        devLog("Transfer", "Gasless transfer pair broadcast", {
          symbol: selectedToken.symbol,
          chainId: activeChain.id,
          principalTxHash,
          feeTxHash,
        });

        const breakdown = getFeeBreakdown(
          selectedToken,
          amount,
          "0.00",
          feeInclusive
        );
        setLastFeeBreakdown(breakdown);
        setServiceFeeHash(feeTxHash);
        setTxHash(principalTxHash);

        void queryClient.invalidateQueries({ queryKey: ["tokenBalances"] });
        void queryClient.invalidateQueries({ queryKey: ["transactions"] });
        void queryClient.invalidateQueries({ queryKey: ["recentContacts"] });

        return {
          success: true,
          txHash: principalTxHash,
          serviceFeeHash: feeTxHash,
        };
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : "Transaction failed.";
        devError("Transfer", "Transfer failed", {
          symbol: selectedToken.symbol,
          message,
        });
        const friendly = toFriendlyTransferError(message);
        setError(friendly);
        return { success: false, error: friendly };
      } finally {
        setIsSending(false);
      }
    },
    [feeConfig, getAccessToken, getFeeBreakdown, queryClient, validateTransaction]
  );

  const resetTransfer = useCallback(() => {
    setTxHash(null);
    setServiceFeeHash(null);
    setLastFeeBreakdown(null);
    setError(null);
    setIsSending(false);
  }, []);

  return {
    feeConfig,
    isSending,
    txHash,
    serviceFeeHash,
    lastFeeBreakdown,
    error,
    sendTransaction,
    resetTransfer,
    getFeeBreakdown,
    validateTransaction,
  };
};
