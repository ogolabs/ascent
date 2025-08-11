import React from "react";
import {
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  Modal,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { TransactionPreviewProps } from "@/types/interfaces";
import { formatAddress } from "@/utils/walletUtils";
import GradientButton from "@/components/GradientButton";
import { useTokenTransfer } from "@/hooks/useTokenTransfer";
import { useTokenBalances } from "@/hooks/useTokenBalances";

const TransactionPreview: React.FC<
  TransactionPreviewProps & {
    walletAddress?: `0x${string}`;
  }
> = ({
  visible,
  selectedToken,
  recipientAddress,
  amount,
  gasEstimate,
  isEstimating,
  onBack,
  onConfirm,
  isSending,
  error,
  walletAddress,
}) => {
  const { getFeeBreakdown } = useTokenTransfer();

  // Get token balances data which includes real-time prices
  const { data: tokenBalanceData } = useTokenBalances(walletAddress, {
    enabled: visible, // Only fetch when modal is visible
    staleTime: 60000, // Cache for 1 minute
  });

  // Get ETN price from token balance data
  const etnToken = tokenBalanceData?.tokens.find(
    (token) => token.symbol === "ETN"
  );
  const etnPrice =
    etnToken?.usdAmount && etnToken?.balance
      ? etnToken.usdAmount / parseFloat(etnToken.balance)
      : 0.00287; // Fallback to approximate price

  // Helper function to calculate USD value
  const calculateUSDValue = (etnAmount: string): string => {
    const usdValue = parseFloat(etnAmount) * etnPrice;
    return usdValue < 0.01 ? "<$0.01" : `${usdValue.toFixed(3)}`;
  };

  // Get fee breakdown (make sure this includes processing fee gas in networkFee)
  const feeBreakdown = getFeeBreakdown(selectedToken, amount, gasEstimate);

  // Calculate USD values
  const tokenAmount = parseFloat(amount);
  const tokenPricePerUnit = selectedToken?.usdAmount
    ? selectedToken.usdAmount / parseFloat(selectedToken.balance || "1")
    : 0;
  const tokenUsdValue =
    tokenAmount && tokenPricePerUnit
      ? (tokenAmount * tokenPricePerUnit).toFixed(2)
      : null;

  // Calculate total amount including fees
  const totalAmountWithFees =
    selectedToken.symbol === "ETN"
      ? parseFloat(amount) + parseFloat(feeBreakdown.totalFee)
      : parseFloat(amount);

  const handleConfirmPress = () => {
    Alert.alert(
      "Confirm Transaction",
      `You are about to send:\n\n${amount} ${selectedToken.symbol}${tokenUsdValue ? ` (≈ $${tokenUsdValue})` : ""}\n\nTotal Fees: ${parseFloat(feeBreakdown.totalFee).toFixed(4)} ETN (${calculateUSDValue(feeBreakdown.totalFee)})\n• Network Fee (includes gas): ${parseFloat(feeBreakdown.networkFee).toFixed(4)} ETN (${calculateUSDValue(feeBreakdown.networkFee)})\n• Processing Fee: ${parseFloat(feeBreakdown.serviceFee).toFixed(4)} ETN (${calculateUSDValue(feeBreakdown.serviceFee)})\n\nTotal Deducted: ${totalAmountWithFees.toFixed(6)} ${selectedToken.symbol}${selectedToken.symbol !== "ETN" ? ` + ${parseFloat(feeBreakdown.totalFee).toFixed(4)} ETN` : ""}\n`,
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Confirm",
          onPress: onConfirm,
          style: "default",
        },
      ]
    );
  };

  const showNetworkFeeInfo = () => {
    Alert.alert(
      "Network Fee Information",
      `The network fee includes both:\n\n• Standard transaction gas: ~${(parseFloat(feeBreakdown.networkFee) - 0.0003).toFixed(4)} ETN\n• Processing fee gas: 0.0003 ETN\n\nTotal Network Fee: ${parseFloat(feeBreakdown.networkFee).toFixed(4)} ETN (${calculateUSDValue(feeBreakdown.networkFee)})`
    );
  };

  return (
    <Modal
      animationType="slide"
      transparent={true}
      visible={visible}
      onRequestClose={onBack}
    >
      <View
        className="flex-1 px-6 pt-6"
        style={{
          backgroundColor: "#0F214D",
        }}
      >
        {/* Header */}
        <Text className="text-white text-lg text-center font-p-font-i_regular_400_500 mb-10">
          Confirm Transaction
        </Text>

        {/* Content */}
          {/* Transaction Summary Card */}
          <View className="flex items-center justify-center mb-10">
            <Text className="text-white text-3xl font-p_semibold_600">
              {amount} {selectedToken.symbol}
            </Text>
            {tokenUsdValue && (
              <Text className="text-white text-sm">≈ ${tokenUsdValue}</Text>
            )}
          </View>

          {/* Transaction Breakdown Card */}
          <View className="rounded-2xl p-6 mb-6 bg-[#EFEDCE1A]">
            {/* Recipient */}
            <View className="flex-row justify-between items-center mb-2">
              <Text className="text-white text-sm font-i_regular_400">Payment To</Text>
              <View className="items-end">
                <Text className="text-white text-base font-p_regular_400">
                  {formatAddress(recipientAddress)}
                </Text>
                <Text className="text-grey-100 text-xs mt-1">
                  ETN-SC Network
                </Text>
              </View>
            </View>

            {/* Exchange Rate */}
            <View className="flex-row justify-between items-center mb-3">
              <Text className="text-white text-sm font-i_regular_400">Exchange Rate</Text>
              <Text className="text-white text-base font-p_regular_400">
                1 {selectedToken.symbol} = ${tokenPricePerUnit.toFixed(6)}
              </Text>
            </View>

            {/* Network Fee (includes processing fee gas) */}
            <View className="flex-row justify-between items-center mb-3">
              <TouchableOpacity
                className="flex-row items-center"
                onPress={showNetworkFeeInfo}
              >
                <Text className="text-white text-sm font-i_regular_400 mr-1">
                  Network Fee
                </Text>
                <Ionicons
                  name="information-circle-outline"
                  size={16}
                  color="#aaa"
                  className="ml-2"
                />
              </TouchableOpacity>
              {isEstimating ? (
                <ActivityIndicator size="small" color="white" />
              ) : (
                <View className="items-end">
                  <Text className="text-white text-base font-p_regular_400">
                    ≈ {parseFloat(feeBreakdown.networkFee).toFixed(4)} ETN
                  </Text>
                  <Text className="text-white text-xs">
                    ({calculateUSDValue(feeBreakdown.networkFee)})
                  </Text>
                </View>
              )}
            </View>

            {/* Processing Fee */}
            <View className="flex-row justify-between items-center mb-4">
              <View className="flex-row items-center">
                <Text className="text-white text-sm font-i_regular_400 mr-1">
                  Processing Fee
                </Text>
                <TouchableOpacity
                  onPress={() =>
                    Alert.alert(
                      "Processing Fee",
                      `This fee supports platform operations and maintenance.\n\nFee Structure:\n• Native ETN: 0.001 ETN flat fee\n• Stablecoins: 0.002 ETN + 0.05% (max 0.02 ETN)`
                    )
                  }
                  className="ml-2"
                >
                  <Ionicons
                    name="information-circle-outline"
                    size={16}
                    color="#aaa"
                  />
                </TouchableOpacity>
              </View>
              <View className="items-end">
                <Text className="text-white text-base font-p_regular_400">
                  {parseFloat(feeBreakdown.serviceFee).toFixed(4)} ETN
                </Text>
                <Text className="text-white text-xs">
                  ({calculateUSDValue(feeBreakdown.serviceFee)})
                </Text>
              </View>
            </View>

            {/* Total Amount  */}
            <View className="flex-row justify-between items-center">
              <View className="flex-row items-center">
                <Text className="text-white font-p_semibold_600 text-base mr-1">
                  Total Amount
                </Text>
                <TouchableOpacity
                  onPress={() =>
                    Alert.alert(
                      "Total Amount Breakdown",
                      `This includes:\n\n• Amount to send: ${amount} ${selectedToken.symbol}\n• Network Fee: ${parseFloat(feeBreakdown.networkFee).toFixed(4)} ETN\n• Processing Fee: ${parseFloat(feeBreakdown.serviceFee).toFixed(4)} ETN\n\nTotal: ${totalAmountWithFees.toFixed(6)} ${selectedToken.symbol}${selectedToken.symbol !== "ETN" ? ` + ${parseFloat(feeBreakdown.totalFee).toFixed(4)} ETN` : ""}`
                    )
                  }
                  className="ml-2"
                >
                  <Ionicons
                    name="information-circle-outline"
                    size={16}
                    color="#aaa"
                  />
                </TouchableOpacity>
              </View>
              {isEstimating ? (
                <ActivityIndicator size="small" color="white" />
              ) : (
                <View className="items-end">
                  <Text className="text-white text-sm font-p_bold_700">
                    {selectedToken.symbol === "ETN"
                      ? `${totalAmountWithFees.toFixed(6)} ${selectedToken.symbol}`
                      : `${amount} ${selectedToken.symbol} + ${parseFloat(feeBreakdown.totalFee).toFixed(4)} ETN`}
                  </Text>
                  <Text className="text-white text-xs">
                    {selectedToken.symbol === "ETN"
                      ? `(${calculateUSDValue(totalAmountWithFees.toString())})`
                      : tokenUsdValue &&
                        `($${tokenUsdValue} + ${calculateUSDValue(feeBreakdown.totalFee)})`}
                  </Text>
                </View>
              )}
            </View>
          </View>

          {error && (
            <View className="rounded-xl p-4 mb-6 bg-red-900/20 border border-red-700/30 flex-row items-start">
              <Ionicons
                name="warning"
                size={20}
                color="#FCA5A5"
                style={{ marginRight: 12, marginTop: 2 }}
              />
              <Text className="text-red-200 text-sm flex-1">{error}</Text>
            </View>
          )}

         {/* Action Buttons */}
        <View className="mb-6">
        <GradientButton
            colors={["#EFEDCE", "#5CC6FF"]}
            style={[
              {
                opacity: isSending || isEstimating ? 0.5 : 1,
              },
            ]}
            onPress={handleConfirmPress}
            disabled={isSending || isEstimating}
          >
            {isSending ? (
              <ActivityIndicator color="#1e40af" />
            ) : (
              <Text className="text-blue-200 font-bold">Confirm & Send Now</Text>
            )}
          </GradientButton>
        </View>

          {/* back button */}
          <TouchableOpacity onPress={onBack}>
            <Text className="text-center underline text-white">Go back</Text>
          </TouchableOpacity>
      </View>
    </Modal>
  );
};

export default TransactionPreview;