import React from "react";
import {
  Text,
  View,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TransactionPreviewProps } from "@/types/interfaces";
import { formatAddress } from "@/utils/walletUtils";
import GradientButton from "@/components/GradientButton";

const TransactionPreview: React.FC<TransactionPreviewProps> = ({
  visible,
  selectedToken,
  recipientAddress,
  recipientLabel,
  amount,
  isEstimating,
  feeInclusive,
  setFeeInclusive,
  feeBreakdown,
  onBack,
  onConfirm,
  isSending,
  error,
}) => {
  const insets = useSafeAreaInsets();
  const isStablecoin = selectedToken?.symbol !== "ETN";
  const feePercentLabel = `${feeBreakdown.feeBps / 100}%`;

  return (
    <Modal
      animationType="slide"
      transparent={true}
      visible={visible}
      onRequestClose={onBack}
    >
      <View
        className="flex-1 px-6 bg-primary"
        style={{
          paddingTop: Math.max(insets.top, 24),
          paddingBottom: Math.max(insets.bottom, 24),
        }}
      >
        <Text className="text-white text-lg text-center font-p_semibold_600 mb-8">
          Confirm Transfer
        </Text>

        {/* Summary Header */}
        <View className="items-center justify-center mb-8">
          <Text className="text-white text-3xl font-p_semibold_600">
            {amount} {selectedToken.symbol}
          </Text>
          <Text className="text-grey-100 text-xs mt-1 font-i_regular_400">
            {isStablecoin
              ? feeInclusive
                ? "Fee included in amount"
                : "Fee added on top"
              : "Direct native transfer"}
          </Text>
        </View>

        {/* Fee Mode Toggle (Stablecoins only) */}
        {isStablecoin && (
          <View className="flex-row bg-[#07396A] rounded-2xl p-1 mb-6 border border-white/10">
            <TouchableOpacity
              onPress={() => setFeeInclusive(false)}
              className={`flex-1 py-2.5 rounded-xl items-center ${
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
              className={`flex-1 py-2.5 rounded-xl items-center ${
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
        )}

        {/* Breakdown Card */}
        <View className="rounded-2xl p-6 mb-6 bg-[#EFEDCE1A]">
          <View className="flex-row justify-between items-center mb-4">
            <Text className="text-grey text-sm font-i_regular_400">
              Recipient
            </Text>
            <View className="items-end">
              <Text className="text-white text-sm font-p_medium_500">
                {recipientLabel || formatAddress(recipientAddress)}
              </Text>
              {recipientLabel ? (
                <Text className="text-grey-100 text-xs mt-0.5">
                  {formatAddress(recipientAddress)}
                </Text>
              ) : null}
            </View>
          </View>

          <View className="flex-row justify-between items-center mb-4">
            <Text className="text-grey text-sm font-i_regular_400">
              Recipient Receives
            </Text>
            <Text className="text-white text-sm font-p_semibold_600">
              {feeBreakdown.recipientReceives} {selectedToken.symbol}
            </Text>
          </View>

          <View className="flex-row justify-between items-center mb-4">
            <Text className="text-grey text-sm font-i_regular_400">
              Network Gas
            </Text>
            {isEstimating ? (
              <ActivityIndicator size="small" color="#5CC6FF" />
            ) : (
              <Text
                className={`text-sm font-p_medium_500 ${
                  feeBreakdown.isSponsoredGas ? "text-green" : "text-white"
                }`}
              >
                {feeBreakdown.isSponsoredGas
                  ? "$0.00 (Covered by Ascent)"
                  : `≈ ${feeBreakdown.networkFee} ETN`}
              </Text>
            )}
          </View>

          {isStablecoin && (
            <View className="flex-row justify-between items-center mb-4">
              <View className="flex-row items-center">
                <Text className="text-grey text-sm font-i_regular_400">
                  Service Fee ({feePercentLabel})
                </Text>
                {feeBreakdown.isCapped && (
                  <View className="ml-2 bg-secondary-200 px-2 py-0.5 rounded-full">
                    <Text className="text-blue-100 text-[10px] font-b_semibold_600">
                      Capped $1.50
                    </Text>
                  </View>
                )}
              </View>
              <Text className="text-white text-sm font-p_medium_500">
                {feeBreakdown.serviceFee} {selectedToken.symbol}
              </Text>
            </View>
          )}

          <View className="h-px bg-white/10 mb-4" />

          <View className="flex-row justify-between items-center">
            <Text className="text-white font-p_semibold_600 text-base">
              Total Deducted
            </Text>
            <Text className="text-champagne font-p_bold_700 text-base">
              {feeBreakdown.totalUserDebit} {selectedToken.symbol}
            </Text>
          </View>
        </View>

        {error && (
          <View className="rounded-xl p-4 mb-6 bg-red-900/20 border border-destructive/40 flex-row items-start">
            <Ionicons
              name="warning"
              size={20}
              color="#FCA5A5"
              style={{ marginRight: 12, marginTop: 2 }}
            />
            <Text className="text-red-200 text-sm flex-1 font-i_regular_400">
              {error}
            </Text>
          </View>
        )}

        <View className="mb-5">
          <GradientButton
            colors={["#EFEDCE", "#5CC6FF"]}
            style={{ opacity: isSending || isEstimating ? 0.6 : 1 }}
            onPress={onConfirm}
            disabled={isSending || isEstimating}
          >
            {isSending ? (
              <ActivityIndicator color="#050C1B" />
            ) : (
              <Text className="text-blue-200 font-b_semibold_600">
                Confirm & Send Now
              </Text>
            )}
          </GradientButton>
        </View>

        <TouchableOpacity onPress={onBack} disabled={isSending}>
          <Text className="text-center underline text-white font-b_regular_400">
            Go back
          </Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
};

export default TransactionPreview;
