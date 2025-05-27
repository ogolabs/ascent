import React from "react";
import { Redirect, Stack } from "expo-router";
import { AuthBoundary } from "@privy-io/expo";
import { FullScreenLoader } from "@/components/FullScreenLoader";
import { ErrorScreen } from "@/components/ErrorScreen";


export default function WalletLayout() {

  return (
    <AuthBoundary
    loading={<FullScreenLoader/>} 
    error={(error) => <ErrorScreen error={error}/>} 
    unauthenticated={<Redirect href="/(auth)/sign-in" />}
  >
      <Stack>
        <Stack.Screen name="welcome" options={{ headerShown: false }} />
        <Stack.Screen name="send" options={{ headerShown: false }} />
        <Stack.Screen name="receive" options={{ headerShown: false }} />
      </Stack>
    </AuthBoundary>
  );
}
