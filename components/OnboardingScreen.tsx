import { View, Text, Image, TouchableOpacity, StyleSheet } from "react-native";
import React, { useEffect, useRef, useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { Redirect, useRouter } from "expo-router";
import { useLoginWithEmail, useLoginWithOAuth, usePrivy } from "@privy-io/expo";
import { Animated } from "react-native";
import PagerView from 'react-native-pager-view';
import { WalletCreationLoader } from "./WalletCreationLoader";
import { FullScreenLoader } from "./FullScreenLoader";

const OnboardingScreen = () => {
  const { isReady, user } = usePrivy();
  const { state: oauthState } = useLoginWithOAuth();
  const { state: emailLoginState } = useLoginWithEmail();
  
  const router = useRouter();
  const [currentPage, setCurrentPage] = useState(0);
  const pagerRef = useRef<PagerView>(null);

  // Animation for background fade-in
  const backgroundOpacity = useRef(new Animated.Value(0)).current;
  
  // Animation values for content
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  // Onboarding data
  const onboardingData = [
    {
      id: 1,
      title: "Take Control of Your Assets",
      description: "Ascent Wallet gives you full control over your crypto - no third parties, just self-custody and security.",
      image: require("../assets/images/onboarding-1.gif"),
    },
    {
      id: 2,
      title: "Email-based Creation",
      description: "Create a secure wallet using just your email - no seed phrase needed.",
      image: require("../assets/images/onboarding-2.gif"),
    },
    {
      id: 3,
      title: "Send & Receive ETN",
      description: "Seamlessly manage ETN, stablecoins, NFTs and more on the Electroneum network.",
      image: require("../assets/images/onboarding-3.gif"),
    },
  ];

  // Animate background and content on component mount
  useEffect(() => {
    Animated.timing(backgroundOpacity, {
      toValue: 1,
      duration: 1000,
      useNativeDriver: true,
    }).start();

    // Animate initial content
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        delay: 300,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        delay: 300,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // Animate content when page changes
  useEffect(() => {
    fadeAnim.setValue(0);
    slideAnim.setValue(30);
    
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();
  }, [currentPage]);

  const handleNext = () => {
    if (currentPage < onboardingData.length - 1) {
      const nextPage = currentPage + 1;
      setCurrentPage(nextPage);
      pagerRef.current?.setPage(nextPage);
    } else {
      router.push("/(auth)/sign-in");
    }
  };

  const handleSkip = () => {
    router.push("/(auth)/sign-in");
  };

  const handleGetStarted = () => {
    router.push("/(auth)/sign-in");
  };


  if (
    isReady && (oauthState.status === "loading" ||
    emailLoginState.status === "submitting-code")
  )
    return <FullScreenLoader />;

  if (isReady && user) return <Redirect href="/(tabs)/home" />;

  return (
    <View className="flex-1">
      {/* Animated GIF background */}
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

      {/* Semi-transparent overlay for faded background effect */}
      <View className="absolute inset-0 bg-black/40" />

      <SafeAreaView className="flex-1">
        {/* PagerView as the main container */}
        <PagerView
          ref={pagerRef}
          style={styles.pagerView}
          initialPage={0}
          onPageSelected={(e) => setCurrentPage(e.nativeEvent.position)}
          scrollEnabled={true}
          offscreenPageLimit={2}
          orientation="horizontal"
        >
          {onboardingData.map((item) => (
            <View key={item.id} style={styles.pageContainer}>
              
              {/* Page content */}
              <Animated.View
                className="flex-1 justify-center items-center px-3"
                style={{
                  opacity: fadeAnim,
                  transform: [{ translateY: slideAnim }],
                }}
              >
                {/* Illustration */}
                <View className="mb-12">
                    <Image
                      source={item.image}
                      className="w-64 h-64"
                      resizeMode="contain"
                    />
                </View>

                {/* Title */}
                <Text className="text-white text-xl font-p_semibold_600 text-center mb-3 leading-tight px-4">
                  {item.title}
                </Text>

                {/* Description */}
                <Text className="text-grey text-base font-i_regular_400 text-center leading-relaxed px-4">
                  {item.description}
                </Text>
              </Animated.View>

              {/* button && dots */}
              <View className="pb-8">
                {/* Page indicator dots */}
                <View className="flex-row justify-center mb-3">
                  {onboardingData.map((_, dotIndex) => (
                    <View
                      key={dotIndex}
                      className={`w-3 h-3 rounded-full mx-1 ${
                        dotIndex === currentPage
                          ? 'bg-white'
                          : 'bg-white/30'
                      }`}
                    />
                  ))}
                </View>
                
              {/* Bottom button */}
                {currentPage < onboardingData.length - 1 ? (
                  <TouchableOpacity
                    onPress={handleNext}
                    className="bg-white rounded-2xl py-4 px-8 mx-4"
                  >
                    <Text className="text-black text-base font-b_semibold_600 text-center">
                      Next
                    </Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    onPress={handleGetStarted}
                    className="bg-white rounded-2xl py-3 px-8 mx-4"
                  >
                    <Text className="text-black text-base font-b_semibold_600 text-center">
                      Get Started
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* Skip button */}
              <View className="flex-row justify-center pt-4 mb-8">
                <TouchableOpacity onPress={handleSkip}>
                  <Text className="text-white text-base font-b_semibold_600">Skip</Text>
                </TouchableOpacity>
              </View>

            </View>
          ))}
        </PagerView>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  pagerView: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  pageContainer: {
    flex: 1,
  },
});

export default OnboardingScreen;