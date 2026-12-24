import React from "react";
import { Link, usePathname } from "expo-router";
import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function NotFoundScreen() {
  // Get the current path to display to the user
  const pathname = usePathname();
  
  return (
    <SafeAreaView className="flex-1 items-center justify-center p-5 bg-white">
      <View className="items-center">
        {/* Error code */}
        <Text className="text-6xl font-bold text-red-500">404</Text>
        
        {/* Error message */}
        <Text className="text-2xl font-semibold mt-4 text-center">
          Page Not Found
        </Text>
        
        {/* Show the route that wasn't found */}
        <Text className="mt-2 text-gray-600 text-center">
          The route &quot;{pathname}&quot; does not exist in this app.
        </Text>
        
        {/* Description */}
        <Text className="mt-4 text-center text-gray-500">
          The page you&apos;re looking for might have been removed, had its name changed, or is temporarily unavailable.
        </Text>
        
        {/* Link back to home */}
        <Link href="/" className="mt-8 bg-blue-500 px-6 py-3 rounded-full">
          <Text className="text-white font-medium">Go to Home</Text>
        </Link>
      </View>
    </SafeAreaView>
  );
}