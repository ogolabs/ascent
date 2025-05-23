import React from "react";
import { Stack } from "expo-router";


export default function AuthLayout() {

  return (
    
      <Stack>
        <Stack.Screen name="send" options={{ headerShown: false }} />
        <Stack.Screen name="receive" options={{ headerShown: false }} />
      </Stack>
  );
}
