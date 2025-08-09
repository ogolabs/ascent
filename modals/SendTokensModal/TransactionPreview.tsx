import React from "react";
import {
  Text,
  View,
  TouchableOpacity,
  Image,
  ScrollView,
  ActivityIndicator,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { TransactionPreviewProps } from "@/types/interfaces";
import { formatAddress } from "@/utils/walletUtils";
import GradientButton from "@/components/GradientButton";
import { useTokenTransfer } from "@/hooks/useTokenTransfer";

const TransactionPreview: React.FC<TransactionPreviewProps> = ({
  selectedToken,
  recipientAddress,
  amount,
  gasEstimate,
  isEstimating,
  onBack,
  onConfirm,
  isSending,
  error,
  lightMode,
}) => {
  const { getFeeBreakdown } = useTokenTransfer();
  
  // Get fee breakdown
  const feeBreakdown = getFeeBreakdown(selectedToken, amount, gasEstimate);

  const handleConfirmPress = () => {
    Alert.alert(
      'Confirm Transaction',
      `You will be charged a total of ${feeBreakdown.totalFee} ETN in fees:\n• Service fee: ${feeBreakdown.serviceFee} ETN\n• Network fee: ~${feeBreakdown.networkFee} ETN\n\nThe service fee supports platform operations and goes to: ${formatAddress(feeBreakdown.platformAddress)}`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Confirm',
          onPress: onConfirm,
          style: 'default',
        },
      ]
    );
  };

  return (
    <View 
      className="flex-1 rounded-t-3xl px-6 pt-6" 
      style={{ 
        backgroundColor: lightMode ? '#ffffff' : '#0F214D',
        marginTop: 150
      }}
    >
      {/* Header */}
      <View className="flex-row justify-between items-center mb-6">
        <TouchableOpacity onPress={onBack}>
          <Ionicons
            name="arrow-back"
            size={24}
            color={lightMode ? "#374151" : "white"}
          />
        </TouchableOpacity>
        <Text
          className={`${
            lightMode ? "text-gray-900" : "text-white"
          } text-lg font-semibold`}
        >
          Confirm Transaction
        </Text>
        <View className="w-6" />
      </View>

      {/* Content */}
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        {/* Transaction Summary Card */}
        <View
          className={`rounded-2xl p-6 mb-6 ${
            lightMode
              ? "bg-gray-100 border border-gray-200"
              : "bg-gray-800 border border-gray-700"
          }`}
        >
          <View className="flex-row justify-between items-center mb-6">
            <Text
              className={`${
                lightMode ? "text-gray-500" : "text-gray-400"
              } font-medium`}
            >
              You're sending
            </Text>
            <View className="flex-row items-center">
              <View className="w-6 h-6 mr-3 rounded-full overflow-hidden bg-white items-center justify-center">
                <Image
                  source={selectedToken.icon}
                  style={{ width: 20, height: 20 }}
                  resizeMode="contain"
                />
              </View>
              <Text
                className={`${
                  lightMode ? "text-gray-900" : "text-white"
                } text-xl font-bold`}
              >
                {amount} {selectedToken.symbol}
              </Text>
            </View>
          </View>

          <View
            className={`h-px w-full ${
              lightMode ? "bg-gray-200" : "bg-gray-700"
            } mb-6`}
          />

          <View className="space-y-4">
            {/* Recipient */}
            <View className="flex-row justify-between items-center">
              <Text
                className={`${
                  lightMode ? "text-gray-500" : "text-gray-400"
                } font-medium`}
              >
                To
              </Text>
              <View className="items-end">
                <Text
                  className={`${
                    lightMode ? "text-gray-900" : "text-white"
                  } font-medium`}
                >
                  {formatAddress(recipientAddress)}
                </Text>
                <Text
                  className={`${
                    lightMode ? "text-gray-400" : "text-gray-500"
                  } text-xs mt-1`}
                >
                  ETN-SC Network
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Fee Breakdown Card */}
        <View
          className={`rounded-2xl p-6 mb-6 ${
            lightMode
              ? "bg-gray-100 border border-gray-200"
              : "bg-gray-800 border border-gray-700"
          }`}
        >
          <Text
            className={`${
              lightMode ? "text-gray-900" : "text-white"
            } text-lg font-semibold mb-4`}
          >
            Fee Breakdown
          </Text>

          {/* Network Fee */}
          <View className="flex-row justify-between items-center mb-3">
            <Text
              className={`${
                lightMode ? "text-gray-500" : "text-gray-400"
              } font-medium`}
            >
              Network Fee
            </Text>
            {isEstimating ? (
              <ActivityIndicator
                size="small"
                color={lightMode ? "#374151" : "white"}
              />
            ) : (
              <Text
                className={`${
                  lightMode ? "text-gray-900" : "text-white"
                } font-medium`}
              >
                ≈ {feeBreakdown.networkFee} ETN
              </Text>
            )}
          </View>

          {/* Service Fee */}
          <View className="flex-row justify-between items-center mb-3">
            <View className="flex-row items-center">
              <Text
                className={`${
                  lightMode ? "text-gray-500" : "text-gray-400"
                } font-medium mr-1`}
              >
                Service Fee
              </Text>
              <TouchableOpacity 
                onPress={() => Alert.alert(
                  'Service Fee', 
                  `This fee supports platform operations and maintenance. All service fees are paid in ETN to: ${feeBreakdown.platformAddress}\n\nFee Structure:\n• Native ETN: 0.001 ETN flat fee\n• ERC20 Tokens: 0.002 ETN + 0.05% (max 0.02 ETN)`
                )}
              >
                <Ionicons
                  name="information-circle-outline"
                  size={16}
                  color={lightMode ? "#666" : "#aaa"}
                />
              </TouchableOpacity>
            </View>
            <Text
              className={`${
                lightMode ? "text-gray-900" : "text-white"
              } font-medium`}
            >
              {feeBreakdown.serviceFee} ETN
            </Text>
          </View>

          {/* Service Fee Gas */}
          <View className="flex-row justify-between items-center mb-4">
            <Text
              className={`${
                lightMode ? "text-gray-500" : "text-gray-400"
              } font-medium text-sm`}
            >
              Service Fee Gas
            </Text>
            <Text
              className={`${
                lightMode ? "text-gray-700" : "text-gray-300"
              } font-medium text-sm`}
            >
              ≈ 0.0003 ETN
            </Text>
          </View>

          {/* Separator */}
          <View
            className={`h-px w-full ${
              lightMode ? "bg-gray-200" : "bg-gray-700"
            } mb-4`}
          />

          {/* Total Fees */}
          <View className="flex-row justify-between items-center">
            <Text
              className={`${
                lightMode ? "text-gray-900" : "text-white"
              } font-semibold text-base`}
            >
              Total Fees
            </Text>
            {isEstimating ? (
              <ActivityIndicator
                size="small"
                color={lightMode ? "#374151" : "white"}
              />
            ) : (
              <Text
                className={`${
                  lightMode ? "text-gray-900" : "text-white"
                } font-bold text-base`}
              >
                {feeBreakdown.totalFee} ETN
              </Text>
            )}
          </View>
        </View>

        {/* Platform Info Box */}
        <View
          className={`rounded-xl p-4 mb-6 ${
            lightMode ? "bg-blue-50 border border-blue-100" : "bg-blue-900/20 border border-blue-800/30"
          } flex-row items-start`}
        >
          <Ionicons
            name="shield-checkmark"
            size={20}
            color={lightMode ? "#3B82F6" : "#93C5FD"}
            style={{ marginRight: 12, marginTop: 2 }}
          />
          <View className="flex-1">
            <Text
              className={`${
                lightMode ? "text-blue-800" : "text-blue-200"
              } text-sm font-medium mb-1`}
            >
              Secure Platform Transfer
            </Text>
            <Text
              className={`${
                lightMode ? "text-blue-700" : "text-blue-300"
              } text-xs`}
            >
              Service fee goes to: {formatAddress(feeBreakdown.platformAddress)}
            </Text>
          </View>
        </View>

        {/* Total Amount Summary */}
        <View
          className={`rounded-xl p-4 mb-6 ${
            lightMode ? "bg-yellow-50 border border-yellow-200" : "bg-yellow-900/20 border border-yellow-700/30"
          }`}
        >
          <View className="flex-row justify-between items-center">
            <Text
              className={`${
                lightMode ? "text-yellow-800" : "text-yellow-200"
              } font-semibold`}
            >
              Total Deducted from Wallet
            </Text>
            <Text
              className={`${
                lightMode ? "text-yellow-900" : "text-yellow-100"
              } font-bold text-lg`}
            >
              {selectedToken.symbol === "ETN" 
                ? `${(parseFloat(amount) + parseFloat(feeBreakdown.totalFee)).toFixed(6)} ETN`
                : `${amount} ${selectedToken.symbol} + ${feeBreakdown.totalFee} ETN`
              }
            </Text>
          </View>
        </View>

        {error && (
          <View
            className={`rounded-xl p-4 mb-6 ${
              lightMode ? "bg-red-50 border border-red-200" : "bg-red-900/20 border border-red-700/30"
            } flex-row items-start`}
          >
            <Ionicons
              name="warning"
              size={20}
              color={lightMode ? "#EF4444" : "#FCA5A5"}
              style={{ marginRight: 12, marginTop: 2 }}
            />
            <Text
              className={`${
                lightMode ? "text-red-800" : "text-red-200"
              } text-sm flex-1`}
            >
              {error}
            </Text>
          </View>
        )}

        {/* Spacer */}
        <View className="flex-1" />

        {/* Action Buttons */}
        <GradientButton
          colors={["#EFEDCE", "#5CC6FF"]}
          style={[
            {
              display: "flex",
              flex: 1,
              opacity: (isSending || isEstimating) ? 0.5 : 1,
            },
          ]}
          onPress={handleConfirmPress}
          disabled={isSending || isEstimating}
        >
          {isSending ? (
            <ActivityIndicator color="#1e40af" />
          ) : (
            <Text className="text-blue-900 font-bold">
              Confirm & Send
            </Text>
          )}
        </GradientButton>

        <Text
          className={`${
            lightMode ? "text-gray-600" : "text-gray-400"
          } text-center text-xs mt-4 mb-4`}
        >
          Your Private Keys Are Safe. Transactions Happen On-Chain Using
          Electroneum.
        </Text>
      </ScrollView>
    </View>
  );
};

export default TransactionPreview;