import React from "react";
import { View, Text, ActivityIndicator, TouchableOpacity } from "react-native";

/**
 * FullScreenLoader component to display during authentication loading
 */
export function FullScreenLoader() {
  return (
    <View className="flex-1 justify-center items-center bg-white p-4">
      <ActivityIndicator size="large" color="#dd123f" />
      <Text className="mt-4 text-base text-gray-800">Loading...</Text>
    </View>
  );
}