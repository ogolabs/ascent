import React from "react";
import { Redirect, Slot } from "expo-router";
import { StatusBar } from "react-native";
import { AuthBoundary } from "@/contexts/AuthContext";
import { FullScreenLoader } from "@/components/FullScreenLoader";
import { ErrorScreen } from "@/components/ErrorScreen";

export default function WalletLayout() {
  return (
    <>
      <StatusBar barStyle="light-content" />
      <AuthBoundary
        loading={<FullScreenLoader />}
        error={(error) => <ErrorScreen error={error} />}
        unauthenticated={<Redirect href="/(auth)/sign-in" />}
      >
        <Slot />
      </AuthBoundary>
    </>
  );
}
