import React from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

export interface BalanceHeaderTokenItem {
  address?: string | null;
  symbol: string;
  balance?: string;
  value?: string;
}

interface BalanceHeaderPillProps {
  totalBalanceDisplay: string;
  balanceVisible: boolean;
  onToggleBalanceVisible: () => void;
  drawerOpen: boolean;
  onToggleDrawer: () => void;
  tokens: BalanceHeaderTokenItem[];
  hasMessages: boolean;
  onReceivePress: () => void;
  onQrPress: () => void;
  onPastChatsPress: () => void;
  onNewChatPress: () => void;
  onSendPress: () => void;
  onActivityPress: () => void;
}

export const BalanceHeaderPill: React.FC<BalanceHeaderPillProps> = ({
  totalBalanceDisplay,
  balanceVisible,
  onToggleBalanceVisible,
  drawerOpen,
  onToggleDrawer,
  tokens,
  hasMessages,
  onReceivePress,
  onQrPress,
  onPastChatsPress,
  onNewChatPress,
  onSendPress,
  onActivityPress,
}) => (
  <View className="px-4 pt-2 pb-2">
    <View className="flex-row items-center justify-between bg-secondary-200 border border-white/10 rounded-2xl px-3.5 py-2.5">
      <TouchableOpacity
        onPress={onToggleDrawer}
        activeOpacity={0.8}
        className="flex-row items-center flex-1 mr-2"
      >
        <View className="mr-2.5">
          <Text className="text-grey-100 text-[10px] font-i_regular_400">
            Total Balance
          </Text>
          <Text className="text-white text-base font-p_bold_700">
            {balanceVisible ? totalBalanceDisplay : "••••••"}
          </Text>
        </View>
        <Ionicons
          name={drawerOpen ? "chevron-up" : "chevron-down"}
          size={16}
          color="#5CC6FF"
        />
      </TouchableOpacity>

      <View className="flex-row items-center gap-1.5">
        <TouchableOpacity
          onPress={onToggleBalanceVisible}
          className="w-8 h-8 rounded-full bg-[#EFEDCE1A] items-center justify-center"
        >
          <Ionicons
            name={balanceVisible ? "eye-outline" : "eye-off-outline"}
            size={16}
            color="white"
          />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={onReceivePress}
          className="w-8 h-8 rounded-full bg-[#EFEDCE1A] items-center justify-center"
        >
          <Ionicons name="arrow-down-outline" size={16} color="#5CC6FF" />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={onQrPress}
          className="w-8 h-8 rounded-full bg-[#EFEDCE1A] items-center justify-center"
        >
          <Ionicons name="qr-code-outline" size={16} color="#EFEDCE" />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={onPastChatsPress}
          accessibilityLabel="Past chats"
          className="w-8 h-8 rounded-full bg-[#EFEDCE1A] items-center justify-center"
        >
          <Ionicons name="time-outline" size={16} color="#A5A5A5" />
        </TouchableOpacity>
        {hasMessages && (
          <TouchableOpacity
            onPress={onNewChatPress}
            accessibilityLabel="Start new chat"
            className="w-8 h-8 rounded-full bg-[#EFEDCE1A] items-center justify-center"
          >
            <Ionicons name="create-outline" size={16} color="#5CC6FF" />
          </TouchableOpacity>
        )}
      </View>
    </View>

    {drawerOpen && (
      <View className="bg-secondary-200 border border-white/10 rounded-2xl px-4 py-3 mt-2">
        {tokens.map((t, idx) => (
          <View
            key={t.address ?? t.symbol}
            className={`flex-row items-center justify-between py-1.5 ${
              idx > 0 ? "border-t border-white/10" : ""
            }`}
          >
            <Text className="text-white text-xs font-p_medium_500">
              {t.symbol}
            </Text>
            <Text className="text-grey text-xs font-i_regular_400">
              {balanceVisible
                ? `${t.balance ?? "0.00"} (${t.value || "$0.00"})`
                : "••••"}
            </Text>
          </View>
        ))}

        <View className="flex-row gap-2 mt-2 pt-2 border-t border-white/10">
          <TouchableOpacity
            onPress={onSendPress}
            className="flex-1 bg-[#EFEDCE1A] rounded-xl py-2 items-center"
          >
            <Text className="text-blue-100 text-xs font-b_semibold_600">
              Send
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={onActivityPress}
            className="flex-1 bg-[#EFEDCE1A] rounded-xl py-2 items-center"
          >
            <Text className="text-champagne text-xs font-b_semibold_600">
              Activity
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    )}
  </View>
);
