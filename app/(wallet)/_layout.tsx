import React from "react";
import { Redirect, Slot, Stack } from "expo-router";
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
     <Slot/>
    </AuthBoundary>
  );
}
