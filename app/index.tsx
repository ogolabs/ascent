import React, { useState, useEffect } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { usePrivy } from "@privy-io/expo";
import { Redirect } from "expo-router";
import OnboardingScreen from "@/components/OnboardingScreen";
import { ErrorScreen } from "@/components/ErrorScreen";
import { FullScreenLoader } from "@/components/FullScreenLoader";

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
      <ErrorScreen error={new Error("Network timeout: Wallet is taking too long to load.")}/>
    );
  }

  // Show loader if Privy is not ready and no timeout
  if (!isReady) {
    return (
      <FullScreenLoader/>
    );
  }
  
  if (!user) return <OnboardingScreen />;

  return (
    <Redirect href="/(tabs)/home"/>
  )
}
