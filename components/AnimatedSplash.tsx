import React, { useEffect, useState } from "react";
import { View, Image, Animated } from "react-native";
import * as SplashScreen from "expo-splash-screen";

interface AnimatedSplashProps {
  onFinish: () => void;
}

export default function AnimatedSplash({ onFinish }: AnimatedSplashProps) {
  const [backgroundOpacity] = useState(() => new Animated.Value(0));
  const [lineOpacity] = useState(() => new Animated.Value(0));
  const [logoOpacity] = useState(() => new Animated.Value(0));

  useEffect(() => {
    void SplashScreen.preventAutoHideAsync();

    const startTimer = setTimeout(() => {
      void SplashScreen.hideAsync();

      Animated.sequence([
        Animated.timing(backgroundOpacity, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(lineOpacity, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
      ]).start();
    }, 500);

    const finishTimer = setTimeout(onFinish, 4000);

    return () => {
      clearTimeout(startTimer);
      clearTimeout(finishTimer);
    };
  }, [backgroundOpacity, lineOpacity, logoOpacity, onFinish]);

  return (
    <View className="flex-1 bg-[#0F214D]">
      <Animated.View
        className="absolute inset-0 w-full h-full"
        style={{ opacity: backgroundOpacity }}
      >
        <Image
          source={require("../assets/images/background.gif")}
          className="w-full h-full"
          resizeMode="cover"
        />
      </Animated.View>

      <Animated.View
        className="absolute inset-0 w-full h-full"
        style={{ opacity: lineOpacity }}
      >
        <Image
          source={require("../assets/images/line.png")}
          className="w-full h-full"
          resizeMode="cover"
        />
      </Animated.View>

      <Animated.View
        className="flex-1 justify-center items-center"
        style={{ opacity: logoOpacity }}
      >
        <Image
          source={require("../assets/images/full-logo-white.png")}
          className="w-64 h-64"
          resizeMode="contain"
        />
      </Animated.View>
    </View>
  );
}
