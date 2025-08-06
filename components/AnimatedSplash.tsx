import React, { useEffect, useState } from 'react';
import { View, Image, Animated, Dimensions } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';

interface AnimatedSplashProps {
  onFinish: () => void;
}

export default function AnimatedSplash({ onFinish }: AnimatedSplashProps) {
  const [backgroundOpacity] = useState(new Animated.Value(0));
  const [lineOpacity] = useState(new Animated.Value(0));
  const [logoOpacity] = useState(new Animated.Value(0));

  useEffect(() => {
    // Keep the native splash screen visible while we animate our custom one
    SplashScreen.preventAutoHideAsync();
    
    // Wait a bit before starting animations
    setTimeout(() => {
      // Hide the native splash screen
      SplashScreen.hideAsync();
      
      // Start our animations
      Animated.sequence([
        // Fade in the background
        Animated.timing(backgroundOpacity, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
        // Fade in the line overlay
        Animated.timing(lineOpacity, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        // Fade in the logo
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
      ]).start();
      
      // Transition to app after animation
      setTimeout(onFinish, 3500);
    }, 500);
  }, []);

  const AnimatedView = Animated.createAnimatedComponent(View);

  return (
    <View className="flex-1 bg-[#0F214D]">
      {/* Animated background using GIF */}
      <AnimatedView className="absolute inset-0 w-full h-full" style={{ opacity: backgroundOpacity }}>
        <Image 
          source={require('../assets/images/background.gif')}
          className="w-full h-full"
          resizeMode="cover"
        />
      </AnimatedView>
      
      {/* Line overlay */}
      <AnimatedView className="absolute inset-0 w-full h-full" style={{ opacity: lineOpacity }}>
        <Image 
          source={require('../assets/images/line.png')}
          className="w-full h-full"
          resizeMode="cover"
        />
      </AnimatedView>
      
      {/* Logo Image*/}
      <AnimatedView className="flex-1 justify-center items-center" style={{ opacity: logoOpacity }}>
        <Image 
          source={require('../assets/images/full-logo-white.png')}
          className="w-64 h-64"
          resizeMode="contain"
        />
      </AnimatedView>
    </View>
  );
}