import { Redirect, Tabs } from "expo-router";
import React from "react";
import { View, StatusBar, Platform } from "react-native";
import Entypo from "@expo/vector-icons/Entypo";
import FontAwesome6 from "@expo/vector-icons/FontAwesome6";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import AntDesign from '@expo/vector-icons/AntDesign';
import { AuthBoundary } from "@privy-io/expo";
import { FullScreenLoader } from "@/components/FullScreenLoader";
import { ErrorScreen } from "@/components/ErrorScreen";

// Types
type TabConfig = {
  name: "home" | "earn" | "dapps" | "settings";
  title: string;
  icon: (color: string) => React.ReactNode;
};

// Constants
const COLORS = {
  active: "#FFFFFF",
  inactive: "#669199",
  background: "#07396A",
} as const;

const TAB_BAR_HEIGHT = Platform.select({ ios: 80, default: 70 });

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
    icon: (color) => <FontAwesome6 name="hand-holding-dollar" size={20} color={color} />,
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
  return (
    <View style={{ flex: 1 }}>
      <StatusBar barStyle="light-content" />
      <AuthBoundary
        loading={<FullScreenLoader/>} 
        error={(error) => <ErrorScreen error={error}/>} 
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
              paddingBottom: Platform.select({ ios: 20, default: 0 }),
              marginBottom: Platform.select({ ios: 0, default: 50 }),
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
    </View>
  );
}