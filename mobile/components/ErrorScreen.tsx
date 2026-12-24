import React from "react";
import { View, Text } from "react-native";
import { useRouter } from "expo-router";
import GradientButton from "@/components/GradientButton";
import { useAuth } from "@/contexts/AuthContext";

/**
 * ErrorScreen component to display when authentication errors occur.
 */
export function ErrorScreen({ error }: { error: Error }) {
  const { isReady, user, logout } = useAuth();
  const router = useRouter();

  const handleTryAgain = async () => {
    try {
      if (isReady && user) {
        await logout();
      }
      router.replace("/(auth)/sign-in");
    } catch (err) {
      console.error("Failed to handle retry:", err);
      router.replace("/");
    }
  };

  return (
    <View className="flex-1 justify-center items-center bg-primary p-6">
      <View className="w-full max-w-sm items-center p-8 rounded-2xl bg-primary border border-[#5CC6FF]/20 shadow-xl z-10">
        <View className="items-center mb-4">
          <Text className="text-3xl font-p_semibold_600 text-champagne mb-2">
            Something Went Wrong
          </Text>
          <View className="h-0.5 w-16 bg-[#5CC6FF]/50 rounded-full" />
        </View>

        <Text className="text-base text-center text-[#EFEDCE]/80 font-i_regular_400 leading-6 mb-6">
          {error?.message ||
            "An unexpected error occurred during authentication."}
        </Text>

        <View className="w-full">
          <GradientButton
            onPress={handleTryAgain}
            colors={["#EFEDCE", "#5CC6FF"]}
            style={{ width: "100%" }}
          >
            <Text className="text-blue-200 font-b_semibold_600">Try Again</Text>
          </GradientButton>
        </View>
      </View>
    </View>
  );
}
