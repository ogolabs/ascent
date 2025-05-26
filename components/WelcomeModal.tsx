import React, { useEffect, useRef, useState } from "react";
import { View, Text, Image, Animated, Pressable, Modal } from "react-native";
import { router } from "expo-router";
import GradientButton from "@/components/GradientButton";
import * as SecureStore from 'expo-secure-store';
import * as LocalAuthentication from 'expo-local-authentication';

const WelcomeModal = () => {
  const [showWelcomeModal, setShowWelcomeModal] = useState(false);
  const [showBiometricModal, setShowBiometricModal] = useState(false);
  const progressAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const checkFirstTimeUser = async () => {
      const hasSeenWelcome = await SecureStore.getItemAsync('hasSeenWelcome');
      if (!hasSeenWelcome) {
        setShowWelcomeModal(true);
        await SecureStore.setItemAsync('hasSeenWelcome', 'true');
      } else {
        // Check if biometrics is already set up
        const biometricsEnabled = await SecureStore.getItemAsync('biometricsEnabled');
        if (!biometricsEnabled) {
          setShowBiometricModal(true);
        }
      }
    };
    
    checkFirstTimeUser();
  }, []);

  useEffect(() => {
    if (showWelcomeModal) {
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
    }
  }, [showWelcomeModal]);

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0%", "100%"],
  });

  const handleContinue = () => {
    setShowWelcomeModal(false);
    // Show biometric modal after a short delay
    setTimeout(() => {
      setShowBiometricModal(true);
    }, 500);
  };

  const handleEnableBiometrics = async () => {
    try {
      const { success } = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Authenticate to enable biometric security',
      });
      
      if (success) {
        await SecureStore.setItemAsync('biometricsEnabled', 'true');
        setShowBiometricModal(false);
        router.push("/(tabs)/home");
      }
    } catch (error) {
      console.error('Biometric authentication error:', error);
    }
  };

  const handleSkipBiometrics = async () => {
    await SecureStore.setItemAsync('biometricsEnabled', 'skipped');
    setShowBiometricModal(false);
    router.push("/(tabs)/home");
  };

  return (
    <>
      {/* Welcome Modal */}
      <Modal
        visible={showWelcomeModal}
        transparent={true}
        animationType="fade"
      >
        <View className="flex-1 justify-center items-center bg-black/50">
          <View className="w-5/6 bg-secondary-200/90 rounded-3xl px-5 py-8 border border-white/10">
            <Text className="text-white text-2xl mb-5 font-p_semibold_600">
              Your Ascent Wallet is ready!
            </Text>
            <Text className="text-grey text-base mb-8 font-i_regular_400">
              You're all set to explore Taraxa and manage your crypto securely.
            </Text>

            {/* Portfolio Value */}
            <View className="mb-8">
              <Text className="text-grey text-sm font-i_regular_400 mb-1">
                Total Portfolio Value
              </Text>
              <Text className="text-white text-3xl font-p_semibold_600">
                $1,284.56
              </Text>
            </View>

            {/* Continue Button */}
            <GradientButton
              onPress={handleContinue}
              colors={["#EFEDCE", "#5CC6FF"]}
              style={{ width: "100%" }}
            >
              <Text className="text-blue-200 font-b_semibold_600">
                Continue
              </Text>
            </GradientButton>
          </View>
        </View>
      </Modal>

      {/* Biometric Setup Modal */}
      <Modal
        visible={showBiometricModal}
        transparent={true}
        animationType="fade"
      >
        <View className="flex-1 justify-center items-center bg-black/50">
          <View className="w-5/6 bg-secondary-200/90 rounded-3xl px-5 py-8 border border-white/10">
            <View className="items-center mb-5">
              <Image 
                source={require("../../assets/images/fingerprint.png")} 
                className="w-16 h-16 mb-3"
              />
            </View>
            
            <Text className="text-white text-2xl mb-3 font-p_semibold_600 text-center">
              Secure Your Wallet
            </Text>
            
            <Text className="text-grey text-base mb-6 font-i_regular_400 text-center">
              Enable biometric authentication for quick and secure access to your wallet.
            </Text>

            <View className="space-y-3">
              <GradientButton
                onPress={handleEnableBiometrics}
                colors={["#EFEDCE", "#5CC6FF"]}
                style={{ width: "100%" }}
              >
                <Text className="text-blue-200 font-b_semibold_600">
                  Enable Biometrics
                </Text>
              </GradientButton>
              
              <Pressable 
                onPress={handleSkipBiometrics}
                className="py-3 items-center"
              >
                <Text className="text-white/70 font-p_regular_400">
                  Skip for now
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

export default WelcomeModal;