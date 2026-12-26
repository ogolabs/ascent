import React, { useState, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Alert,
  Share,
  Image,
  Modal,
  TextInput,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import SimpleLineIcons from "@expo/vector-icons/SimpleLineIcons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as Clipboard from "expo-clipboard";
import * as Sharing from "expo-sharing";
import { captureRef } from "react-native-view-shot";
import QRCode from "react-native-qrcode-svg";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useAuth } from "@/contexts/AuthContext";
import { getActiveChain } from "@/constants/chains";
import {
  fetchUserProfile,
  reserveUserHandle,
  type UserProfileData,
} from "@/services/walletApi";
import { setSystemPromptActive } from "@/utils/appLockGuard";
import GradientButton from "@/components/GradientButton";
import {
  PaymentLinkModal,
  type PaymentLinkMode,
} from "@/components/PaymentLinkModal";

export default function Receive() {
  const [copied, setCopied] = useState(false);
  const [copiedHandle, setCopiedHandle] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [showHandleModal, setShowHandleModal] = useState(false);
  const [showPaymentLinkModal, setShowPaymentLinkModal] = useState(false);
  const [paymentLinkMode, setPaymentLinkMode] =
    useState<PaymentLinkMode>("fund");
  const [handleInput, setHandleInput] = useState("");
  const [localClaimedHandle, setLocalClaimedHandle] = useState<string | null>(
    null
  );
  const [isSavingHandle, setIsSavingHandle] = useState(false);
  const qrCodeRef = useRef<any>(null);

  const queryClient = useQueryClient();
  const { user, getAccessToken } = useAuth();
  const activeChain = getActiveChain();

  const walletAccount = user?.linked_accounts.find(
    (account) => account.type === "wallet"
  );
  const walletAddress = walletAccount?.address ?? "";
  const profileQueryKey = ["userProfile", walletAddress] as const;

  const { data: profile, isLoading: isLoadingProfile } =
    useQuery<UserProfileData | null>({
      queryKey: profileQueryKey,
      enabled: Boolean(walletAddress),
      staleTime: 60_000,
      queryFn: async () => fetchUserProfile(await getAccessToken()),
    });

  const claimedHandle = localClaimedHandle ?? profile?.handle ?? null;

  const handleCopyAddress = async () => {
    if (!walletAddress) return;
    await Clipboard.setStringAsync(walletAddress);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyHandle = async () => {
    if (!claimedHandle) return;
    await Clipboard.setStringAsync(`@${claimedHandle}`);
    setCopiedHandle(true);
    setTimeout(() => setCopiedHandle(false), 2000);
  };

  const handleClaimHandle = async () => {
    setIsSavingHandle(true);
    try {
      const token = await getAccessToken();
      const result = await reserveUserHandle(token, handleInput);
      setLocalClaimedHandle(result.handle);
      queryClient.setQueryData<UserProfileData | null>(
        profileQueryKey,
        (prev) => (prev ? { ...prev, handle: result.handle } : prev)
      );
      void queryClient.invalidateQueries({ queryKey: profileQueryKey });
      setShowHandleModal(false);
      Alert.alert(
        "Handle Saved",
        `People can now send to you using @${result.handle}.`
      );
    } catch (error) {
      Alert.alert(
        "Could Not Save Handle",
        error instanceof Error ? error.message : "Please try another handle."
      );
    } finally {
      setIsSavingHandle(false);
    }
  };

  const handleShareQR = async () => {
    if (isCapturing) return;
    setIsCapturing(true);

    try {
      await new Promise((resolve) => setTimeout(resolve, 250));
      const uri = await captureRef(qrCodeRef, {
        format: "png",
        quality: 1.0,
        result: "tmpfile",
      });

      if (await Sharing.isAvailableAsync()) {
        setSystemPromptActive(true);
        try {
          await Sharing.shareAsync(uri, {
            mimeType: "image/png",
            dialogTitle: "Ascent Wallet QR Code",
          });
        } finally {
          setSystemPromptActive(false);
        }
      } else {
        setSystemPromptActive(true);
        try {
          await Share.share({
            url: uri,
            title: "Ascent Wallet QR Code",
          });
        } finally {
          setSystemPromptActive(false);
        }
      }
    } catch {
      Alert.alert("Error", "Failed to share QR code. Please try again.");
    } finally {
      setIsCapturing(false);
    }
  };

  return (
    <SafeAreaView
      edges={["top", "bottom", "left", "right"]}
      className="flex-1 pt-4 px-4 bg-primary"
    >
      {/* Header */}
      <View className="flex-row items-center justify-between pt-2 pb-4">
        <TouchableOpacity
          className="w-10 h-10 justify-center items-center"
          onPress={() => router.back()}
        >
          <Ionicons name="chevron-back" size={24} color="white" />
        </TouchableOpacity>
        <Text className="text-lg font-p_semibold_600 text-white">
          Receive Tokens
        </Text>
        <View className="w-10" />
      </View>

      {/* Main Content */}
      <View className="flex-1 items-center justify-between pb-6">
        {/* Capturable QR Card */}
        <View
          ref={qrCodeRef}
          collapsable={false}
          className="w-full items-center rounded-3xl px-5 py-6 bg-primary"
        >
          <View className="w-48 h-14 overflow-hidden items-center justify-center mb-2">
            <Image
              source={require("../../assets/images/full-logo-white.png")}
              style={{ width: 180, height: 180 }}
              resizeMode="contain"
            />
          </View>

          <Text className="text-xs text-grey-100 font-i_regular_400 mb-4">
            {activeChain.name} ({activeChain.id})
          </Text>

          <View className="bg-[#EFEDCE1A] rounded-2xl p-3 mb-5 border border-white/10">
            <QRCode
              value={
                walletAddress || "0x0000000000000000000000000000000000000000"
              }
              size={196}
              color="#2BA3EC"
              backgroundColor="transparent"
              quietZone={10}
              ecl="M"
            />
          </View>

          {claimedHandle ? (
            <View className="items-center mb-3">
              <TouchableOpacity
                onPress={() => void handleCopyHandle()}
                activeOpacity={0.75}
                className="flex-row items-center bg-secondary-200 border border-blue-100/40 rounded-full px-4 py-1.5"
              >
                <Text className="text-blue-100 text-sm font-b_semibold_600 mr-1.5">
                  @{claimedHandle}
                </Text>
                <Ionicons
                  name={copiedHandle ? "checkmark-outline" : "copy-outline"}
                  size={14}
                  color={copiedHandle ? "#34C759" : "#5CC6FF"}
                />
                {copiedHandle ? (
                  <Text className="text-green text-xs font-b_semibold_600 ml-1">
                    Copied
                  </Text>
                ) : null}
              </TouchableOpacity>
              <Text className="text-grey-100 text-[11px] font-i_regular_400 mt-1.5 text-center">
                Username & email are for Ascent internal transfers only
              </Text>
            </View>
          ) : isLoadingProfile ? (
            <View className="h-8 justify-center mb-3">
              <ActivityIndicator size="small" color="#5CC6FF" />
            </View>
          ) : (
            <TouchableOpacity
              onPress={() => setShowHandleModal(true)}
              className="mb-3"
            >
              <Text className="text-waterspout text-xs font-b_medium_500 underline">
                Claim your @handle
              </Text>
            </TouchableOpacity>
          )}

          <View className="w-full bg-[#EFEDCE1A] rounded-xl px-4 py-3 mb-4">
            <Text
              selectable
              className="text-grey text-xs text-center font-i_light_300"
            >
              {walletAddress || "Setting up wallet..."}
            </Text>
          </View>

          <Text className="text-grey-100 text-xs font-i_regular_400 text-center leading-5 px-2">
            Only send Hyperlane <Text className="text-white">USDC</Text> or{" "}
            <Text className="text-white">USDT</Text> on {activeChain.name}.
            Sending unsupported assets may cause permanent loss.
          </Text>
        </View>

        {/* Actions */}
        <View className="w-full">
          <GradientButton
            onPress={() => void handleCopyAddress()}
            colors={["#EFEDCE", "#5CC6FF"]}
            style={{ width: "100%", marginBottom: 12 }}
          >
            <Text className="text-blue-200 font-b_semibold_600">
              {copied ? "Copied!" : "Copy Address"}
            </Text>
          </GradientButton>

          <LinearGradient
            colors={["#5CC6FF", "#EFEDCE"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={{ borderRadius: 12, padding: 1 }}
          >
            <TouchableOpacity
              onPress={() => void handleShareQR()}
              disabled={isCapturing}
              className="w-full bg-primary flex-row items-center justify-center py-3 px-6 rounded-xl"
              style={{ opacity: isCapturing ? 0.7 : 1 }}
            >
              <SimpleLineIcons name="share-alt" size={20} color="white" />
              <Text className="text-white text-base font-b_medium_500 ml-3">
                {isCapturing ? "Sharing..." : "Share QR"}
              </Text>
            </TouchableOpacity>
          </LinearGradient>

          <View className="flex-row gap-2.5 w-full mt-3">
            <TouchableOpacity
              onPress={() => {
                setPaymentLinkMode("fund");
                setShowPaymentLinkModal(true);
              }}
              activeOpacity={0.8}
              className="flex-1 bg-[#EFEDCE1A] border border-blue-100/30 rounded-xl py-3 px-3 flex-row items-center justify-center gap-1.5"
            >
              <Ionicons
                name="arrow-down-circle-outline"
                size={17}
                color="#5CC6FF"
              />
              <Text className="text-blue-100 text-xs font-b_semibold_600">
                Fund from Chain
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setPaymentLinkMode("request");
                setShowPaymentLinkModal(true);
              }}
              activeOpacity={0.8}
              className="flex-1 bg-[#EFEDCE1A] border border-white/10 rounded-xl py-3 px-3 flex-row items-center justify-center gap-1.5"
            >
              <Ionicons name="link-outline" size={17} color="#EFEDCE" />
              <Text className="text-champagne text-xs font-b_semibold_600">
                Payment Link
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <PaymentLinkModal
        visible={showPaymentLinkModal}
        recipientAddress={walletAddress}
        initialMode={paymentLinkMode}
        onClose={() => setShowPaymentLinkModal(false)}
      />

      {/* Claim @handle Modal */}
      <Modal
        visible={showHandleModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowHandleModal(false)}
      >
        <View className="flex-1 bg-black/70 justify-center items-center px-5">
          <View className="w-full bg-[#1E2A4A] rounded-3xl p-6 border border-white/10">
            <Text className="text-white text-lg font-p_semibold_600 text-center mb-2">
              Claim Your @handle
            </Text>
            <Text className="text-grey text-xs font-i_regular_400 text-center mb-5">
              Choose 3–24 lowercase letters, numbers, or underscores so friends
              can pay you easily.
            </Text>

            <TextInput
              value={handleInput}
              onChangeText={setHandleInput}
              placeholder="e.g. amina_yusuf"
              placeholderTextColor="#A5A5A5"
              autoCapitalize="none"
              autoCorrect={false}
              className="rounded-xl p-4 text-sm font-i_regular_400 bg-[#EFEDCE1F] border border-blue-100 text-white mb-5"
            />

            <GradientButton
              onPress={() => void handleClaimHandle()}
              disabled={isSavingHandle || handleInput.trim().length < 3}
              colors={["#EFEDCE", "#5CC6FF"]}
              style={{ width: "100%", marginBottom: 12 }}
            >
              {isSavingHandle ? (
                <ActivityIndicator color="#050C1B" />
              ) : (
                <Text className="text-blue-200 font-b_semibold_600">
                  Save @handle
                </Text>
              )}
            </GradientButton>

            <TouchableOpacity onPress={() => setShowHandleModal(false)}>
              <Text className="text-grey text-center text-sm underline">
                Cancel
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
