import React from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { BalanceCardData } from "@/services/aiApi";

interface BalanceCardProps {
  data: BalanceCardData;
  balanceVisible: boolean;
  onReceivePress: () => void;
  onSendPress: () => void;
}

export const BalanceCard: React.FC<BalanceCardProps> = ({
  data,
  balanceVisible,
  onReceivePress,
  onSendPress,
}) => {
  return (
    <View className="bg-secondary-200 border border-white/10 rounded-3xl p-4 mt-2">
      <Text className="text-grey text-xs font-i_regular_400 mb-1">
        Total Digital Dollar Balance
      </Text>
      <Text className="text-white text-2xl font-p_bold_700 mb-3">
        {balanceVisible ? `$${data.totalUsd}` : "••••••"}
      </Text>

      <View className="bg-[#EFEDCE1A] rounded-2xl px-3.5 py-2.5 mb-3">
        {data.tokens.length === 0 ? (
          <Text className="text-grey text-xs font-i_regular_400">
            No stablecoin contracts active on this network yet.
          </Text>
        ) : (
          data.tokens.map((token, idx) => (
            <View
              key={token.address}
              className={`flex-row items-center justify-between py-1.5 ${
                idx > 0 ? "border-t border-white/10" : ""
              }`}
            >
              <View>
                <Text className="text-white text-sm font-p_semibold_600">
                  {token.symbol}
                </Text>
                <Text className="text-grey-100 text-[11px] font-i_regular_400">
                  {token.name}
                </Text>
              </View>
              <View className="items-end">
                <Text className="text-white text-sm font-p_medium_500">
                  {balanceVisible ? token.balance : "••••"}
                </Text>
                <Text className="text-grey-100 text-[11px] font-i_regular_400">
                  {balanceVisible ? `$${token.usdValue}` : "•••"}
                </Text>
              </View>
            </View>
          ))
        )}
      </View>

      <View className="flex-row gap-2">
        <TouchableOpacity
          onPress={onReceivePress}
          className="flex-1 bg-[#EFEDCE1A] rounded-xl py-2.5 flex-row items-center justify-center"
        >
          <Ionicons name="arrow-down-outline" size={16} color="#5CC6FF" />
          <Text className="text-white text-xs font-b_semibold_600 ml-1.5">
            Receive
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={onSendPress}
          className="flex-1 bg-[#EFEDCE1A] rounded-xl py-2.5 flex-row items-center justify-center"
        >
          <Ionicons name="arrow-up-outline" size={16} color="#5CC6FF" />
          <Text className="text-white text-xs font-b_semibold_600 ml-1.5">
            Send
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};
