import React, { useState, useRef } from "react";
import { Text, View, TouchableOpacity, Share, Alert, Image } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AntDesign from "@expo/vector-icons/AntDesign";
import { captureRef } from "react-native-view-shot";
import * as Sharing from "expo-sharing";
import { LinearGradient } from "expo-linear-gradient";
import { SuccessScreenProps } from "@/types/interfaces";
import { formatAddress } from "@/utils/walletUtils";
import { copyToClipboard } from "@/utils/utils";
import GradientButton from "@/components/GradientButton";

const SuccessScreen: React.FC<SuccessScreenProps> = ({
  amount,
  selectedToken,
  recipientAddress,
  recipientLabel,
  txHash,
  serviceFeeHash,
  feeBreakdown,
  onBack,
  onViewExplorer,
}) => {
  const screenshotRef = useRef<any>(null);
  const [isCapturingScreenshot, setIsCapturingScreenshot] = useState(false);

  const isStablecoin = selectedToken.symbol !== "ETN";

  const handleCopyTxHash = async () => {
    if (!txHash) return;
    await copyToClipboard(txHash);
    Alert.alert("Copied", "Transaction ID copied to clipboard.");
  };

  const handleShare = async () => {
    if (isCapturingScreenshot) return;
    setIsCapturingScreenshot(true);

    try {
      await new Promise((resolve) => setTimeout(resolve, 250));
      const uri = await captureRef(screenshotRef, {
        format: "png",
        quality: 1.0,
        result: "tmpfile",
      });

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: "image/png",
          dialogTitle: "Ascent Transaction Receipt",
        });
      } else {
        await Share.share({
          url: uri,
          title: "Ascent Transaction Receipt",
        });
      }
    } catch {
      Alert.alert("Error", "Failed to share receipt. Please try again.");
    } finally {
      setIsCapturingScreenshot(false);
    }
  };

  return (
    <View className="flex-1 px-6 pt-12 pb-6 bg-primary">
      <TouchableOpacity onPress={onBack} className="mb-4">
        <AntDesign name="left" size={24} color="white" />
      </TouchableOpacity>

      {/* Capturable Branded Receipt */}
      <View
        ref={screenshotRef}
        className="flex-1 items-center justify-center rounded-3xl px-4 py-6 bg-primary"
        collapsable={false}
      >
        <Image
          source={require("../../assets/images/full-logo-white.png")}
          className="w-36 h-10 mb-5"
          resizeMode="contain"
        />

        <Ionicons name="checkmark-circle" size={84} color="#34C759" />

        <Text className="text-white text-2xl font-p_bold_700 mt-3 mb-1 text-center">
          Payment Sent!
        </Text>
        <Text className="text-grey text-sm text-center mb-6 font-i_regular_400">
          {feeBreakdown?.recipientReceives || amount} {selectedToken.symbol}{" "}
          delivered on Electroneum.
        </Text>

        <View className="rounded-2xl p-5 bg-[#EFEDCE1A] w-full">
          <View className="flex-row justify-between items-center mb-3">
            <Text className="text-grey text-xs font-i_regular_400">
              Recipient
            </Text>
            <Text className="text-white text-xs font-p_medium_500">
              {recipientLabel
                ? `${recipientLabel} (${formatAddress(recipientAddress)})`
                : formatAddress(recipientAddress)}
            </Text>
          </View>

          <View className="flex-row justify-between items-center mb-3">
            <Text className="text-grey text-xs font-i_regular_400">
              Amount Delivered
            </Text>
            <Text className="text-white text-xs font-p_semibold_600">
              {feeBreakdown?.recipientReceives || amount} {selectedToken.symbol}
            </Text>
          </View>

          <View className="flex-row justify-between items-center mb-3">
            <Text className="text-grey text-xs font-i_regular_400">
              Network Gas
            </Text>
            <Text
              className={`text-xs font-p_medium_500 ${
                isStablecoin ? "text-green" : "text-white"
              }`}
            >
              {isStablecoin
                ? "$0.00 (Covered by Ascent)"
                : `${feeBreakdown?.networkFee || "0.00"} ETN`}
            </Text>
          </View>

          {isStablecoin && feeBreakdown && (
            <>
              <View className="flex-row justify-between items-center mb-3">
                <Text className="text-grey text-xs font-i_regular_400">
                  Service Fee ({feeBreakdown.feeInclusive ? "Inclusive" : "On Top"})
                </Text>
                <Text className="text-white text-xs font-p_medium_500">
                  {feeBreakdown.serviceFee} {selectedToken.symbol}
                </Text>
              </View>
              <View className="flex-row justify-between items-center mb-3">
                <Text className="text-grey text-xs font-i_regular_400">
                  Total Deducted
                </Text>
                <Text className="text-champagne text-xs font-p_semibold_600">
                  {feeBreakdown.totalUserDebit} {selectedToken.symbol}
                </Text>
              </View>
            </>
          )}

          <View className="flex-row justify-between items-center mb-3">
            <Text className="text-grey text-xs font-i_regular_400">Status</Text>
            <Text className="text-green text-xs font-p_medium_500">
              Submitted On-Chain
            </Text>
          </View>

          {txHash ? (
            <View className="flex-row justify-between items-center">
              <Text className="text-grey text-xs font-i_regular_400">
                Transaction ID
              </Text>
              <View className="flex-row items-center">
                <Text className="text-white text-xs font-p_regular_400 mr-2">
                  {txHash.slice(0, 6)}...{txHash.slice(-4)}
                </Text>
                <TouchableOpacity onPress={() => void handleCopyTxHash()}>
                  <Text className="text-green text-xs font-b_semibold_600">
                    Copy
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : null}

          {serviceFeeHash ? (
            <View className="flex-row justify-between items-center mt-2">
              <Text className="text-grey text-[11px] font-i_regular_400">
                Fee Receipt
              </Text>
              <Text className="text-grey-100 text-[11px] font-p_regular_400">
                {serviceFeeHash.slice(0, 6)}...{serviceFeeHash.slice(-4)}
              </Text>
            </View>
          ) : null}
        </View>
      </View>

      {/* Actions */}
      <View className="mt-4">
        <View className="flex-row mb-4 gap-3">
          {txHash ? (
            <LinearGradient
              colors={["#5CC6FF", "#EFEDCE"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={{ borderRadius: 12, padding: 1, flex: 1 }}
            >
              <TouchableOpacity
                onPress={onViewExplorer}
                className="bg-primary flex-row items-center justify-center py-3 rounded-xl"
              >
                <Ionicons name="open-outline" size={18} color="white" />
                <Text className="text-white text-xs font-b_medium_500 ml-2">
                  Explorer
                </Text>
              </TouchableOpacity>
            </LinearGradient>
          ) : null}

          <LinearGradient
            colors={["#EFEDCE", "#5CC6FF"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={{ borderRadius: 12, padding: 1, flex: 1 }}
          >
            <TouchableOpacity
              onPress={() => void handleShare()}
              disabled={isCapturingScreenshot}
              className="bg-primary flex-row items-center justify-center py-3 rounded-xl"
              style={{ opacity: isCapturingScreenshot ? 0.7 : 1 }}
            >
              <AntDesign name="share-alt" size={18} color="white" />
              <Text className="text-white text-xs font-b_medium_500 ml-2">
                {isCapturingScreenshot ? "Sharing..." : "Share Receipt"}
              </Text>
            </TouchableOpacity>
          </LinearGradient>
        </View>

        <GradientButton
          onPress={onBack}
          colors={["#EFEDCE", "#5CC6FF"]}
          style={{ width: "100%" }}
        >
          <Text className="text-blue-200 font-b_semibold_600">Done</Text>
        </GradientButton>
      </View>
    </View>
  );
};

export default SuccessScreen;
