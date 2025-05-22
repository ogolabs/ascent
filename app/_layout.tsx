import * as Application from 'expo-application';
import Constants from "expo-constants";
import React, { useState } from "react";
import { useFonts } from "expo-font";
import { Slot } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { PrivyProvider } from "@privy-io/expo";
import { electroneumTestnet } from "viem/chains";
import "react-native-reanimated";
import "../global.css";
import { Platform } from "react-native";
import AnimatedSplash from "@/components/AnimatedSplash";

export default function RootLayout() {
  const [showSplash, setShowSplash] = useState(true);
  const [loaded] = useFonts({
    SpaceMono: require("../assets/fonts/SpaceMono-Regular.ttf"),
  });

  if (!loaded) {
    return null;
  }

  if (showSplash) {
    return <AnimatedSplash onFinish={() => setShowSplash(false)} />;
  }

  return (
    <PrivyProvider
      appId={process.env.EXPO_PUBLIC_PRIVY_APP_ID as string}
      clientId={process.env.EXPO_PUBLIC_PRIVY_CLIENT_ID}
      supportedChains={[electroneumTestnet]}
      config={{
        embedded: {
          ethereum: {
            createOnLogin: "users-without-wallets",
          },
        },
      }}
    >
      <Slot />
      <StatusBar style={Platform.OS === "ios" ? "auto" : "light"} />
    </PrivyProvider>
  );
}