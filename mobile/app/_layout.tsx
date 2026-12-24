import React, { useEffect, useMemo, useRef, useState } from "react";
import { useFonts } from "expo-font";
import { Slot } from "expo-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  AccountTypeEnum,
  OpenfortProvider,
  useOpenfortClient,
} from "@openfort/react-native";
import { StatusBar } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import "react-native-reanimated";
import "../global.css";
import AnimatedSplash from "@/components/AnimatedSplash";
import {
  AuthProvider,
  UnconfiguredAuthProvider,
} from "@/contexts/AuthContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { getSupportedChains } from "@/constants/chains";
import { fetchShieldEncryptionSession } from "@/services/authApi";
import { getOpenfortConfig } from "@/services/openfortConfig";

const queryClient = new QueryClient();

function OpenfortTokenBridge({
  tokenGetterRef,
}: {
  tokenGetterRef: React.MutableRefObject<() => Promise<string | null>>;
}) {
  const client = useOpenfortClient();

  useEffect(() => {
    tokenGetterRef.current = () => client.getAccessToken();
    return () => {
      tokenGetterRef.current = async () => null;
    };
  }, [client, tokenGetterRef]);

  return null;
}

export default function RootLayout() {
  const [showSplash, setShowSplash] = useState(true);
  const tokenGetterRef = useRef<() => Promise<string | null>>(async () => null);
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

  const openfortConfig = useMemo(() => getOpenfortConfig(), []);
  const supportedChains = useMemo(() => getSupportedChains(), []);

  if (!loaded) {
    return null;
  }

  if (showSplash) {
    return <AnimatedSplash onFinish={() => setShowSplash(false)} />;
  }

  const content = (
    <>
      <Slot />
      <StatusBar barStyle="light-content" />
    </>
  );

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <QueryClientProvider client={queryClient}>
          {openfortConfig.isConfigured ? (
            <OpenfortProvider
              publishableKey={openfortConfig.publishableKey}
              supportedChains={supportedChains}
              verbose={__DEV__}
              walletConfig={{
                shieldPublishableKey: openfortConfig.shieldPublishableKey,
                accountType: AccountTypeEnum.EOA,
                recoveryMethod: "automatic",
                getEncryptionSession: async (params) => {
                  const accessToken = await tokenGetterRef.current();
                  return fetchShieldEncryptionSession({
                    endpoint: openfortConfig.encryptionSessionEndpoint,
                    accessToken,
                    otpCode: params?.otpCode,
                    userId: params?.userId,
                  });
                },
              }}
            >
              <OpenfortTokenBridge tokenGetterRef={tokenGetterRef} />
              <AuthProvider>{content}</AuthProvider>
            </OpenfortProvider>
          ) : (
            <UnconfiguredAuthProvider>{content}</UnconfiguredAuthProvider>
          )}
        </QueryClientProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
