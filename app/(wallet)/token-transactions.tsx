import React from "react";
import { Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function TokenTransactions() {
  return (
    <SafeAreaView className="flex-1 bg-primary p-4">
      <Text className="text-white text-lg font-p_semibold_600">
        Token Transactions
      </Text>
    </SafeAreaView>
  );
}
