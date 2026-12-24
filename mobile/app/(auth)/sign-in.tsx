import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  Pressable,
  Modal,
  Alert,
  Image,
  Animated,
  TouchableOpacity,
  Platform,
} from "react-native";
import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import * as LocalAuthentication from "expo-local-authentication";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import AntDesign from "@expo/vector-icons/AntDesign";
import Ionicons from "@expo/vector-icons/Ionicons";
import Fontisto from "@expo/vector-icons/Fontisto";
import { useAuth } from "@/contexts/AuthContext";
import GradientButton from "@/components/GradientButton";
import GradientText from "@/components/GradientText";
import icons from "@/constants/icons";
import { FullScreenLoader } from "@/components/FullScreenLoader";
import { copyToClipboard, truncateWalletAddress } from "@/utils/utils";

const SignIn = () => {
  const { isReady, user } = useAuth();
  const [showWelcomeModal, setShowWelcomeModal] = useState(false);
  const [showBiometricModal, setShowBiometricModal] = useState(false);
  const [backgroundOpacity] = useState(() => new Animated.Value(0));

  const walletAccount = user?.linked_accounts.find(
    (account) => account.type === "wallet"
  );
  const walletAddress = walletAccount?.address ?? "";
  const shortenAddress = truncateWalletAddress(walletAddress);

  useEffect(() => {
    Animated.timing(backgroundOpacity, {
      toValue: 1,
      duration: 1000,
      useNativeDriver: true,
    }).start();
  }, [backgroundOpacity]);

  useEffect(() => {
    if (isReady && user) {
      const checkFirstTimeUser = async () => {
        const hasSeenWelcome = await SecureStore.getItemAsync("hasSeenWelcome");
        if (!hasSeenWelcome) {
          setShowWelcomeModal(true);
          await SecureStore.setItemAsync("hasSeenWelcome", "true");
        } else {
          const biometricsEnabled =
            await SecureStore.getItemAsync("biometricsEnabled");
          if (!biometricsEnabled) {
            setShowBiometricModal(true);
          } else {
            router.replace("/(tabs)/home");
          }
        }
      };

      checkFirstTimeUser();
    }
  }, [isReady, user]);

  const handleSocialSignIn = (provider: "google" | "apple") => {
    Alert.alert(
      "Coming in Phase 1",
      `${provider === "google" ? "Google" : "Apple"} Sign-In via Openfort Managed Cloud will be connected in the next phase.`
    );
  };

  const handleCopyWalletAddress = async () => {
    if (!walletAddress) return;
    await copyToClipboard(walletAddress);
    Alert.alert("Copied", "Wallet address copied to clipboard.");
  };

  const handleEnableBiometrics = async () => {
    try {
      const isAvailable = await LocalAuthentication.hasHardwareAsync();
      if (!isAvailable) {
        Alert.alert(
          "Biometrics not available",
          "Your device doesn't support biometric authentication."
        );
        return;
      }

      const { success } = await LocalAuthentication.authenticateAsync({
        promptMessage: "Authenticate to enable biometric security",
      });

      if (success) {
        await SecureStore.setItemAsync("biometricsEnabled", "true");
        await SecureStore.setItemAsync("isLocked", "false");
        setShowBiometricModal(false);
        router.replace("/(tabs)/home");
      }
    } catch (error) {
      console.error("Biometric authentication error:", error);
      Alert.alert("Error", "Failed to authenticate using biometrics.");
    }
  };

  const handleSkipBiometrics = async () => {
    await SecureStore.setItemAsync("biometricsEnabled", "skipped");
    await SecureStore.setItemAsync("isLocked", "false");
    setShowBiometricModal(false);
    router.replace("/(tabs)/home");
  };

  const handleContinueFromWelcome = () => {
    setShowWelcomeModal(false);
    setShowBiometricModal(true);
  };

  if (!isReady) {
    return <FullScreenLoader />;
  }

  return (
    <View className="flex-1 bg-primary">
      <Animated.View
        className="absolute inset-0 w-full h-full"
        style={{ opacity: backgroundOpacity }}
      >
        <Image
          source={require("../../assets/images/background.gif")}
          className="w-full h-full"
          resizeMode="cover"
        />
      </Animated.View>

      <View className="absolute inset-0 bg-black/30" />

      <View className="flex-1 justify-center items-center mx-4">
        <View className="w-full bg-grey/20 rounded-3xl px-5 py-12 border border-white/10">
          <View className="items-center mb-10">
            <Image
              source={require("../../assets/images/full-logo-white.png")}
              className="w-48 h-16 mb-6"
              resizeMode="contain"
            />
            <Text className="text-xl font-p_semibold_600 text-white mb-2">
              Sign In to Ascent
            </Text>
            <Text className="text-grey text-center font-i_regular_400">
              Access your self-custodial wallet with zero seed phrases and zero
              gas fees.
            </Text>
          </View>

          <Pressable
            onPress={() => handleSocialSignIn("google")}
            className="w-full bg-white py-3.5 rounded-xl items-center mb-4 flex-row justify-center"
          >
            <Image source={icons.google} className="w-5 h-5" resizeMode="contain" />
            <Text className="ml-3 text-blue-200 font-b_semibold_600">
              Continue with Google
            </Text>
          </Pressable>

          {Platform.OS === "ios" && (
            <Pressable
              onPress={() => handleSocialSignIn("apple")}
              className="w-full bg-white py-3.5 rounded-xl items-center flex-row justify-center"
            >
              <MaterialIcons name="apple" size={22} color="#050C1B" />
              <Text className="ml-2 text-blue-200 font-b_semibold_600">
                Continue with Apple
              </Text>
            </Pressable>
          )}

          <Text className="text-grey-100 text-xs text-center font-i_regular_400 mt-8 leading-5">
            Protected by your device biometrics and automatic cloud recovery.
          </Text>
        </View>
      </View>

      {/* Welcome Modal */}
      <Modal
        visible={showWelcomeModal}
        transparent={false}
        animationType="fade"
      >
        <View className="flex-1 bg-primary">
          <Animated.View
            className="absolute inset-0 w-full h-full"
            style={{ opacity: backgroundOpacity }}
          >
            <Image
              source={require("../../assets/images/background.gif")}
              className="w-full h-full"
              resizeMode="cover"
            />
          </Animated.View>

          <View className="absolute inset-0 bg-black/30" />
          <View className="flex-1 justify-center items-center">
            <View className="w-5/6 bg-grey/20 rounded-3xl px-5 py-12 border border-white/10">
              <View className="items-center mb-8">
                <AntDesign name="check-circle" size={64} color="white" />
              </View>
              <Text className="text-white text-center text-lg mb-1 font-p_semibold_600">
                Your Ascent Wallet is ready!
              </Text>
              <Text className="text-grey text-center text-sm font-i_regular_400">
                You are all set to send and manage digital dollars on the
                Electroneum Smart Chain with zero gas fees.
              </Text>

              <View className="mb-8 mt-12 justify-center items-center bg-[#EFEDCE4D] rounded-lg py-6">
                <Text className="text-grey text-base font-p_semibold_600 mb-1">
                  Here is your wallet address:
                </Text>
                <GradientText
                  colors={["#5CC6FF", "#EFEDCE"]}
                  style={{
                    fontSize: 18,
                    fontFamily: "Poppins-SemiBold",
                    textAlign: "center",
                  }}
                >
                  {shortenAddress || "Pending setup"}
                </GradientText>

                <TouchableOpacity
                  className="mt-4 p-2"
                  onPress={handleCopyWalletAddress}
                  disabled={!walletAddress}
                >
                  <Ionicons name="copy-outline" size={24} color="white" />
                </TouchableOpacity>
              </View>

              <GradientButton
                onPress={handleContinueFromWelcome}
                colors={["#EFEDCE", "#5CC6FF"]}
                style={{ width: "100%" }}
              >
                <Text className="text-blue-200 font-b_semibold_600">
                  Continue
                </Text>
              </GradientButton>
            </View>
          </View>
        </View>
      </Modal>

      {/* Biometric Setup Modal */}
      <Modal
        visible={showBiometricModal}
        transparent={false}
        animationType="fade"
      >
        <View className="flex-1 bg-primary">
          <Animated.View
            className="absolute inset-0 w-full h-full"
            style={{ opacity: backgroundOpacity }}
          >
            <Image
              source={require("../../assets/images/background.gif")}
              className="w-full h-full"
              resizeMode="cover"
            />
          </Animated.View>

          <View className="absolute inset-0 bg-black/30" />
          <View className="flex-1 justify-center items-center">
            <View className="w-5/6 bg-grey/20 rounded-3xl px-5 py-12 border border-white/10">
              <GradientText
                colors={["#5CC6FF", "#EFEDCE"]}
                style={{
                  fontSize: 120,
                  fontFamily: "Poppins-SemiBold",
                  textAlign: "center",
                }}
              >
                <Fontisto name="locked" size={120} color="black" />
              </GradientText>

              <Text className="text-white text-lg my-8 font-p_semibold_600 text-center">
                Secure your wallet with biometric authentication
              </Text>

              <Text className="text-grey text-sm mb-10 font-i_regular_400 text-center">
                Enable <Text className="font-p_bold_700">Face ID</Text> or{" "}
                <Text className="font-p_bold_700">Fingerprint</Text> for
                instant, secure access to your wallet. Your{" "}
                <Text className="font-p_bold_700">private keys</Text> stay
                protected by your device biometrics and{" "}
                <Text className="font-p_bold_700">
                  automatic cloud recovery
                </Text>
                . Seamlessly recover your wallet on any device, anytime.
              </Text>
              <View>
                <GradientButton
                  onPress={handleEnableBiometrics}
                  colors={["#EFEDCE", "#5CC6FF"]}
                  style={{ width: "100%" }}
                >
                  <Text className="text-blue-200 font-b_semibold_600">
                    Enable Biometrics
                  </Text>
                </GradientButton>
                <Text className="text-grey-100 text-xs mt-2 font-p_regular_400 self-center">
                  You can always set this up later in settings.
                </Text>
                <Pressable
                  onPress={handleSkipBiometrics}
                  className="py-3 items-center"
                >
                  <Text className="text-white text-sm font-b_regular_400 underline">
                    Skip for now
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default SignIn;
