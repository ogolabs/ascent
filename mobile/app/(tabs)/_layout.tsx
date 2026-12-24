import { Redirect, Tabs } from "expo-router";
import React from "react";
import { StatusBar, Image } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import AntDesign from "@expo/vector-icons/AntDesign";
import { AuthBoundary } from "@/contexts/AuthContext";
import { FullScreenLoader } from "@/components/FullScreenLoader";
import { ErrorScreen } from "@/components/ErrorScreen";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import BiometricUnlockOverlay from "@/components/BiometricUnlockOverlay";
import { useAppStateLock } from "@/hooks/useAppStateLock";
import { InactiveOverlay } from "@/components/InactiveOverlay";
import { TabConfig } from "@/types/types";

// Constants
const COLORS = {
  active: "#FFFFFF",
  inactive: "#669199",
  background: "#0F214D",
} as const;

// Tab Configuration — AI-Agent-First 3-Tab IA
const TABS: TabConfig[] = [
  {
    name: "ai",
    title: "Ascent",
    icon: (_color, focused) => (
      <Image
        source={require("../../assets/icons/ascent-ai-orb-1024.png")}
        style={{
          width: 28,
          height: 28,
          borderRadius: 14,
          opacity: focused ? 1 : 0.55,
        }}
        resizeMode="cover"
      />
    ),
  },
  {
    name: "dapps",
    title: "Mini-Apps",
    icon: (color) => <AntDesign name="appstore" size={22} color={color} />,
  },
  {
    name: "settings",
    title: "Settings",
    icon: (color) => <MaterialIcons name="settings" size={22} color={color} />,
  },
];

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const { appStateVisible, isLocked, unlock } = useAppStateLock();
  const bottomInset = Math.max(insets.bottom, 12);

  if (isLocked) {
    return (
      <SafeAreaView
        edges={["top", "bottom", "left", "right"]}
        className="flex-1 bg-primary"
      >
        <BiometricUnlockOverlay onUnlock={() => void unlock()} />
      </SafeAreaView>
    );
  }

  return (
    <>
      <StatusBar barStyle="light-content" />
      <AuthBoundary
        loading={<FullScreenLoader />}
        error={(error) => <ErrorScreen error={error} />}
        unauthenticated={<Redirect href="/(auth)/sign-in" />}
      >
        <Tabs
          screenOptions={{
            headerShown: false,
            tabBarActiveTintColor: COLORS.active,
            tabBarInactiveTintColor: COLORS.inactive,
            tabBarStyle: {
              backgroundColor: COLORS.background,
              height: 64 + bottomInset,
              paddingBottom: bottomInset,
              paddingTop: 8,
              borderTopWidth: 0,
              elevation: 0,
            },
            tabBarLabelStyle: {
              fontSize: 12,
              fontWeight: "600",
              marginTop: 4,
            },
          }}
        >
          {TABS.map((tab) => (
            <Tabs.Screen
              key={tab.name}
              name={tab.name}
              options={{
                title: tab.title,
                tabBarIcon: ({ color, focused }) =>
                  tab.icon(String(color), focused),
              }}
            />
          ))}
          <Tabs.Screen name="home" options={{ href: null }} />
          <Tabs.Screen name="earn" options={{ href: null }} />
        </Tabs>
      </AuthBoundary>

      {appStateVisible === "background" && <InactiveOverlay />}
    </>
  );
}