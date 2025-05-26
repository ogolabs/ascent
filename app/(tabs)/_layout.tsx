import { Redirect, Tabs } from "expo-router";
import React, { useEffect, useState } from "react";
import { StatusBar, Platform, AppState } from "react-native";
import Entypo from "@expo/vector-icons/Entypo";
import FontAwesome6 from "@expo/vector-icons/FontAwesome6";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import AntDesign from "@expo/vector-icons/AntDesign";
import { AuthBoundary } from "@privy-io/expo";
import { FullScreenLoader } from "@/components/FullScreenLoader";
import { ErrorScreen } from "@/components/ErrorScreen";
import { SafeAreaView } from "react-native-safe-area-context";
import * as SecureStore from "expo-secure-store";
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

const TAB_BAR_HEIGHT = Platform.select({ default: 80 });

// Tab Configuration
const TABS: TabConfig[] = [
  {
    name: "home",
    title: "Home",
    icon: (color) => <Entypo name="home" size={24} color={color} />,
  },
  {
    name: "earn",
    title: "Earn",
    icon: (color) => (
      <FontAwesome6 name="hand-holding-dollar" size={20} color={color} />
    ),
  },
  {
    name: "dapps",
    title: "DApps",
    icon: (color) => <AntDesign name="appstore-o" size={24} color={color} />,
  },
  {
    name: "settings",
    title: "Settings",
    icon: (color) => <MaterialIcons name="settings" size={24} color={color} />,
  },
];

export default function TabLayout() {
  const [isLocked, setIsLocked] = useState(true);
  const { appStateVisible } = useAppStateLock();

  useEffect(() => {
    const checkLockStatus = async () => {
      const locked = await SecureStore.getItemAsync("isLocked");
      setIsLocked(locked === "true");
    };

    checkLockStatus();

    const subscription = AppState.addEventListener("change", async (state) => {
      if (state === "active") {
        await checkLockStatus();
      }
    });

    return () => subscription.remove();
  }, []);

  if (isLocked) {
    return (
      <SafeAreaView className="flex-1 bg-primary">
        <BiometricUnlockOverlay 
          onUnlock={() => setIsLocked(false)}
        />
      </SafeAreaView>
    );
  }
   return (
    <>
      <SafeAreaView className="flex-1 bg-primary">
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
                height: TAB_BAR_HEIGHT,
                position: "absolute",
                bottom: 0,
                left: 0,
                right: 0,
                borderTopWidth: 0,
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
                  tabBarIcon: ({ color }) => tab.icon(color),
                }}
              />
            ))}
          </Tabs>
        </AuthBoundary>
      </SafeAreaView>
      {appStateVisible === "inactive" && <InactiveOverlay />}
    </>
  );
}