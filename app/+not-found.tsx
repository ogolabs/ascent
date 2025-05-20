import { Link, Stack } from "expo-router";
import React from "react";
import { Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function NotFoundScreen() {
  return (
    <SafeAreaView className="flex-1 items-center justify-center p-5">
      <Link href="/" className="mt-4 py-4">
        <Text>Go to home screen!</Text>
      </Link>
    </SafeAreaView>
  );
}
