import React from "react";
import { View, Text, ActivityIndicator, TouchableOpacity } from "react-native";

/**
 * ErrorScreen component to display when authentication errors occur
 * @param {Object} props
 * @param {Error} props.error - The error object from AuthBoundary
 */
export function ErrorScreen({ error }: { error: Error }) {
    return (
      <View className="flex-1 justify-center items-center bg-white p-4">
        <View className="w-4/5 max-w-md items-center p-6 rounded-lg bg-gray-50 shadow">
          <Text className="text-xl font-bold mb-3 text-[#dd123f]">Something went wrong</Text>
          <Text className="text-sm text-center mb-6 text-gray-600">
            {error?.message || "An authentication error occurred"}
          </Text>
          <TouchableOpacity 
            className="bg-[#dd123f] py-3 px-6 rounded-lg"
            onPress={() => window.location.reload()}
          >
            <Text className="text-white text-base font-semibold">Try Again</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }