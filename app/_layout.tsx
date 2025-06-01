import React, { useState } from "react";
import { useFonts } from "expo-font";
import { Slot } from "expo-router";
import { PrivyProvider } from "@privy-io/expo";
import { electroneumTestnet } from "viem/chains";
import "react-native-reanimated";
import "../global.css";
import AnimatedSplash from "@/components/AnimatedSplash";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider, useTheme } from "@/contexts/ThemeContext";
import { StatusBar } from "react-native";

// Create a client
const queryClient = new QueryClient()

export default function RootLayout() {
  const { lightMode } = useTheme();

  const [showSplash, setShowSplash] = useState(true);
  const [loaded] = useFonts({
    // Poppins fonts
    "Poppins-Regular": require("../assets/fonts/Poppins/Poppins-Regular.ttf"),
    "Poppins-Medium": require("../assets/fonts/Poppins/Poppins-Medium.ttf"),
    "Poppins-SemiBold": require("../assets/fonts/Poppins/Poppins-SemiBold.ttf"),
    "Poppins-Bold": require("../assets/fonts/Poppins/Poppins-Bold.ttf"),

    // Inter fonts
    "Inter_18pt-Light": require("../assets/fonts/Inter/Inter_18pt-Light.ttf"),
    "Inter_18pt-Regular": require("../assets/fonts/Inter/Inter_18pt-Regular.ttf"),
    "Inter_28pt-Medium": require("../assets/fonts/Inter/Inter_28pt-Medium.ttf"),
    "Inter_28pt-SemiBold": require("../assets/fonts/Inter/Inter_28pt-SemiBold.ttf"),

    // Be Vietnam Pro fonts
    "BeVietnamPro-Regular": require("../assets/fonts/BeVietnamPro/BeVietnamPro-Regular.ttf"),
    "BeVietnamPro-Medium": require("../assets/fonts/BeVietnamPro/BeVietnamPro-Medium.ttf"),
    "BeVietnamPro-SemiBold": require("../assets/fonts/BeVietnamPro/BeVietnamPro-SemiBold.ttf"),
  });

  if (!loaded) {
    return null;
  }

  if (showSplash) {
    return <AnimatedSplash onFinish={() => setShowSplash(false)} />;
  }

  return (
    <ThemeProvider>
    <QueryClientProvider client={queryClient}>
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
        <StatusBar
        barStyle={lightMode ? "dark-content" : "light-content"}
        className={`${lightMode ? "bg-white" : "bg-primary"}`}
      />
      </PrivyProvider>
    </QueryClientProvider>
    </ThemeProvider>
  );
}
