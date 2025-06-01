import React, { useState, useRef } from "react";
import {
  View,
  Text,
  SafeAreaView,
  TouchableOpacity,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import SimpleLineIcons from "@expo/vector-icons/SimpleLineIcons";
import * as Clipboard from "expo-clipboard";
import * as Sharing from "expo-sharing";
import { captureRef } from "react-native-view-shot";
import QRCode from "react-native-qrcode-svg";
import { usePrivy } from "@privy-io/expo";
import { WalletAccount } from "@/types/types";
import GradientButton from "@/components/GradientButton";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { useTheme } from "@/contexts/ThemeContext";

export default function Receive() {
  const [copied, setCopied] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const navigation = useNavigation();
  const qrCodeRef = useRef(null);

  const { lightMode } = useTheme();

  // Privy hook
  const { user } = usePrivy();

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
    if (isCapturing) return; // Prevent multiple simultaneous captures

    try {
      setIsCapturing(true);

      if (!qrCodeRef.current) {
        Alert.alert("Error", "QR code not ready. Please try again.");
        return;
      }

      // small delay to ensure the view is fully rendered
      await new Promise((resolve) => setTimeout(resolve, 100));

      // Capture QR code as image with error handling
      const uri = await captureRef(qrCodeRef.current, {
        format: "png",
        quality: 1,
        result: "tmpfile", // Use tmpfile for better compatibility
      });

      // Check if sharing is available
      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert("Sharing not available on your device");
        return;
      }

      // Share the QR code image directly (no need to move file)
      await Sharing.shareAsync(uri, {
        dialogTitle: "Share Wallet Address",
        mimeType: "image/png",
        UTI: "public.png",
      });
    } catch (error) {
      console.error("Error sharing QR code:", error);
      Alert.alert("Error", "Unable to share QR code. Please try again.");
    } finally {
      setIsCapturing(false);
    }
  };

  const QRCodeComponent = () => (
    <View
      className="justify-center items-center"
      ref={qrCodeRef}
      collapsable={false} // prevents React Native from optimizing away the view
    >
      {/* Wallet Info */}
      <View className="items-center mb-7">
        <Text className="text-sm text-grey-100">
          Network: Electroneum Blockchain
        </Text>
      </View>
      <View className="bg-[#EFEDCE1A] rounded-2xl p-1 mb-16 shadow-2xl shadow-grey/50">
        <QRCode
          value={walletAddress}
          size={200}
          color="#2BA3EC"
          backgroundColor="transparent"
          quietZone={10}
          ecl="M"
        />
      </View>

      {/* Wallet Address */}
      <View className="w-full bg-[#EFEDCE1A] rounded-xl px-12 py-3 mb-9 shadow-2xl shadow-grey/30">
        <Text className="text-grey-100 text-xs text-center font-i_light_300">
          {walletAddress}
        </Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView className={`flex-1 pt-6 px-4 ${lightMode ? 'bg-light-background' : 'bg-light-text'}`}>
      {/* Header */}
      <View className="pt-2 pb-11">
        <TouchableOpacity
          className="w-10 h-10 justify-center items-center"
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="chevron-back" size={24} color="white" />
        </TouchableOpacity>
      </View>

      {/* Main Content */}
      <View className="flex-1 items-center">
        {/* Title */}
        <Text className={`text-lg font-p_semibold_600 mb-7 ${lightMode ? "text-primary": "text-white"}`}>
          Receive Token
        </Text>

        {/* QR Code and wallet info*/}
        <QRCodeComponent />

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

          {/* Share QR Button with Gradient Border */}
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
        {/* Warning Text */}
        <Text className="text-grey-100 text-xs font-i_regular_400 text-left mt-3 px-4 leading-5">
          <Text className="text-red-600">Important Notice! </Text>This address works only with the Electroneum blockchain. Double-check
          that your exchange or wallet supports Electroneum before sending
          funds, or you may lose them permanently.
        </Text>
      </View>
    </SafeAreaView>
  );
}
