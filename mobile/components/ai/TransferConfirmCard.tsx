import React, { useMemo, useState } from "react";
import { ActivityIndicator, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import GradientButton from "@/components/GradientButton";
import { useAuth } from "@/contexts/AuthContext";
import { useTokenTransfer } from "@/hooks/useTokenTransfer";
import type { TransferConfirmCardData } from "@/services/aiApi";
import type { Token } from "@/types/interfaces";
import { formatAddress } from "@/utils/walletUtils";
import { ReceiptCard, type InlineReceiptData } from "./ReceiptCard";

interface TransferConfirmCardProps {
  data: TransferConfirmCardData;
  onSuccess?: (receipt: InlineReceiptData) => void;
}

export const TransferConfirmCard: React.FC<TransferConfirmCardProps> = ({
  data,
  onSuccess,
}) => {
  const { wallets } = useAuth();
  const { isSending, error, sendTransaction, getFeeBreakdown } =
    useTokenTransfer();

  const [feeInclusive, setFeeInclusive] = useState(data.feeInclusive);
  const [receipt, setReceipt] = useState<InlineReceiptData | null>(null);

  const token = useMemo<Token>(
    () => ({
      symbol: data.tokenSymbol,
      name: data.tokenSymbol,
      decimals: data.tokenDecimals,
      address: data.tokenAddress as `0x${string}`,
      icon: null,
      value: "",
      amount: "",
    }),
    [data.tokenAddress, data.tokenDecimals, data.tokenSymbol]
  );

  const breakdown = useMemo(
    () => getFeeBreakdown(token, data.amount, "0.00", feeInclusive),
    [data.amount, feeInclusive, getFeeBreakdown, token]
  );

  if (receipt) {
    return <ReceiptCard data={receipt} />;
  }

  const handleConfirm = async () => {
    const activeWallet = wallets[0];
    if (!activeWallet) return;

    const result = await sendTransaction(
      activeWallet,
      token,
      data.recipientAddress,
      data.amount,
      "0.00",
      undefined,
      feeInclusive
    );

    if (result.success && result.txHash) {
      const doneReceipt: InlineReceiptData = {
        amount: data.amount,
        recipientReceives: breakdown.recipientReceives,
        serviceFee: breakdown.serviceFee,
        totalUserDebit: breakdown.totalUserDebit,
        feeInclusive,
        tokenSymbol: data.tokenSymbol,
        recipientAddress: data.recipientAddress,
        recipientLabel: data.recipientLabel,
        txHash: result.txHash,
      };
      setReceipt(doneReceipt);
      onSuccess?.(doneReceipt);
    }
  };

  return (
    <View className="bg-secondary-200 border border-blue-100/30 rounded-3xl p-4 mt-2">
      <View className="flex-row items-center justify-between mb-3">
        <Text className="text-white text-sm font-p_semibold_600">
          Review Transfer
        </Text>
        <View className="bg-[#EFEDCE1A] px-2.5 py-0.5 rounded-full">
          <Text className="text-champagne text-[11px] font-b_semibold_600">
            Biometric Required
          </Text>
        </View>
      </View>

      <Text className="text-white text-2xl font-p_bold_700 text-center mb-1">
        {data.amount} {data.tokenSymbol}
      </Text>
      <Text className="text-grey-100 text-xs font-i_regular_400 text-center mb-3">
        To{" "}
        {data.recipientLabel
          ? `${data.recipientLabel} (${formatAddress(data.recipientAddress)})`
          : formatAddress(data.recipientAddress)}
      </Text>

      {data.warning && (
        <View className="bg-[#EFEDCE1A] border border-champagne/40 rounded-xl px-3 py-2 mb-3 flex-row items-start">
          <Ionicons
            name="alert-circle-outline"
            size={16}
            color="#EFEDCE"
            style={{ marginRight: 6, marginTop: 1 }}
          />
          <Text className="text-champagne text-xs font-i_regular_400 flex-1">
            {data.warning}
          </Text>
        </View>
      )}

      {/* Fee Mode Toggle */}
      <View className="flex-row bg-primary rounded-2xl p-1 mb-3 border border-white/10">
        <TouchableOpacity
          onPress={() => setFeeInclusive(false)}
          disabled={isSending}
          className={`flex-1 py-2 rounded-xl items-center ${
            !feeInclusive ? "bg-blue-100" : ""
          }`}
        >
          <Text
            className={`text-xs font-b_semibold_600 ${
              !feeInclusive ? "text-blue-200" : "text-grey"
            }`}
          >
            Fee on Top
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setFeeInclusive(true)}
          disabled={isSending}
          className={`flex-1 py-2 rounded-xl items-center ${
            feeInclusive ? "bg-blue-100" : ""
          }`}
        >
          <Text
            className={`text-xs font-b_semibold_600 ${
              feeInclusive ? "text-blue-200" : "text-grey"
            }`}
          >
            Fee Inclusive
          </Text>
        </TouchableOpacity>
      </View>

      <View className="bg-[#EFEDCE1A] rounded-2xl px-3.5 py-3 gap-2 mb-3">
        <View className="flex-row justify-between">
          <Text className="text-grey text-xs font-i_regular_400">
            Recipient Receives
          </Text>
          <Text className="text-white text-xs font-p_semibold_600">
            {breakdown.recipientReceives} {data.tokenSymbol}
          </Text>
        </View>
        <View className="flex-row justify-between">
          <Text className="text-grey text-xs font-i_regular_400">
            Service Fee ({breakdown.feeBps / 100}%
            {breakdown.isCapped ? ", capped $1.50" : ""})
          </Text>
          <Text className="text-white text-xs font-p_regular_400">
            {breakdown.serviceFee} {data.tokenSymbol}
          </Text>
        </View>
        <View className="flex-row justify-between">
          <Text className="text-grey text-xs font-i_regular_400">
            Network Gas
          </Text>
          <Text className="text-green text-xs font-p_medium_500">
            $0.00 (Covered by Ascent)
          </Text>
        </View>
        <View className="h-px bg-white/10 my-0.5" />
        <View className="flex-row justify-between">
          <Text className="text-white text-xs font-p_semibold_600">
            Total Deducted
          </Text>
          <Text className="text-champagne text-xs font-p_bold_700">
            {breakdown.totalUserDebit} {data.tokenSymbol}
          </Text>
        </View>
      </View>

      {error && (
        <Text className="text-destructive text-xs font-i_regular_400 text-center mb-2">
          {error}
        </Text>
      )}

      <GradientButton
        colors={["#EFEDCE", "#5CC6FF"]}
        onPress={() => void handleConfirm()}
        disabled={isSending || wallets.length === 0 || Boolean(data.limitExceeded)}
        style={{ width: "100%" }}
      >
        {isSending ? (
          <ActivityIndicator color="#050C1B" />
        ) : (
          <Text className="text-blue-200 font-b_semibold_600">
            {data.limitExceeded ? "Exceeds Spending Limit" : "Confirm & Send"}
          </Text>
        )}
      </GradientButton>
    </View>
  );
};
