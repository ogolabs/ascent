import React from "react";
import { Text, View } from "react-native";
import type { GoalCardData } from "@/services/aiApi";

export const GoalCard: React.FC<{ data: GoalCardData }> = ({ data }) => (
  <View className="bg-secondary-200 border border-white/10 rounded-3xl p-4 mt-2">
    <Text className="text-white text-sm font-p_semibold_600 mb-0.5">
      {data.title}
    </Text>
    <Text className="text-grey-100 text-xs font-i_regular_400 mb-3">
      {data.subtitle}
    </Text>
    <View className="bg-[#EFEDCE1A] rounded-2xl px-3.5 py-3 flex-row justify-between items-center mb-2">
      <View>
        <Text className="text-grey text-[11px] font-i_regular_400">
          Eligible Balance
        </Text>
        <Text className="text-white text-sm font-p_semibold_600">
          ${data.eligibleUsd}
        </Text>
      </View>
      <View className="items-end">
        <Text className="text-grey text-[11px] font-i_regular_400">
          2.5% Estimate
        </Text>
        <Text className="text-champagne text-lg font-p_bold_700">
          ${data.annualGivingUsd}
        </Text>
      </View>
    </View>
    <Text className="text-grey-100 text-[11px] font-i_regular_400">
      {data.note}
    </Text>
  </View>
);
