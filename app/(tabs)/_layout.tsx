import { Redirect, Tabs } from "expo-router";
import React from "react";
import { Platform } from "react-native";
import Entypo from "@expo/vector-icons/Entypo";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { AuthBoundary } from "@privy-io/expo";
import { FullScreenLoader } from "@/components/FullScreenLoader";
import { ErrorScreen } from "@/components/ErrorScreen";

export default function TabLayout() {
  return (
    <AuthBoundary
    loading={<FullScreenLoader />}
    error={(error) => <ErrorScreen error={error} />}
    unauthenticated={<Redirect href="/(auth)/sign-in" />}
  >
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: "#dd123ff",
        headerShown: true,
        tabBarStyle: Platform.select({
          ios: {
            // Use a transparent background on iOS to show the blur effect
            position: "absolute",
          },
          default: {},
        }),
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: "Home",
          tabBarIcon: ({ color }) => (
            <Entypo name="home" size={24} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: "Explore",
          tabBarIcon: ({ color }) => (
            <MaterialIcons name="explore" size={24} color={color} />
          ),
        }}
      />
    </Tabs>
    </AuthBoundary>
  );
}
