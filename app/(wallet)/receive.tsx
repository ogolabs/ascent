import React, { useState, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Alert,
  Share,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import SimpleLineIcons from "@expo/vector-icons/SimpleLineIcons";
import * as Clipboard from "expo-clipboard";
import * as Sharing from "expo-sharing";
import { captureRef } from "react-native-view-shot";
import QRCode from "react-native-qrcode-svg";
import { router } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";
import { WalletAccount } from "@/types/types";
import GradientButton from "@/components/GradientButton";
import { LinearGradient } from "expo-linear-gradient";

export default function Receive() {
  const [copied, setCopied] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const qrCodeRef = useRef(null);

  const { user } = useAuth();

  // Wallet Account Data
  const walletAccount = user?.linked_accounts.find(
    (account) => account.type === "wallet"
  ) as WalletAccount | undefined;
  const walletAddress = walletAccount?.address as string;

  const handleCopyAddress = async () => {
    await Clipboard.setStringAsync(walletAddress);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShareQR = async () => {
    if (isCapturing) return;
    
    setIsCapturing(true);
    
    try {
      // Add a small delay to ensure content is fully rendered
      await new Promise(resolve => setTimeout(resolve, 300));
      
      // Capture screenshot
      const uri = await captureRef(qrCodeRef, {
        format: 'png',
        quality: 1.0,
        result: 'tmpfile',
      });

      // Check if sharing is available
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'image/png',
          dialogTitle: 'ETN Wallet Address QR Code',
        });
      } else {
        // Fallback to native share if expo-sharing is not available
        await Share.share({
          url: uri,
          title: 'ETN Wallet Address QR Code',
        });
      }
    } catch (error) {
      console.error('QR code share failed:', error);
      Alert.alert('Error', 'Failed to share QR code. Please try again.');
    } finally {
      setIsCapturing(false);
    }
  };

  const qrCodeSection = (
    <View
      className="justify-center items-center"
      ref={qrCodeRef}
      style={{
        backgroundColor: "#0F214D",
        paddingHorizontal: 16,
        paddingVertical: 20,
        minHeight: 500,
      }}
      collapsable={false}
    >
      {/* Wallet Info */}
      <View className="items-center mb-7">
        <Text className="text-sm text-grey-100">
          Network: ETN-SC (ETNevm)
        </Text>
      </View>
      <View className="bg-[#EFEDCE1A] rounded-2xl p-1 mb-16 shadow-2xl shadow-grey/50">
        <QRCode
          value={walletAddress || "0x0000000000000000000000000000000000000000"}
          size={200}
          color="#2BA3EC"
          backgroundColor="transparent"
          quietZone={10}
          ecl="M"
        />
      </View>

      {/* Wallet Address */}
      <View className="w-full bg-[#EFEDCE1A] rounded-xl px-12 py-3 mb-6 shadow-2xl shadow-grey/30">
        <Text className="text-grey-100 text-xs text-center font-i_light_300">
          {walletAddress}
        </Text>
      </View>

      {/* Warning Text */}
      <View className="px-4">
        <Text className="text-grey-100 text-xs font-i_regular_400 text-center leading-5">
          <Text className="text-red-600">Important Notice! </Text>This is a wallet address for a user on Ascent app. This address works only with the Electroneum blockchain.
          Only send supported assets such as USDC, USDT, and ETN on the
          Electroneum Smart Chain (52014) to this address. Sending unsupported
          assets may result in permanent loss.
        </Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView className="flex-1 pt-6 px-4 bg-primary">
      {/* Header */}
      <View className="pt-2 pb-11">
        <TouchableOpacity
          className="w-10 h-10 justify-center items-center"
          onPress={() => router.back()}
        >
          <Ionicons name="chevron-back" size={24} color="white" />
        </TouchableOpacity>
      </View>

      {/* Main Content */}
      <View className="flex-1 items-center">
        {/* Title */}
        <Text className="text-lg font-p_semibold_600 text-white">
          Receive Token
        </Text>

        {/* QR Code and wallet info*/}
        {qrCodeSection}

        {/* Action Buttons */}
        <View className="w-full">
          {/* Copy Address Button */}
          <GradientButton
            onPress={handleCopyAddress}
            colors={["#EFEDCE", "#5CC6FF"]}
            style={{ width: "100%", marginBottom: 16 }}
          >
            <Text className="text-blue-200 font-b_semibold_600">
              {copied ? "Copied!" : "Copy Address"}
            </Text>
          </GradientButton>

          {/* Share QR Button */}
          <View className="w-full mt-2">
            <LinearGradient
              colors={["#5CC6FF", "#EFEDCE"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={{ borderRadius: 10, padding: 0.5 }}
            >
              <TouchableOpacity
                onPress={handleShareQR}
                disabled={isCapturing}
                className="w-full bg-transparent flex-row items-center justify-center py-3 px-6 rounded-xl"
                style={{
                  backgroundColor: "#0F214D",
                  opacity: isCapturing ? 0.7 : 1,
                }}
              >
                <SimpleLineIcons name="share-alt" size={24} color="white" />
                <Text className="text-white text-base font-b_medium_500 ml-3">
                  {isCapturing ? "Sharing..." : "Share QR"}
                </Text>
              </TouchableOpacity>
            </LinearGradient>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}