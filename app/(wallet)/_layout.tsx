import React from "react";
import { Redirect, Slot, Stack } from "expo-router";
import { AuthBoundary } from "@privy-io/expo";
import { FullScreenLoader } from "@/components/FullScreenLoader";
import { ErrorScreen } from "@/components/ErrorScreen";
import { useTheme } from "@/contexts/ThemeContext";
import { StatusBar } from "react-native";


export default function WalletLayout() {
  const { lightMode } = useTheme();

  return (
    <>
    <StatusBar
        barStyle={lightMode ? "dark-content" : "light-content"}
        className={`${lightMode ? "bg-white" : "bg-primary"}`}
      />
    <AuthBoundary
    loading={<FullScreenLoader/>} 
    error={(error) => <ErrorScreen error={error}/>} 
    unauthenticated={<Redirect href="/(auth)/sign-in" />}
  >
     <Slot/>
    </AuthBoundary>
    
    </>
  );
}
