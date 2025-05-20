import React, { useState, useEffect } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { usePrivy } from "@privy-io/expo";
import OnboardingScreen from "../components/OnboardingScreen";
import { Redirect } from "expo-router";

export default function App() {
  const { isReady, user } = usePrivy();
  const [timeoutReached, setTimeoutReached] = useState(false);

  // Timeout for network anomaly
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!isReady) {
        setTimeoutReached(true);
      }
    }, 60000); // 60 seconds timeout

    return () => clearTimeout(timer); // Cleanup timer on unmount
  }, [isReady]);

  // If timeout is reached, show error message
  if (timeoutReached) {
    return (
      <View className="h-full justify-center items-center bg-primary">
        <Text className="text-base text-secondary-100">
          Network anomaly detected. Please check your connection and restart
          your app.
        </Text>
      </View>
    );
  }

  // Show loader if Privy is not ready and no timeout
  if (!isReady) {
    return (
      <View className="h-full flex-row justify-center items-center space-x-2 bg-primary">
        <ActivityIndicator size="large" color={"#FCFEE8"} />
        <Text className="text-base text-secondary-100">
          Ascent is getting ready...
        </Text>
      </View>
    );
  }
  
  if (user) {
    return <Redirect href="/create-wallet" />;
  }
  if (!user) return <OnboardingScreen />;

  return (
    <Redirect href="/home"/>
  )
}
