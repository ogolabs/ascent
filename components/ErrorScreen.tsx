import React from "react";
import { View, Text, ActivityIndicator, TouchableOpacity } from "react-native";
import GradientButton from "@/components/GradientButton";
import { router } from "expo-router";

/**
 * ErrorScreen component to display when authentication errors occur
 * @param {Object} props
 * @param {Error} props.error - The error object from AuthBoundary
 */
export function ErrorScreen({ error }: { error: Error }) {
    return (
      <View className="flex-1 justify-center items-center bg-[#1e2a4a] p-6">
        {/* Subtle animated background */}
        <View className="absolute inset-0 w-full h-full opacity-20 bg-gradient-to-br from-[#5CC6FF] to-[#EFEDCE]" />
        
        {/* Main card */}
        <View className="w-full max-w-sm items-center p-8 rounded-2xl bg-[#1e2a4a] border border-[#5CC6FF]/20 shadow-xl z-10 space-y-6">
          {/* Header */}
          <View className="items-center space-y-2">
            <Text className="text-3xl font-p_semibold_600 text-[#EFEDCE]">
              Authentication Error
            </Text> 
            <View className="h-0.5 w-16 bg-[#5CC6FF]/50 rounded-full" />
          </View>
          
          {/* Error message */}
          <Text className="text-base text-center text-[#EFEDCE]/80 font-i_regular_400 leading-6">
            {error?.message || "An unexpected error occurred during authentication"}
          </Text>
          
          {/* Actions */}
          <View className="w-full space-y-4">
            <GradientButton
              onPress={() => window.location.reload()}
              colors={["#EFEDCE", "#5CC6FF"]}
              style={{ width: "100%" }}
            >
              <Text className="text-[#1e2a4a] font-b_semibold_600">
                Try Again
              </Text>
            </GradientButton>
            
            <TouchableOpacity 
              className="py-2 items-center"
              onPress={() => router.back()}
            >
              <Text className="text-[#5CC6FF] text-sm font-medium">
                Go Back
              </Text>
              <View className="h-px w-16 bg-[#5CC6FF]/50 mt-1" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
}