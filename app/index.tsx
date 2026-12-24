import React, { useState, useEffect } from "react";
import { Redirect } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";
import OnboardingScreen from "@/components/OnboardingScreen";
import { ErrorScreen } from "@/components/ErrorScreen";
import { FullScreenLoader } from "@/components/FullScreenLoader";

export default function App() {
  const { isReady, user } = useAuth();
  const [timeoutReached, setTimeoutReached] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!isReady) {
        setTimeoutReached(true);
      }
    }, 60000);

    return () => clearTimeout(timer);
  }, [isReady]);

  if (timeoutReached) {
    return (
      <ErrorScreen
        error={new Error("Network timeout: Wallet is taking too long to load.")}
      />
    );
  }

  if (!isReady) {
    return <FullScreenLoader />;
  }

  if (!user) return <OnboardingScreen />;

  return <Redirect href="/(tabs)/home" />;
}
