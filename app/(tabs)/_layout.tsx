import { Redirect, Tabs } from "expo-router";
import React from "react";
import { Platform, StatusBar } from "react-native";
import Entypo from "@expo/vector-icons/Entypo";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { AuthBoundary } from "@privy-io/expo";
import { FullScreenLoader } from "@/components/FullScreenLoader";
import { ErrorScreen } from "@/components/ErrorScreen";

// Constants for better maintainability
const COLORS = {
  tabBarActive: "#FFFFFF",
  tabBarInactive: "#669199",
  background: "#07396A",
} as const;

const TAB_BAR_HEIGHT = 110;

// Tab configuration for better organization
const TAB_SCREENS = [
  {
    name: "home" as const,
    title: "Home",
    icon: (color: string) => <Entypo name="home" size={28} color={color} />,
  },
  {
    name: "explore" as const,
    title: "Discover", 
    icon: (color: string) => <MaterialIcons name="explore" size={28} color={color} />,
  },
  {
    name: "wallet" as const,
    title: "Wallet",
    icon: (color: string) => <MaterialIcons name="account-balance-wallet" size={28} color={color} />,
  },
] as const;

// Memoized tab bar style for performance
const getTabBarStyle = () => Platform.select({
  ios: {
    position: "absolute" as const,
    backgroundColor: COLORS.background,
    borderTopWidth: 0,
    height: TAB_BAR_HEIGHT,
  },
  default: {
    backgroundColor: COLORS.background,
    borderTopWidth: 0,
    height: TAB_BAR_HEIGHT,
    paddingBottom: 30,
    paddingTop: 0,
  },
});

// Memoized screen options for performance
const screenOptions = {
  tabBarActiveTintColor: COLORS.tabBarActive,
  tabBarInactiveTintColor: COLORS.tabBarInactive,
  headerShown: false,
  tabBarStyle: getTabBarStyle(),
  tabBarLabelStyle: {
    fontSize: 14,
    fontWeight: '600' as const,
    marginTop: 4,
  },
};

export default function TabLayout() {
  return (
    <AuthBoundary
      loading={<FullScreenLoader />}
      error={(error) => <ErrorScreen error={error} />}
      unauthenticated={<Redirect href="/(auth)/sign-in" />}
    >
      <StatusBar barStyle="light-content" />
      <Tabs screenOptions={screenOptions}>
        {TAB_SCREENS.map(({ name, title, icon }) => (
          <Tabs.Screen
            key={name}
            name={name}
            options={{
              title,
              tabBarIcon: ({ color }) => icon(color),
            }}
          />
        ))}
      </Tabs>
    </AuthBoundary>
  );
}