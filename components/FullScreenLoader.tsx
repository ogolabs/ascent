import { useTheme } from "@/contexts/ThemeContext";
import React, { useEffect, useRef } from "react";
import { View, Image, Animated } from "react-native";

export function FullScreenLoader() {
  const {lightMode} = useTheme();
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
    outputRange: ['0%', '100%'],
  });

  return (
    <View className={`flex-1 justify-center items-center ${lightMode ? 'bg-light-background' : 'bg-primary'}`}>
      {/* Optional: GIF Background */}
      <Image
        source={require('../assets/images/background.gif')}
        className="absolute w-full h-full opacity-50"
        resizeMode="cover"
      />

      <View className="z-10 items-center w-64">
        <Image
          source={require('../assets/images/ascent-logo.png')}
          className="w-32 h-32 mb-8"
          resizeMode="contain"
        />

        {/* Linear Progress Bar */}
        <View className="w-full h-1.5 bg-grey-100 rounded-full overflow-hidden">
          <Animated.View
            className="h-full bg-blue-100"
            style={{ width: progressWidth }}
          />
        </View>
      </View>
    </View>
  );
}