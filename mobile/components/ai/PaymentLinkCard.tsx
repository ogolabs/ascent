import React, { useState } from "react";
import { Share, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import type { PaymentLinkCardData } from "@/services/aiApi";
import { setSystemPromptActive } from "@/utils/appLockGuard";

function formatExpiry(iso: string): string {
  try {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "72 hours";
    return date.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    });
  } catch {
    return "72 hours";
  }
}

export const PaymentLinkCard: React.FC<{ data: PaymentLinkCardData }> = ({
  data,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await Clipboard.setStringAsync(data.shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async () => {
    setSystemPromptActive(true);
    try {
      const chainLabel =
        data.sourceChain.charAt(0).toUpperCase() + data.sourceChain.slice(1);
      await Share.share({
        message: `Pay me ${data.amount} ${data.symbol} from ${chainLabel} on Ascent: ${data.shareUrl}`,
        title: "Ascent Payment Request",
      });
    } finally {
      setSystemPromptActive(false);
    }
  };

  return (
    <View className="bg-secondary-200 border border-blue-100/30 rounded-3xl p-4 mt-2">
      <View className="flex-row items-center justify-between mb-2">
        <View className="flex-row items-center gap-2">
          <Ionicons name="link-outline" size={18} color="#5CC6FF" />
          <Text className="text-white text-sm font-p_semibold_600">
            Payment Request Link
          </Text>
        </View>
        <View className="bg-[#EFEDCE1A] border border-white/10 rounded-full px-2.5 py-0.5">
          <Text className="text-champagne text-[10px] font-b_semibold_600 capitalize">
            From {data.sourceChain}
          </Text>
        </View>
      </View>

      <Text className="text-champagne text-xl font-p_bold_700 mb-1">
        {data.amount} {data.symbol}
      </Text>
      {data.memo ? (
        <Text className="text-grey text-xs font-i_regular_400 mb-2">
          {data.memo}
        </Text>
      ) : null}

      <View className="bg-[#EFEDCE1A] rounded-xl px-3 py-2 mb-3">
        <Text
          numberOfLines={1}
          ellipsizeMode="middle"
          className="text-white text-xs font-i_medium_500"
        >
          {data.shareUrl}
        </Text>
        <Text className="text-grey-100 text-[10px] font-i_regular_400 mt-0.5">
          Expires {formatExpiry(data.expiresAt)} • Lands on Electroneum
        </Text>
      </View>

      <View className="flex-row gap-2">
        <TouchableOpacity
          onPress={() => void handleCopy()}
          activeOpacity={0.8}
          className="flex-1 bg-[#EFEDCE1A] border border-white/10 rounded-xl py-2.5 flex-row items-center justify-center gap-1.5"
        >
          <Ionicons
            name={copied ? "checkmark-outline" : "copy-outline"}
            size={15}
            color={copied ? "#34C759" : "#5CC6FF"}
          />
          <Text
            className={`text-xs font-b_semibold_600 ${
              copied ? "text-green" : "text-blue-100"
            }`}
          >
            {copied ? "Copied" : "Copy Link"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => void handleShare()}
          activeOpacity={0.8}
          className="flex-1 bg-[#EFEDCE1A] border border-white/10 rounded-xl py-2.5 flex-row items-center justify-center gap-1.5"
        >
          <Ionicons name="share-outline" size={15} color="#EFEDCE" />
          <Text className="text-champagne text-xs font-b_semibold_600">
            Share Link
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};
