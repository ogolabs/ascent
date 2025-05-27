import React, { useEffect, useRef } from "react";
import { View, Text, Image, Animated } from "react-native";

export function WalletLoginLoader() {
  const progressAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(progressAnim, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: false,
        }),
        Animated.timing(progressAnim, {
          toValue: 0,
          duration: 0,
          useNativeDriver: false,
        }),
      ])
    ).start();
  }, []);

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0%", "100%"],
  });

  return (
    <View className="flex-1 justify-center items-center bg-primary">
      {/* GIF Background */}
      <Image
        source={require("../assets/images/background.gif")}
        className="absolute w-full h-full opacity-50"
        resizeMode="cover"
      />

      {/* Semi-transparent overlay for faded background effect */}
      <View className="absolute inset-0 bg-black/30" />

      <View className="w-full px-4">
          <View className="w-full justify-center h-96 bg-grey/20 backdrop-blur-sm rounded-3xl px-3 py-12 border border-white/10">
            <Text className="text-white text-lg mb-5 font-p_semibold_600 self-center">
              Accessing your secure wallet...
            </Text>
            <Text className="text-grey text-sm mb-5 font-i_regular_400">
              Your <Text className="font-p_bold_700">private keys</Text> are
              encrypted locally on your device.{" "}
              <Text className="font-p_bold_700">Automatic recovery</Text> is
              enabled through secure email backup — no seed phrases to remember
              or lose.
            </Text>

            {/* Linear Progress Bar */}
            <View className="w-full h-1.5 bg-secondary rounded-full overflow-hidden mt-4">
              <Animated.View
                className="h-full bg-blue-100"
                style={{ width: progressWidth }}
              />
            </View>
          </View>
        </View>
    </View>
  );
}
