import React from "react";
import {
  Text,
  View,
  TouchableOpacity,
  TextInput,
  Image,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Token } from "@/types/interfaces";
import GradientButton from "@/components/GradientButton";
import { formatTokenAmount } from "@/utils/walletUtils";

interface SendTokenFormProps {
  selectedToken: Token | null;
  recipientAddress: string;
  setRecipientAddress: (address: string) => void;
  amount: string;
  setAmount: (amount: string) => void;
  gasEstimate: string;
  onTokenSelectorPress: () => void;
  onPreview: () => void;
  onClose: () => void;
  error: string | null;
  lightMode: boolean;
  isLoading: boolean;
}

const SendTokenForm: React.FC<SendTokenFormProps> = ({
  selectedToken,
  recipientAddress,
  setRecipientAddress,
  amount,
  setAmount,
  gasEstimate,
  onTokenSelectorPress,
  onPreview,
  onClose,
  error,
  lightMode,
  isLoading,
}) => {
  const incrementAmount = () => {
    const currentAmount = parseFloat(amount) || 0;
    const newAmount = currentAmount + 0.01;
    setAmount(newAmount.toFixed(2));
  };

  const decrementAmount = () => {
    const currentAmount = parseFloat(amount) || 0;
    const newAmount = Math.max(0, currentAmount - 0.01);
    setAmount(newAmount.toFixed(2));
  };

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center">
        <ActivityIndicator size="large" color="#5CC6FF" />
        <Text
          className={`${lightMode ? "text-gray-600" : "text-gray-300"} mt-2`}
        >
          Loading tokens...
        </Text>
      </View>
    );
  }

  return (
    <View 
      className="flex-1 rounded-t-3xl px-6 pt-6" 
      style={{ 
        backgroundColor: lightMode ? '#ffffff' : '#050C1B',
        marginTop: 150
      }}
    >
      {/* Header */}
      <View className="flex-row justify-between items-center mb-6">
        <TouchableOpacity onPress={onClose}>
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
          Send Tokens
        </Text>
        <View className="w-6" />
      </View>

      {/* Form Content */}
      <View className="flex-1">
        {/* Token Selection */}
        <Text
          className={`${
            lightMode ? "text-gray-900" : "text-white"
          } mb-3 font-medium text-base`}
        >
          Select Token
        </Text>
        <TouchableOpacity
          className={`rounded-xl p-4 mb-6 ${
            lightMode ? "bg-gray-200" : "bg-gray-700"
          }`}
          onPress={onTokenSelectorPress}
        >
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center flex-1">
              {selectedToken?.icon && (
                <View className="w-10 h-10 mr-3 rounded-full overflow-hidden bg-white items-center justify-center">
                  <Image
                    source={selectedToken.icon}
                    style={{ width: 32, height: 32 }}
                    resizeMode="contain"
                  />
                </View>
              )}
              <View className="flex-1">
                <View className="flex-row items-center">
                  <Text
                    className={`${
                      lightMode ? "text-gray-900" : "text-white"
                    } font-medium text-base`}
                  >
                    {selectedToken ? 
                      `${formatTokenAmount(selectedToken.balance || "0")} ${selectedToken.symbol}` : 
                      "Select a token"
                    }
                  </Text>
                  <Ionicons
                    name="chevron-down"
                    size={16}
                    color={lightMode ? "#374151" : "white"}
                    style={{ marginLeft: 8 }}
                  />
                </View>
                {selectedToken && (
                  <Text
                    className={`${
                      lightMode ? "text-gray-600" : "text-gray-400"
                    } text-sm mt-1`}
                  >
                    {selectedToken.value}
                  </Text>
                )}
              </View>
            </View>
            <Text
              className={`${
                lightMode ? "text-gray-600" : "text-gray-400"
              } text-xs`}
            >
              ETN-SC Network
            </Text>
          </View>
        </TouchableOpacity>

        {/* Recipient Address */}
        <Text
          className={`${
            lightMode ? "text-gray-900" : "text-white"
          } mb-3 font-medium text-base`}
        >
          Recipient Address
        </Text>
        <TextInput
          placeholder="0x123... or ENS"
          placeholderTextColor="#A5A5A5"
          className={`rounded-xl p-4 mb-1 text-base ${
            lightMode ? "bg-gray-200 text-gray-900" : "bg-gray-700 text-white"
          }`}
          value={recipientAddress}
          onChangeText={setRecipientAddress}
        />
        <TouchableOpacity className="items-end mb-6">
          <Text
            className={`${
              lightMode ? "text-blue-600" : "text-blue-400"
            } text-sm`}
          >
            Scan QR / Choose Email
          </Text>
        </TouchableOpacity>

        {/* Amount Input */}
        <Text
          className={`${
            lightMode ? "text-gray-900" : "text-white"
          } mb-3 font-medium text-base`}
        >
          Amount
        </Text>
        <View className="relative mb-4">
          <TextInput
            placeholder="Enter Amount"
            placeholderTextColor="#A5A5A5"
            className={`rounded-xl p-4 pr-16 text-base ${
              lightMode ? "bg-gray-200 text-gray-900" : "bg-gray-700 text-white"
            }`}
            keyboardType="numeric"
            value={amount}
            onChangeText={setAmount}
          />
          <View className="absolute self-end justify-center">
            <View className="flex-col">
              <TouchableOpacity onPress={incrementAmount} className="p-1">
                <Ionicons
                  name="chevron-up"
                  size={16}
                  color={lightMode ? "#374151" : "white"}
                />
              </TouchableOpacity>
              <TouchableOpacity onPress={decrementAmount} className="p-1">
                <Ionicons
                  name="chevron-down"
                  size={16}
                  color={lightMode ? "#374151" : "white"}
                />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {selectedToken && (
          <View className="flex-row justify-end mt-2 mb-4">
            <Text
              className={`${
                lightMode ? "text-gray-600" : "text-gray-400"
              } text-xs mr-2`}
            >
              {formatTokenAmount(selectedToken.balance || "0")}{" "}
              {selectedToken.symbol}
            </Text>
            <Text
              className={`${
                lightMode ? "text-gray-600" : "text-gray-400"
              } text-xs`}
            >
              ≈ {selectedToken.value}
            </Text>
          </View>
        )}

        {/* Transaction Summary */}
        <View
          className={`rounded-xl p-4 mt-4 mb-6 ${
            lightMode ? "bg-gray-200" : "bg-gray-700"
          }`}
        >
          <Text
            className={`${
              lightMode ? "text-gray-900" : "text-white"
            } text-xs font-medium mb-3`}
          >
            Transaction Summary
          </Text>
          <View className="flex-row justify-between mb-2">
            <Text
              className={`${
                lightMode ? "text-gray-600" : "text-gray-400"
              } text-xs`}
            >
              Network Fee
            </Text>
            <Text
              className={`${
                lightMode ? "text-gray-900" : "text-white"
              } text-xs`}
            >
              ≈ {gasEstimate} ETN
            </Text>
          </View>
          <View className="flex-row justify-between">
            <Text
              className={`${
                lightMode ? "text-gray-600" : "text-gray-400"
              } text-xs`}
            >
              Estimated Time
            </Text>
            <Text
              className={`${
                lightMode ? "text-gray-900" : "text-white"
              } text-xs`}
            >
              ≈ 5s
            </Text>
          </View>
        </View>

        {/* Spacer */}
        <View className="flex-1" />

        {error && (
          <Text className="text-red-500 text-sm text-center mb-4">{error}</Text>
        )}

        <GradientButton
          colors={["#EFEDCE", "#5CC6FF"]}
          onPress={onPreview}
          disabled={!selectedToken || !recipientAddress || !amount}
          style={[
            {
              marginTop: 8,
              marginBottom: 8,
            },
          ]}
        >
          <Text className="text-blue-900 font-semibold">
            Preview Transaction
          </Text>
        </GradientButton>

        <Text
          className={`${
            lightMode ? "text-gray-600" : "text-gray-400"
          } text-center text-xs mb-4`}
        >
          Your Private Keys Are Safe. Transactions Happen On-Chain Using
          Electroneum.
        </Text>
      </View>
    </View>
  );
};

export default SendTokenForm;