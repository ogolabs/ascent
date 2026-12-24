import React from "react";
import { Text, View } from "react-native";
import { AntDesign } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";

export default function MiniAppsScreen() {
  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      className="flex-1 bg-primary px-6"
    >
      <View className="flex-1 justify-center items-center">
        <View className="w-16 h-16 rounded-2xl bg-secondary-200 border border-white/10 items-center justify-center mb-4">
          <AntDesign name="appstore" size={28} color="#5CC6FF" />
        </View>
        <Text className="text-white text-xl font-p_semibold_600 text-center mb-2">
          Mini-Apps Coming Soon
        </Text>
        <Text className="text-grey text-sm font-i_regular_400 text-center leading-5">
          No Mini-Apps are published yet. Curated, ethical apps screened for
          everyday, interest-free finance will appear here once the registry
          goes live.
        </Text>
      </View>
    </SafeAreaView>
  );
}
