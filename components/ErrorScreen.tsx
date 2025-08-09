import React from "react";
import { View, Text} from "react-native";
import GradientButton from "@/components/GradientButton";
import { useTheme } from "@/contexts/ThemeContext";
import { usePrivy } from "@privy-io/expo";
import { useRouter } from "expo-router";

/**
 * ErrorScreen component to display when authentication errors occur
 * @param {Object} props
 * @param {Error} props.error - The error object from AuthBoundary
 */
export function ErrorScreen({ error }: { error: Error }) {
  const { lightMode } = useTheme();
  const { isReady, user, logout } = usePrivy();
  const router = useRouter();

  const handleTryAgain = async () => {
    try {
      if (isReady) {
        if (user) {
          // If user is logged in but there's an error, logout and redirect
          await logout();
        }
        // Navigate back to sign-in screen (same as your onboarding navigation)
        router.replace("/(auth)/sign-in");
      } else {
        // If Privy is not ready, just navigate to sign-in
        router.replace("/(auth)/sign-in");
      }
    } catch (error) {
      console.error('Failed to handle retry:', error);
      // Fallback navigation - go to root if auth routes don't work
      router.replace("/");
    }
  };

  return (
    <View className={`flex-1 justify-center items-center ${lightMode ? 'bg-light-background' : 'bg-primary'} p-6`}>
      {/* Subtle animated background */}
      <View className={`absolute inset-0 w-full h-full opacity-20 bg-gradient-to-br ${lightMode ? 'from-dark-secondary to-dark-primary' : 'from-[#5CC6FF] to-[#EFEDCE]'}`} />
      
      {/* Main card */}
      <View className={`w-full max-w-sm items-center p-8 rounded-2xl ${lightMode ? 'bg-dark-card' : 'bg-primary'} border ${lightMode ? 'border-dark-border' : 'border-[#5CC6FF]/20'} shadow-xl z-10 space-y-6`}>
        {/* Header */}
        <View className="items-center space-y-2">
          <Text className="text-3xl font-p_semibold_600 text-[#EFEDCE]">
            Server Error
          </Text> 
          <View className="h-0.5 w-16 bg-[#5CC6FF]/50 rounded-full" />
        </View>
        
        {/* Error message */}
        <Text className="text-base text-center text-[#EFEDCE]/80 font-i_regular_400 leading-6 mb-4">
          {error?.message || "An unexpected error occurred during authentication"}
        </Text>
        
        {/* Actions */}
        <View className="w-full space-y-4">
          <GradientButton
            onPress={handleTryAgain}
            colors={["#EFEDCE", "#5CC6FF"]}
            style={{ width: "100%" }}
          >
            <Text className="text-[#1e2a4a] font-b_semibold_600">
              Try Again
            </Text>
          </GradientButton>
        </View>
      </View>
    </View>
  );
}