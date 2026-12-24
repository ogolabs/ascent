import React from "react";
import { Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { BridgeQuoteCardData } from "@/services/aiApi";

export const BridgeQuoteCard: React.FC<{ data: BridgeQuoteCardData }> = ({
  data,
}) => (
  <View className="bg-secondary-200 border border-white/10 rounded-3xl p-4 mt-2">
    <View className="flex-row items-center justify-between mb-2">
      <Text className="text-white text-sm font-p_semibold_600">
        Hyperlane Bridge Quote
      </Text>
      <Ionicons name="swap-horizontal" size={18} color="#5CC6FF" />
    </View>
    <Text className="text-champagne text-lg font-p_bold_700 mb-1">
      {data.amount} {data.tokenSymbol}
    </Text>
    <Text className="text-grey text-xs font-i_regular_400 mb-3">
      {data.summary}
    </Text>
    <View className="bg-[#EFEDCE1A] rounded-xl px-3 py-2 flex-row justify-between">
      <Text className="text-grey text-xs font-i_regular_400">Route</Text>
      <Text className="text-white text-xs font-p_medium_500 capitalize">
        {data.sourceChain} → {data.destinationChain}
      </Text>
    </View>
  </View>
);
