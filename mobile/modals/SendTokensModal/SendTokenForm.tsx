import React, { useState } from "react";
import {
  Text,
  View,
  TouchableOpacity,
  TextInput,
  Image,
  ActivityIndicator,
  Alert,
  ScrollView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SendTokenFormProps } from "@/types/interfaces";
import GradientButton from "@/components/GradientButton";
import { formatAddress, formatTokenAmount } from "@/utils/walletUtils";
import QRCodeScanner from "@/components/QRScanner";

const SendTokenForm: React.FC<SendTokenFormProps> = ({
  selectedToken,
  recipientInput,
  setRecipientInput,
  resolvedRecipientAddress,
  resolvedRecipientLabel,
  isResolvingRecipient,
  recentRecipients,
  amount,
  setAmount,
  gasEstimate,
  feeInclusive,
  onMaxPress,
  feeBps,
  onTokenSelectorPress,
  onPreview,
  error,
  isLoading,
}) => {
  const insets = useSafeAreaInsets();
  const [showQRScanner, setShowQRScanner] = useState(false);

  const isStablecoin = Boolean(selectedToken && selectedToken.symbol !== "ETN");
  const feePercentLabel = `${feeBps / 100}%`;

  const handleQRScanSuccess = (recipient: string) => {
    setRecipientInput(recipient);
    setShowQRScanner(false);
  };

  const handlePasteFromClipboard = async () => {
    try {
      const clipboardContent = (await Clipboard.getStringAsync()).trim();
      if (clipboardContent) {
        setRecipientInput(clipboardContent);
      } else {
        Alert.alert("Clipboard Empty", "Copy an address or @handle first.");
      }
    } catch {
      Alert.alert("Error", "Failed to read from clipboard.");
    }
  };

  const showAddressOptions = () => {
    Alert.alert(
      "Add Recipient",
      "Choose how you want to add the recipient",
      [
        { text: "Scan QR Code", onPress: () => setShowQRScanner(true) },
        { text: "Paste from Clipboard", onPress: () => void handlePasteFromClipboard() },
        { text: "Cancel", style: "cancel" },
      ]
    );
  };

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center">
        <ActivityIndicator size="large" color="#5CC6FF" />
        <Text className="text-grey-100 mt-2 font-i_regular_400">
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
          backgroundColor: "#050C1B",
          marginTop: 80,
          borderTopLeftRadius: 40,
          borderTopRightRadius: 40,
        }}
      >
        <Text className="text-white text-lg font-p_semibold_600 text-center mb-6">
          Send Tokens
        </Text>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            flexGrow: 1,
            paddingBottom: Math.max(insets.bottom, 24),
          }}
        >
          {/* Token Selection */}
          <Text className="text-white mb-2 font-i_regular_400 text-sm">
            Select Token
          </Text>
          <TouchableOpacity
            className="rounded-xl p-4 mb-3 bg-[#EFEDCE1A]"
            onPress={onTokenSelectorPress}
          >
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center flex-1">
                {selectedToken?.icon && (
                  <Image
                    className="mr-3 rounded-full"
                    source={selectedToken.icon}
                    style={{ width: 28, height: 28 }}
                    resizeMode="contain"
                  />
                )}
                <View className="flex-1">
                  <View className="flex-row items-center">
                    <Text className="text-white font-p_medium_500 text-base">
                      {selectedToken
                        ? `${formatTokenAmount(selectedToken.balance || "0")} ${selectedToken.symbol}`
                        : "Select a token"}
                    </Text>
                    <Ionicons
                      name="chevron-down"
                      size={16}
                      color="white"
                      style={{ marginLeft: 8 }}
                    />
                  </View>
                  {selectedToken && (
                    <Text className="text-grey-100 font-p_regular_400 text-xs">
                      {selectedToken.value || "$0.00"}
                    </Text>
                  )}
                </View>
              </View>
              <Text className="text-grey-100 text-xs font-i_regular_400">
                ETN-SC
              </Text>
            </View>
          </TouchableOpacity>

          {selectedToken?.isLegacy && (
            <View className="rounded-xl px-3 py-2 mb-4 bg-[#EFEDCE1A] border border-champagne/40">
              <Text className="text-champagne text-xs font-i_regular_400">
                Legacy wrapped token — we recommend switching to canonical
                Hyperlane USDC or USDT.
              </Text>
            </View>
          )}

          {/* Recipient Input */}
          <Text className="text-white mt-2 mb-2 font-i_regular_400 text-sm">
            Recipient (@handle, email, or 0x address)
          </Text>
          <View className="relative mb-1">
            <TextInput
              placeholder="@handle, email, or 0x..."
              placeholderTextColor="#A5A5A5"
              className="rounded-xl p-4 pr-12 text-xs font-i_regular_400 bg-[#EFEDCE1F] border border-blue-100/50 text-white"
              value={recipientInput}
              onChangeText={setRecipientInput}
              multiline={false}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {recipientInput ? (
              <TouchableOpacity
                className="absolute right-3 top-3.5"
                onPress={() => setRecipientInput("")}
              >
                <Ionicons name="close-circle" size={20} color="#A5A5A5" />
              </TouchableOpacity>
            ) : null}
          </View>

          <View className="flex-row justify-between items-center mt-1 mb-3">
            <View className="flex-1 mr-2">
              {isResolvingRecipient ? (
                <Text className="text-blue-100 text-xs font-i_regular_400">
                  Looking up recipient...
                </Text>
              ) : resolvedRecipientAddress ? (
                <Text className="text-green text-xs font-i_medium_500">
                  {resolvedRecipientLabel
                    ? `${resolvedRecipientLabel} → ${formatAddress(resolvedRecipientAddress)}`
                    : `Verified: ${formatAddress(resolvedRecipientAddress)}`}
                </Text>
              ) : null}
            </View>

            <TouchableOpacity
              onPress={showAddressOptions}
              className="flex-row items-center"
            >
              <Ionicons
                name="qr-code-outline"
                size={16}
                color="#AAF1FF"
                style={{ marginRight: 6 }}
              />
              <Text className="text-xs font-i_regular_400 text-waterspout">
                Scan / Paste
              </Text>
            </TouchableOpacity>
          </View>

          {recentRecipients.length > 0 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              className="mb-4"
            >
              {recentRecipients.map((item) => {
                const label = item.handle
                  ? `@${item.handle}`
                  : formatAddress(item.walletAddress);
                return (
                  <TouchableOpacity
                    key={item.walletAddress}
                    onPress={() =>
                      setRecipientInput(
                        item.handle ? `@${item.handle}` : item.walletAddress
                      )
                    }
                    className="bg-secondary-200 border border-white/10 rounded-full px-3 py-1.5 mr-2"
                  >
                    <Text className="text-white text-xs font-b_medium_500">
                      {label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}

          {/* Amount Input */}
          <Text className="text-white mb-2 font-i_regular_400 text-sm">
            Amount
          </Text>
          <View className="relative">
            <TextInput
              placeholder="0.00"
              placeholderTextColor="#A5A5A5"
              className="rounded-xl p-4 pr-20 text-base font-p_medium_500 bg-[#EFEDCE1F] border border-blue-100/50 text-white"
              keyboardType="decimal-pad"
              value={amount}
              onChangeText={setAmount}
            />
            <TouchableOpacity
              onPress={onMaxPress}
              className="absolute right-3 top-3 bg-secondary-200 border border-blue-100/50 rounded-lg px-3 py-1.5"
            >
              <Text className="text-blue-100 text-xs font-b_semibold_600">
                MAX
              </Text>
            </TouchableOpacity>
          </View>

          {selectedToken && (
            <View className="flex-row justify-between mt-2 mb-4">
              <Text className="text-grey-100 text-xs font-i_regular_400">
                {isStablecoin
                  ? feeInclusive
                    ? "Fee mode: Fee Inclusive"
                    : "Fee mode: Fee on Top"
                  : "Standard native transfer"}
              </Text>
              <Text className="text-xs text-waterspout font-i_regular_400">
                Bal: {formatTokenAmount(selectedToken.balance || "0")}{" "}
                {selectedToken.symbol}
              </Text>
            </View>
          )}

          {/* Transaction Summary */}
          <View className="rounded-2xl p-4 mb-6 bg-[#EFEDCE1A]">
            <Text className="text-white text-xs font-p_medium_500 mb-2">
              Transfer Summary
            </Text>
            <View className="flex-row justify-between mb-2">
              <Text className="text-grey-100 text-xs font-i_regular_400">
                Network Gas
              </Text>
              <Text
                className={`text-xs font-i_medium_500 ${
                  isStablecoin ? "text-green" : "text-grey-100"
                }`}
              >
                {isStablecoin
                  ? "$0.00 (Covered by Ascent)"
                  : `≈ ${gasEstimate} ETN`}
              </Text>
            </View>
            {isStablecoin && (
              <View className="flex-row justify-between mb-2">
                <Text className="text-grey-100 text-xs font-i_regular_400">
                  Service Fee
                </Text>
                <Text className="text-grey-100 text-xs font-i_regular_400">
                  {feePercentLabel} (capped at $1.50)
                </Text>
              </View>
            )}
            <View className="flex-row justify-between">
              <Text className="text-grey-100 text-xs font-i_regular_400">
                Estimated Time
              </Text>
              <Text className="text-grey-100 text-xs font-i_regular_400">
                ≈ 5s
              </Text>
            </View>
          </View>

          <View className="flex-1" />

          {error && (
            <Text className="text-destructive text-sm text-center mb-4 font-i_regular_400">
              {error}
            </Text>
          )}

          <GradientButton
            colors={["#EFEDCE", "#5CC6FF"]}
            onPress={onPreview}
            disabled={!selectedToken || !resolvedRecipientAddress || !amount}
          >
            <Text className="text-blue-200 font-b_semibold_600">
              Preview Transaction
            </Text>
          </GradientButton>

          <Text className="text-grey-100 text-center text-xs mb-3 mt-3 font-i_regular_400">
            Self-custodial. Confirmed on-chain on Electroneum.
          </Text>
        </ScrollView>
      </View>

      <QRCodeScanner
        visible={showQRScanner}
        onClose={() => setShowQRScanner(false)}
        onScanSuccess={handleQRScanSuccess}
      />
    </>
  );
};

export default SendTokenForm;
