import React, { useState } from "react";
import {
  Text,
  View,
  TouchableOpacity,
  TextInput,
  Image,
  ActivityIndicator,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from 'expo-clipboard';
import { SendTokenFormProps, Token } from "@/types/interfaces";
import GradientButton from "@/components/GradientButton";
import { formatTokenAmount } from "@/utils/walletUtils";
import QRCodeScanner from "@/components/QRScanner";

const SendTokenForm: React.FC<SendTokenFormProps> = ({
  selectedToken,
  recipientAddress,
  setRecipientAddress,
  amount,
  setAmount,
  gasEstimate,
  onTokenSelectorPress,
  onPreview,
  error,
  isLoading,
}) => {
  const [showQRScanner, setShowQRScanner] = useState(false);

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

  const handleQRScan = () => {
    setShowQRScanner(true);
  };

  const handleQRScanSuccess = (address: string) => {
    setRecipientAddress(address);
    setShowQRScanner(false);
  };

  const handlePasteFromClipboard = async () => {
    try {
      const clipboardContent = await Clipboard.getStringAsync();
      
      // Validate if clipboard content looks like an Ethereum address
      const isValidAddress = /^0x[a-fA-F0-9]{40}$/.test(clipboardContent.trim());
      
      if (isValidAddress) {
        setRecipientAddress(clipboardContent.trim());
      } else {
        Alert.alert(
          'Invalid Address',
          'The clipboard does not contain a valid Ethereum address.',
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      Alert.alert(
        'Error',
        'Failed to read from clipboard.',
        [{ text: 'OK' }]
      );
    }
  };

  const showAddressOptions = () => {
    Alert.alert(
      'Add Recipient Address',
      'Choose how you want to add the recipient address',
      [
        {
          text: 'Scan QR Code',
          onPress: handleQRScan,
        },
        {
          text: 'Paste from Clipboard',
          onPress: handlePasteFromClipboard,
        },
        {
          text: 'Cancel',
          style: 'cancel',
        },
      ]
    );
  };

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center">
        <ActivityIndicator size="large" color="#5CC6FF" />
        <Text className="text-gray-300 mt-2">
          Loading tokens...
        </Text>
      </View>
    );
  }

  return (
    <>
      <View
        className="flex-1 px-6 pt-6"
        style={{
          backgroundColor: '#050C1B',
          marginTop: 100,
          borderTopLeftRadius: 50,
          borderTopRightRadius: 50,
        }}
      >
        {/* Header */}
        <Text
          className="text-grey-100 text-lg font-p_semibold_600 text-center mb-10"
        >
          Send Tokens
        </Text>

        {/* Form Content */}
        <View className="flex-1">
          {/* Token Selection */}
          <Text
            className="text-white mb-2 font-i_regular_400 text-base"
          >
            Select Token
          </Text>
          <TouchableOpacity
            className="rounded-xl p-4 mb-7 bg-[#EFEDCE1A]"
            onPress={onTokenSelectorPress}
          >
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center flex-1">
                {selectedToken?.icon && (
                  <Image
                    className="mr-3 rounded-full overflow-hidden self-center"
                    source={selectedToken.icon}
                    style={{ width: 24, height: 24 }}
                    resizeMode="contain"
                  />
                )}
                <View className="flex-1">
                  <View className="flex-row items-center">
                    <Text
                      className="text-white font-p_medium_500 text-base"
                    >
                      {selectedToken ? 
                        `${formatTokenAmount(selectedToken.balance || "0")} ${selectedToken.symbol}` : 
                        "Select a token"
                      }
                    </Text>
                    <Ionicons
                      name="chevron-down"
                      size={16}
                      color="white"
                      style={{ marginLeft: 8 }}
                    />
                  </View>
                  {selectedToken && (
                    <Text
                      className="text-grey-100 font-p_regular_400 text-sm"
                    >
                      {selectedToken.value}
                    </Text>
                  )}
                </View>
              </View>
              <Text
                className="text-gray-400 text-xs"
              >
                ETN-SC Network
              </Text>
            </View>
          </TouchableOpacity>

          {/* Recipient Address */}
          <Text
            className="text-white mb-2 font-i_regular_400 text-base"
          >
            Recipient Address
          </Text>
          <View className="relative mb-1">
            <TextInput
              placeholder="0x123456789..."
              placeholderTextColor="#A5A5A5"
              className="rounded-xl p-4 pr-12 mb-1 text-xs font-i_regular_400 bg-[#EFEDCE1A] text-white"
              value={recipientAddress}
              onChangeText={setRecipientAddress}
              multiline={false}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {recipientAddress ? (
              <TouchableOpacity 
                className="absolute right-3 top-3"
                onPress={() => setRecipientAddress("")}
              >
                <Ionicons name="close-circle" size={20} color="#A5A5A5" />
              </TouchableOpacity>
            ) : null}
          </View>
          
          <View className="flex-row justify-between items-center self-end mb-7">
            <TouchableOpacity 
              onPress={showAddressOptions}
              className="flex-row items-center"
            >
              <Ionicons name="qr-code-outline" size={16} color="#AAF1FF" style={{ marginRight: 6 }} />
              <Text
                className="text-xs font-i_regular_400"
                style={{ color: "#AAF1FF" }}
              >
                Scan QR / Paste Address
              </Text>
            </TouchableOpacity>
          </View>

          {/* Amount Input */}
          <Text
            className="text-white mb-2 font-i_regular_400 text-base"
          >
            Amount
          </Text>
          <View className="relative mb-2">
            <TextInput
              placeholder="Enter Amount"
              placeholderTextColor="#A5A5A5"
              className="rounded-xl p-4 pr-16 text-xs font-i_regular_400 bg-[#EFEDCE1A] text-white"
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
                    color="grey"
                  />
                </TouchableOpacity>
                <TouchableOpacity onPress={decrementAmount} className="p-1">
                  <Ionicons
                    name="chevron-down"
                    size={16}
                    color="grey"
                  />
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {selectedToken && (
            <View className="flex-row justify-end mt-2 mb-4">
              <Text
                className="text-xs mr-2"
                style={{ color: "#AAF1FF" }}
              >
                {formatTokenAmount(selectedToken.balance || "0")}{" "}
                {selectedToken.symbol}
              </Text>
              <Text
                className="text-xs"
                style={{ color: "#AAF1FF" }}
              >
                ≈ {selectedToken.value}
              </Text>
            </View>
          )}

          {/* Transaction Summary */}
          <View
            className="rounded-2xl p-4 mt-4 mb-6 bg-[#EFEDCE1A]"
          >
            <Text
              className="text-white text-xs font-p_medium_500 mb-2"
            >
              Transaction Summary
            </Text>
            <View className="flex-row justify-between mb-2">
              <Text
                className="text-grey-100 text-xs font-i_regular_400"
              >
                Network Fee
              </Text>
              <Text
                className="text-grey-100 text-xs font-i_regular_400"
              >
                ≈ {gasEstimate} ETN
              </Text>
            </View>
            <View className="flex-row justify-between">
              <Text
                className="text-grey-100 text-xs font-i_regular_400"
              >
                Estimated Time
              </Text>
              <Text
                className="text-grey-100 text-xs font-i_regular_400"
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
          >
            <Text className="text-blue-200 font-b_semibold_600">
              Preview Transaction
            </Text>
          </GradientButton>

          <Text
            className="text-grey-100 text-center text-xs mb-5 mt-2"
          >
            Your Private Keys Are Safe. Transactions Happen On-Chain Using
            Electroneum.
          </Text>
        </View>
      </View>

      {/* QR Code Scanner Modal */}
      <QRCodeScanner
        visible={showQRScanner}
        onClose={() => setShowQRScanner(false)}
        onScanSuccess={handleQRScanSuccess}
      />
    </>
  );
};

export default SendTokenForm;