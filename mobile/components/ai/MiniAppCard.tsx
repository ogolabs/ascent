import React from "react";
import { Text, View } from "react-native";
import type { MiniAppCardData } from "@/services/aiApi";

export const MiniAppCard: React.FC<{ data: MiniAppCardData }> = ({ data }) => (
  <View className="bg-secondary-200 border border-white/10 rounded-3xl p-4 mt-2 gap-2.5">
    <Text className="text-white text-sm font-p_semibold_600">
      Curated Mini-Apps
    </Text>
    {data.items.map((item) => (
      <View key={item.id} className="bg-[#EFEDCE1A] rounded-2xl p-3">
        <View className="flex-row items-center justify-between mb-1">
          <Text className="text-white text-xs font-p_semibold_600">
            {item.name}
          </Text>
          <Text className="text-waterspout text-[10px] font-b_semibold_600">
            {item.category}
          </Text>
        </View>
        <Text className="text-grey text-xs font-i_regular_400">
          {item.description}
        </Text>
      </View>
    ))}
  </View>
);
