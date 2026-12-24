import React, { useEffect, useRef, useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import type { ReceiveCardData } from "@/services/aiApi";

type CopiedField = "address" | "handle" | "email" | null;

interface ReceiveCardProps {
  data: ReceiveCardData;
  onShowQr: () => void;
}

export const ReceiveCard: React.FC<ReceiveCardProps> = ({ data, onShowQr }) => {
  const [copiedField, setCopiedField] = useState<CopiedField>(null);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) {
        clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const copyValue = async (field: Exclude<CopiedField, null>, value: string) => {
    if (!value) return;
    await Clipboard.setStringAsync(value);
    setCopiedField(field);
    if (resetTimerRef.current) {
      clearTimeout(resetTimerRef.current);
    }
    resetTimerRef.current = setTimeout(() => {
      setCopiedField(null);
      resetTimerRef.current = null;
    }, 2000);
  };

  return (
    <View className="bg-secondary-200 border border-white/10 rounded-3xl p-4 mt-2">
      <View className="flex-row items-center justify-between mb-3">
        <Text className="text-white text-sm font-p_semibold_600">
          Receive Stablecoins
        </Text>
        <Text className="text-grey-100 text-[11px] font-i_regular_400">
          {data.networkName}
        </Text>
      </View>

      {data.handle || data.email ? (
        <View className="bg-primary border border-white/10 rounded-2xl p-3 mb-3">
          <Text className="text-blue-100 text-[11px] font-b_semibold_600">
            Ascent Transfers Only
          </Text>
          <Text className="text-grey-100 text-[11px] font-i_regular_400 mt-0.5 mb-2">
            Username and email work for transfers between Ascent users only.
          </Text>

          {data.handle ? (
            <TouchableOpacity
              onPress={() => void copyValue("handle", `@${data.handle}`)}
              activeOpacity={0.75}
              accessibilityLabel={`Copy username @${data.handle}`}
              className="flex-row items-center justify-between bg-[#EFEDCE1A] border border-blue-100/30 rounded-xl px-3 py-2 mb-2"
            >
              <Text className="text-blue-100 text-xs font-b_semibold_600 flex-1 mr-2">
                @{data.handle}
              </Text>
              <View className="flex-row items-center">
                <Ionicons
                  name={
                    copiedField === "handle"
                      ? "checkmark-outline"
                      : "copy-outline"
                  }
                  size={14}
                  color={copiedField === "handle" ? "#34C759" : "#EFEDCE"}
                />
                <Text
                  className={`text-[11px] font-b_semibold_600 ml-1 ${
                    copiedField === "handle" ? "text-green" : "text-champagne"
                  }`}
                >
                  {copiedField === "handle" ? "Copied" : "Copy"}
                </Text>
              </View>
            </TouchableOpacity>
          ) : null}

          {data.email ? (
            <TouchableOpacity
              onPress={() => void copyValue("email", data.email ?? "")}
              activeOpacity={0.75}
              accessibilityLabel={`Copy email ${data.email}`}
              className="flex-row items-center justify-between bg-[#EFEDCE1A] border border-white/10 rounded-xl px-3 py-2"
            >
              <Text
                numberOfLines={1}
                className="text-white text-xs font-i_regular_400 flex-1 mr-2"
              >
                {data.email}
              </Text>
              <View className="flex-row items-center">
                <Ionicons
                  name={
                    copiedField === "email"
                      ? "checkmark-outline"
                      : "copy-outline"
                  }
                  size={14}
                  color={copiedField === "email" ? "#34C759" : "#EFEDCE"}
                />
                <Text
                  className={`text-[11px] font-b_semibold_600 ml-1 ${
                    copiedField === "email" ? "text-green" : "text-champagne"
                  }`}
                >
                  {copiedField === "email" ? "Copied" : "Copy"}
                </Text>
              </View>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}

      <Text className="text-grey-100 text-[11px] font-b_semibold_600 mb-1.5">
        Wallet Address (External & On-Chain)
      </Text>
      <View className="bg-primary border border-white/10 rounded-2xl px-3.5 py-3 mb-3">
        <Text
          selectable
          className="text-grey text-xs font-i_regular_400 leading-5"
        >
          {data.walletAddress}
        </Text>
      </View>

      {data.supportedTokens.length > 0 ? (
        <Text className="text-grey-100 text-[11px] font-i_regular_400 mb-3 leading-4">
          Only send {data.supportedTokens.join(" or ")} on {data.networkName}.
        </Text>
      ) : null}

      <View className="flex-row gap-2">
        <TouchableOpacity
          onPress={() => void copyValue("address", data.walletAddress)}
          className="flex-1 flex-row items-center justify-center bg-[#EFEDCE1A] border border-white/10 rounded-xl py-2.5"
        >
          <Ionicons
            name={
              copiedField === "address" ? "checkmark-outline" : "copy-outline"
            }
            size={15}
            color={copiedField === "address" ? "#34C759" : "#EFEDCE"}
          />
          <Text
            className={`text-xs font-b_semibold_600 ml-1.5 ${
              copiedField === "address" ? "text-green" : "text-champagne"
            }`}
          >
            {copiedField === "address" ? "Copied!" : "Copy Address"}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={onShowQr}
          className="flex-1 flex-row items-center justify-center bg-blue-100 rounded-xl py-2.5"
        >
          <Ionicons name="qr-code-outline" size={15} color="#050C1B" />
          <Text className="text-blue-200 text-xs font-b_semibold_600 ml-1.5">
            Show QR Code
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};
