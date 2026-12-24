import React from "react";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function GoalsScreen() {
  return (
    <SafeAreaView className="flex-1 bg-primary">
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Text className="text-white text-xl font-p_semibold_600 mb-2">
          Savings Goals & Impact
        </Text>
        <View className="bg-[#EFEDCE1A] rounded-2xl p-5 border border-white/10">
          <Text className="text-grey text-sm font-i_regular_400 leading-5">
            Zero-interest savings envelopes and optional on-chain impact tools
            will be introduced in Phase 6.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
