import React, { useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Modal,
  Share,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { parseUnits } from "viem";
import GradientButton from "@/components/GradientButton";
import { useAuth } from "@/contexts/AuthContext";
import { createHyperlanePaymentIntent } from "@/services/hyperlaneApi";
import { setSystemPromptActive } from "@/utils/appLockGuard";

const SHARE_BASE_URL = (
  process.env.EXPO_PUBLIC_PAYMENT_LINK_BASE_URL?.trim() ||
  "https://ascentwallet.com"
).replace(/\/+$/, "");

type LinkTokenSymbol = "USDC" | "USDT";
export type PaymentLinkMode = "fund" | "request";

const CHAINS_BY_TOKEN: Record<LinkTokenSymbol, string[]> = {
  USDC: ["base", "ethereum", "avalanche"],
  USDT: ["ethereum"],
};

interface PaymentLinkModalProps {
  visible: boolean;
  recipientAddress: string;
  initialMode?: PaymentLinkMode;
  onClose: () => void;
}

export const PaymentLinkModal: React.FC<PaymentLinkModalProps> = ({
  visible,
  recipientAddress,
  initialMode = "request",
  onClose,
}) => {
  const { getAccessToken } = useAuth();
  const [draftMode, setDraftMode] = useState<PaymentLinkMode | null>(null);
  const [symbol, setSymbol] = useState<LinkTokenSymbol>("USDC");
  const [sourceChain, setSourceChain] = useState("base");
  const [amount, setAmount] = useState("");
  const [memo, setMemo] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdUrl, setCreatedUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const mode = draftMode ?? initialMode;
  const isFund = mode === "fund";
  const availableChains = CHAINS_BY_TOKEN[symbol];

  const handleSelectToken = (next: LinkTokenSymbol) => {
    setSymbol(next);
    if (!CHAINS_BY_TOKEN[next].includes(sourceChain)) {
      setSourceChain(CHAINS_BY_TOKEN[next][0]);
    }
    setError(null);
  };

  const resetAndClose = () => {
    setDraftMode(null);
    setAmount("");
    setMemo("");
    setError(null);
    setCreatedUrl(null);
    setCopied(false);
    onClose();
  };

  const handleCreate = async () => {
    const cleaned = amount.trim();
    if (!/^\d+(\.\d{1,6})?$/.test(cleaned) || Number(cleaned) <= 0) {
      setError("Enter a valid positive amount.");
      return;
    }
    if (!recipientAddress) {
      setError("Your wallet address isn't ready yet.");
      return;
    }

    setIsCreating(true);
    setError(null);
    try {
      const token = await getAccessToken();
      const amountBaseUnits = parseUnits(cleaned, 6).toString();
      const res = await createHyperlanePaymentIntent(token, {
        symbol,
        sourceChain,
        amountBaseUnits,
        recipientAddress,
        ...(memo.trim() ? { memo: memo.trim() } : {}),
        expiresInHours: 72,
      });
      setCreatedUrl(`${SHARE_BASE_URL}/pay/${res.intentCode}`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "We couldn't create that link right now."
      );
    } finally {
      setIsCreating(false);
    }
  };

  const handleCopy = async () => {
    if (!createdUrl) return;
    await Clipboard.setStringAsync(createdUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async () => {
    if (!createdUrl) return;
    setSystemPromptActive(true);
    try {
      const chainLabel =
        sourceChain.charAt(0).toUpperCase() + sourceChain.slice(1);
      await Share.share({
        message: isFund
          ? `Fund my Ascent wallet with ${amount.trim()} ${symbol} from ${chainLabel}: ${createdUrl}`
          : `Pay me ${amount.trim()} ${symbol} from ${chainLabel} on Ascent: ${createdUrl}`,
        title: isFund ? "Fund Ascent Wallet" : "Ascent Payment Request",
      });
    } finally {
      setSystemPromptActive(false);
    }
  };

  const handleOpenBrowser = async () => {
    if (!createdUrl) return;
    setSystemPromptActive(true);
    try {
      await Linking.openURL(createdUrl);
    } finally {
      setSystemPromptActive(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={resetAndClose}
    >
      <View className="flex-1 bg-black/70 justify-center items-center px-5">
        <View className="w-full bg-[#1E2A4A] rounded-3xl p-6 border border-white/10">
          <View className="flex-row items-center justify-between mb-2">
            <Text className="text-white text-lg font-p_semibold_600">
              {isFund ? "Fund from Another Chain" : "Payment Request Link"}
            </Text>
            <TouchableOpacity onPress={resetAndClose} className="p-1">
              <Ionicons name="close" size={22} color="#A5A5A5" />
            </TouchableOpacity>
          </View>
          <Text className="text-grey text-xs font-i_regular_400 mb-3">
            {isFund
              ? "Bridge USDC or USDT from your external wallet on Base, Ethereum, or Avalanche directly into your Ascent Electroneum balance."
              : "Create a shareable link so someone can pay you directly from another network into your Electroneum wallet."}
          </Text>

          {!createdUrl ? (
            <View className="flex-row bg-primary/60 rounded-xl p-1 mb-4 border border-white/10">
              {(["fund", "request"] as PaymentLinkMode[]).map((item) => (
                <TouchableOpacity
                  key={item}
                  onPress={() => setDraftMode(item)}
                  className={`flex-1 py-2 rounded-lg items-center ${
                    mode === item ? "bg-secondary-200" : ""
                  }`}
                >
                  <Text
                    className={`text-xs font-b_semibold_600 ${
                      mode === item ? "text-blue-100" : "text-grey-100"
                    }`}
                  >
                    {item === "fund" ? "Fund My Wallet" : "Request Payment"}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          ) : null}

          {createdUrl ? (
            <View>
              <View className="bg-secondary-200 border border-blue-100/30 rounded-2xl p-4 mb-4">
                <Text className="text-champagne text-lg font-p_bold_700 mb-1">
                  {amount.trim()} {symbol}
                </Text>
                <Text className="text-grey-100 text-xs font-i_regular_400 mb-2 capitalize">
                  From {sourceChain} → Electroneum
                </Text>
                <Text
                  selectable
                  numberOfLines={2}
                  className="text-white text-xs font-i_medium_500 bg-[#EFEDCE1A] rounded-xl px-3 py-2"
                >
                  {createdUrl}
                </Text>
              </View>

              <GradientButton
                onPress={() => void handleOpenBrowser()}
                colors={["#EFEDCE", "#5CC6FF"]}
                style={{ width: "100%", marginBottom: 10 }}
              >
                <View className="flex-row items-center justify-center gap-1.5">
                  <Ionicons name="open-outline" size={16} color="#050C1B" />
                  <Text className="text-blue-200 font-b_semibold_600">
                    Open in Browser
                  </Text>
                </View>
              </GradientButton>

              <View className="flex-row gap-2 mb-3">
                <TouchableOpacity
                  onPress={() => void handleCopy()}
                  className="flex-1 bg-[#EFEDCE1A] border border-white/10 rounded-xl py-3 flex-row items-center justify-center gap-1.5"
                >
                  <Ionicons
                    name={copied ? "checkmark-outline" : "copy-outline"}
                    size={16}
                    color={copied ? "#34C759" : "#5CC6FF"}
                  />
                  <Text
                    className={`text-sm font-b_semibold_600 ${
                      copied ? "text-green" : "text-blue-100"
                    }`}
                  >
                    {copied ? "Copied" : "Copy Link"}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => void handleShare()}
                  className="flex-1 bg-[#EFEDCE1A] border border-white/10 rounded-xl py-3 flex-row items-center justify-center gap-1.5"
                >
                  <Ionicons name="share-outline" size={16} color="#EFEDCE" />
                  <Text className="text-champagne text-sm font-b_semibold_600">
                    Share
                  </Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity onPress={resetAndClose} className="py-2">
                <Text className="text-grey text-center text-sm">Done</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View>
              <Text className="text-grey-100 text-xs font-i_medium_500 mb-1.5">
                Token
              </Text>
              <View className="flex-row gap-2 mb-3">
                {(["USDC", "USDT"] as LinkTokenSymbol[]).map((item) => (
                  <TouchableOpacity
                    key={item}
                    onPress={() => handleSelectToken(item)}
                    className={`flex-1 py-2.5 rounded-xl border items-center ${
                      symbol === item
                        ? "bg-secondary-200 border-blue-100"
                        : "bg-[#EFEDCE1A] border-white/10"
                    }`}
                  >
                    <Text className="text-white text-sm font-b_semibold_600">
                      {item}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text className="text-grey-100 text-xs font-i_medium_500 mb-1.5">
                {isFund ? "Source Network" : "Payer Network"}
              </Text>
              <View className="flex-row gap-2 mb-3">
                {availableChains.map((chain) => (
                  <TouchableOpacity
                    key={chain}
                    onPress={() => setSourceChain(chain)}
                    className={`flex-1 py-2 rounded-xl border items-center ${
                      sourceChain === chain
                        ? "bg-secondary-200 border-blue-100"
                        : "bg-[#EFEDCE1A] border-white/10"
                    }`}
                  >
                    <Text className="text-white text-xs font-b_semibold_600 capitalize">
                      {chain}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text className="text-grey-100 text-xs font-i_medium_500 mb-1.5">
                Amount ({symbol})
              </Text>
              <TextInput
                value={amount}
                onChangeText={(text) => {
                  setAmount(text);
                  setError(null);
                }}
                placeholder="e.g. 25"
                placeholderTextColor="#A5A5A5"
                keyboardType="decimal-pad"
                className="rounded-xl p-3.5 text-sm font-i_regular_400 bg-[#EFEDCE1F] border border-blue-100 text-white mb-3"
              />

              {!isFund ? (
                <>
                  <Text className="text-grey-100 text-xs font-i_medium_500 mb-1.5">
                    Memo (optional)
                  </Text>
                  <TextInput
                    value={memo}
                    onChangeText={setMemo}
                    placeholder="e.g. Invoice #104"
                    placeholderTextColor="#A5A5A5"
                    maxLength={120}
                    className="rounded-xl p-3.5 text-sm font-i_regular_400 bg-[#EFEDCE1F] border border-white/20 text-white mb-4"
                  />
                </>
              ) : null}

              {error ? (
                <Text className="text-destructive text-xs font-i_regular_400 mb-3">
                  {error}
                </Text>
              ) : null}

              <GradientButton
                onPress={() => void handleCreate()}
                disabled={isCreating}
                colors={["#EFEDCE", "#5CC6FF"]}
                style={{ width: "100%", marginBottom: 10, marginTop: isFund ? 4 : 0 }}
              >
                {isCreating ? (
                  <ActivityIndicator color="#050C1B" />
                ) : (
                  <Text className="text-blue-200 font-b_semibold_600">
                    {isFund ? "Create Funding Link" : "Create Link"}
                  </Text>
                )}
              </GradientButton>

              <TouchableOpacity onPress={resetAndClose} className="py-1">
                <Text className="text-grey text-center text-sm underline">
                  Cancel
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};
