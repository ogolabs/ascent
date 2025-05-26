import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  Modal,
  ActivityIndicator,
  Alert,
  Image,
  Animated,
  TouchableOpacity,
} from "react-native";
import { useLoginWithOAuth, useLoginWithEmail, usePrivy } from "@privy-io/expo";
import { router } from "expo-router";
import GradientButton from "@/components/GradientButton";
import icons from "@/constants/icons";
import { FullScreenLoader } from "@/components/FullScreenLoader";
import * as SecureStore from "expo-secure-store";
import * as LocalAuthentication from "expo-local-authentication";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import AntDesign from "@expo/vector-icons/AntDesign";
import GradientText from "@/components/GradientText";
import { WalletAccount } from "@/types/types";
import Ionicons from "@expo/vector-icons/Ionicons";
import { truncateWalletAddress } from "@/utils/utils";
import Fontisto from "@expo/vector-icons/Fontisto";

const SignIn = () => {
  const { isReady, user } = usePrivy();
  const [email, setEmail] = useState<string>("");
  const [code, setCode] = useState<string>("");
  const [isOtpModalVisible, setIsOtpModalVisible] = useState<boolean>(false);
  const [otpDigits, setOtpDigits] = useState<string[]>([
    "",
    "",
    "",
    "",
    "",
    "",
  ]);
  const [resendTimer, setResendTimer] = useState<number>(0);
  const [showWelcomeModal, setShowWelcomeModal] = useState(false);
  const [showBiometricModal, setShowBiometricModal] = useState(false);
  const otpRefs = useRef<(TextInput | null)[]>([]);

  // Wallet Account Data
  const walletAccount = user?.linked_accounts.find(
    (account) => account.type === "wallet"
  ) as WalletAccount | undefined;
  const walletAddress = walletAccount?.address;
  const shortenAddress = truncateWalletAddress(walletAddress as string);

  // Animation for background fade-in
  const backgroundOpacity = useRef(new Animated.Value(0)).current;

  // Animate background on component mount
  useEffect(() => {
    Animated.timing(backgroundOpacity, {
      toValue: 1,
      duration: 1000,
      useNativeDriver: true,
    }).start();
  }, []);

  // Handle navigation after render
  useEffect(() => {
    if (isReady && user) {
      // Check if we should show welcome modal for new users
      const checkFirstTimeUser = async () => {
        const hasSeenWelcome = await SecureStore.getItemAsync("hasSeenWelcome");
        if (!hasSeenWelcome) {
          setShowWelcomeModal(true);
          await SecureStore.setItemAsync("hasSeenWelcome", "true");
        } else {
          // For returning users, check biometrics
          const biometricsEnabled = await SecureStore.getItemAsync(
            "biometricsEnabled"
          );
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

  // Email login hook
  const {
    sendCode,
    loginWithCode,
    state: emailState,
  } = useLoginWithEmail({
    onSendCodeSuccess: ({ email }: { email: string }) => {
      setIsOtpModalVisible(true);
      setResendTimer(30);
    },
    onLoginSuccess: (user: any, isNewUser?: boolean) => {
      setIsOtpModalVisible(false);
      if (isNewUser) {
        setShowWelcomeModal(true);
        SecureStore.setItemAsync("hasSeenWelcome", "true");
      } else {
        // For returning users, check biometrics
        SecureStore.getItemAsync("biometricsEnabled").then((value) => {
          if (!value) {
            setShowBiometricModal(true);
          } else {
            router.replace("/(tabs)/home");
          }
        });
      }
    },
    onError: (error: Error) => {
      Alert.alert(
        "Error",
        error.message || "Something went wrong. Please try again.",
        [{ text: "OK" }]
      );
    },
  });

  // OAuth login hook
  const { login: loginWithOAuth, state: oauthState } = useLoginWithOAuth({
    onSuccess: (user: any, isNewUser?: boolean) => {
      if (isNewUser) {
        setShowWelcomeModal(true);
        SecureStore.setItemAsync("hasSeenWelcome", "true");
      } else {
        // For returning users, check biometrics
        SecureStore.getItemAsync("biometricsEnabled").then((value) => {
          if (!value) {
            setShowBiometricModal(true);
          } else {
            router.replace("/(tabs)/home");
          }
        });
      }
    },
    onError: (error: Error) => {
      Alert.alert(
        "Error",
        error.message || "Something went wrong with OAuth login.",
        [{ text: "OK" }]
      );
    },
  });

  // Resend timer effect
  useEffect(() => {
    let interval: number | null = null;
    if (resendTimer > 0) {
      interval = setInterval(() => {
        setResendTimer((timer) => timer - 1);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [resendTimer]);

  // Biometric functions
  const handleEnableBiometrics = async () => {
    try {
      const isAvailable = await LocalAuthentication.hasHardwareAsync();
      if (!isAvailable) {
        Alert.alert(
          "Biometrics not available",
          "Your device doesn't support biometric authentication"
        );
        return;
      }

      const { success } = await LocalAuthentication.authenticateAsync({
        promptMessage: "Authenticate to enable biometric security",
      });

      if (success) {
        await SecureStore.setItemAsync("biometricsEnabled", "true");
        await SecureStore.setItemAsync("isLocked", "false"); // Unlock immediately after setup
        setShowBiometricModal(false);
        router.replace("/(tabs)/home");
      }
    } catch (error) {
      console.error("Biometric authentication error:", error);
      Alert.alert("Error", "Failed to authenticate using biometrics");
    }
  };

  const handleSkipBiometrics = async () => {
    await SecureStore.setItemAsync("biometricsEnabled", "skipped");
    await SecureStore.setItemAsync("isLocked", "false"); // Unlock immediately
    setShowBiometricModal(false);
    router.replace("/(tabs)/home");
  };

  const handleContinueFromWelcome = () => {
    setShowWelcomeModal(false);
    // Show biometric modal after welcome
    setShowBiometricModal(true);
  };

  // Show loading while Privy is initializing
  if (!isReady) {
    return <FullScreenLoader />;
  }

  const handleSendCode = async () => {
    if (!email.trim()) {
      Alert.alert("Error", "Please enter your email address.");
      return;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      Alert.alert("Error", "Please enter a valid email address.");
      return;
    }

    try {
      await sendCode({ email: email.trim() });
    } catch (error) {
      console.error("Send code error:", error);
    }
  };

  const handleOtpChange = (text: string, index: number) => {
    const newOtpDigits = [...otpDigits];

    // Handle backspace
    if (text === "" && index > 0) {
      newOtpDigits[index] = "";
      setOtpDigits(newOtpDigits);
      otpRefs.current[index - 1]?.focus();
      return;
    }

    // Only take the last character if multiple characters are entered
    const digit = text.slice(-1);
    newOtpDigits[index] = digit;
    setOtpDigits(newOtpDigits);

    // Update the combined code
    const combinedCode = newOtpDigits.join("");
    setCode(combinedCode);

    // Auto-focus next input if current input has value and next input exists
    if (digit && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleLoginWithCode = async () => {
    const combinedCode = otpDigits.join("");
    if (combinedCode.length !== 6) {
      Alert.alert(
        "Error",
        "Please enter the complete 6-digit verification code."
      );
      return;
    }

    try {
      await loginWithCode({ code: combinedCode });
    } catch (error) {
      console.error("Login error:", error);
    }
  };

  const closeOtpModal = () => {
    setIsOtpModalVisible(false);
    setOtpDigits(["", "", "", "", "", ""]);
    setCode("");
    setResendTimer(0);
  };

  const handleResendCode = async () => {
    if (resendTimer > 0) return;

    try {
      await sendCode({ email: email.trim() });
      setResendTimer(30);
    } catch (error) {
      console.error("Resend code error:", error);
    }
  };

  return (
    <View className="flex-1">
      {/* Animated GIF background */}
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

      {/* Semi-transparent overlay for faded background effect */}
      <View className="absolute inset-0 bg-black/30" />

      <View className="flex-1 justify-center items-center mx-4">
        {/* Semi-transparent container*/}
        <View className="w-full bg-grey/20 backdrop-blur-sm rounded-3xl px-5 py-12 border border-white/10">
          {/* Header */}
          <View className="items-center mb-14">
            <Text className="text-xl font-p_semibold_600 text-white mb-1">
              Sign In
            </Text>
            <Text className="text-grey text-center font-i_regular_400">
              Enter your email to create your Ascent Wallet.
            </Text>
          </View>

          {/* Email Input */}
          <View className="mb-6 w-full">
            <Text className="text-sm font-medium text-white mb-3">
              Email Address
            </Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="your@email.com"
              placeholderTextColor="#9CA3AF"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              className="w-full text-lg px-4 py-3 bg-[#EFEDCE1F] border border-[#5CC6FF] rounded-xl text-grey-100 focus:border-secondary-200"
            />
          </View>

          {/* Email Button */}
          <GradientButton
            onPress={handleSendCode}
            loading={emailState.status === "sending-code"}
            colors={["#EFEDCE", "#5CC6FF"]}
            style={{ width: "100%", marginBottom: 16 }}
          >
            <Text className="text-blue-200 font-b_semibold_600">
              SignIn with Email
            </Text>
          </GradientButton>

          {/* Separator */}
          <View className="flex-row items-center justify-center my-7">
            <View className="flex-1 h-px bg-grey-100" />
            <Text className="mx-4 text-grey">OR</Text>
            <View className="flex-1 h-px bg-grey-100" />
          </View>

          {/* OAuth Options */}
          <Pressable
            onPress={() => loginWithOAuth({ provider: "google" })}
            className="w-full bg-white border border-gray-300 py-3 rounded-lg items-center mb-4 flex-row justify-center"
            disabled={oauthState.status === "loading"}
          >
            {oauthState.status === "loading" ? (
              <ActivityIndicator size="small" color="#000000" />
            ) : (
              <>
                <Image source={icons.google} resizeMode="cover" />
                <Text className="ml-2 text-blue-200 font-b_semibold_600">
                  SignIn with Google
                </Text>
              </>
            )}
          </Pressable>

          {/* <Pressable
            onPress={() => loginWithOAuth({ provider: "apple" })}
            className="w-full bg-white py-3 rounded-lg items-center flex-row justify-center"
            disabled={oauthState.status === "loading"}
          >
            {oauthState.status === "loading" ? (
              <ActivityIndicator size="small" color="#000000" />
            ) : (
              <>
                <MaterialIcons name="apple" size={22} color="#000000" />
                <Text className="ml-2 text-blue-200 font-b_semibold_600">
                  SignIn with Apple
                </Text>
              </>
            )}
          </Pressable> */}
        </View>
      </View>

      {/* OTP Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={isOtpModalVisible}
        onRequestClose={closeOtpModal}
      >
        <View className="flex-1 justify-end">
          {/* Semi-transparent overlay for faded background effect */}
          <View className="bg-[#1e2a4a] rounded-t-3xl p-6 shadow-lg">
            {/* Close icon */}
            <Pressable
              onPress={() => closeOtpModal()}
              className="self-end mb-4"
            >
              <MaterialIcons name="close" size={22} color="#fff" />
            </Pressable>
            <View className="w-full bg-grey/20 backdrop-blur-sm rounded-3xl px-5 py-12  border border-white/10">
              {/* Modal Header */}
              <View className="items-center mb-8">
                <Text className="text-xl font-p_semibold_600 text-white mb-2">
                  Email Verification
                </Text>
                <Text className="text-[#9CA3AF] text-center font-i_regular_400">
                  We've sent a 6-digit code to {email}
                </Text>
              </View>

              {/* OTP Input Boxes */}
              <View className="flex-row justify-between mb-8 px-4">
                {otpDigits.map((digit, index) => (
                  <TextInput
                    key={index}
                    ref={(ref) => {
                      otpRefs.current[index] = ref;
                    }}
                    value={digit}
                    onChangeText={(text) => handleOtpChange(text, index)}
                    onKeyPress={({ nativeEvent }) => {
                      if (
                        nativeEvent.key === "Backspace" &&
                        !digit &&
                        index > 0
                      ) {
                        otpRefs.current[index - 1]?.focus();
                      }
                    }}
                    placeholder=""
                    keyboardType="number-pad"
                    maxLength={1}
                    className="w-12 h-18 border-2 rounded-xl bg-transparent text-white text-center text-lg font-medium"
                    style={{
                      borderColor: digit ? "#5CC6FF" : "#EFEDCE",
                    }}
                    autoFocus={index === 0}
                  />
                ))}
              </View>

              {/* Resend Code */}
              <View className="items-center mb-8">
                <Text className="text-[#9CA3AF] mb-2 font-i_regular_400">
                  Didn't receive an email?{" "}
                </Text>
                <Pressable
                  onPress={handleResendCode}
                  disabled={resendTimer > 0}
                >
                  <Text
                    className={`underline ${
                      resendTimer > 0 ? "text-[#6B7280]" : "text-[#5CC6FF]"
                    } font-i_regular_400`}
                  >
                    Resend Code
                  </Text>
                </Pressable>
                {resendTimer > 0 && (
                  <Text className="text-[#9CA3AF] mt-1 font-i_regular_400">
                    Try again in {resendTimer}s
                  </Text>
                )}
              </View>

              {/* Verify Button */}
              <GradientButton
                onPress={handleLoginWithCode}
                loading={emailState.status === "submitting-code"}
                colors={["#EFEDCE", "#5CC6FF"]}
                style={{ width: "100%" }}
              >
                <Text className="text-blue-200 font-b_semibold_600">
                  Verify
                </Text>
              </GradientButton>
            </View>
          </View>
        </View>
      </Modal>

      {/* Welcome Modal */}
      <Modal
        visible={showWelcomeModal}
        transparent={false}
        animationType="fade"
        backdropColor={"#0F214D"}
      >
        {/* Animated GIF background */}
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

        {/* Semi-transparent overlay for faded background effect */}
        <View className="absolute inset-0 bg-black/30" />
        <View className="flex-1 justify-center items-center">
          <View className="w-5/6 bg-grey/20 backdrop-blur-sm rounded-3xl px-5 py-12 border border-white/10">
            <AntDesign
              name="checkcircle"
              size={64}
              color="white"
              className="self-center mb-8"
            />
            <Text className="text-white text-center text-lg mb-1 font-p_semibold_600">
              Your Ascent Wallet is ready!
            </Text>
            <Text className="text-grey text-center text-sm font-i_regular_400">
              You're all set to explore ETN and manage other crypto securely on
              Electroneum Network.
            </Text>

            <View className="mb-8 mt-12 justify-center items-center bg-[#EFEDCE4D] rounded-lg py-6">
              <Text className="text-grey text-base font-p_semibold_600 mb-1">
                Here is your wallet address:
              </Text>
              <GradientText
                colors={["#5CC6FF", "#EFEDCE"]}
                style={{
                  fontSize: 18,
                  fontFamily: "font-p_regular_600",
                  textAlign: "center",
                }}
              >
                {shortenAddress}
              </GradientText>

              <TouchableOpacity className="mt-4">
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
      </Modal>

      {/* Biometric Setup Modal */}
      <Modal
        visible={showBiometricModal}
        transparent={false}
        animationType="fade"
        backdropColor={"#0F214D"}
      >
        {/* Animated GIF background */}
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

        {/* Semi-transparent overlay for faded background effect */}
        <View className="absolute inset-0 bg-black/30" />
        <View className="flex-1 justify-center items-center">
          <View className="w-5/6 bg-grey/20 backdrop-blur-sm rounded-3xl px-5 py-12 border border-white/10">
            <GradientText
              colors={["#5CC6FF", "#EFEDCE"]}
              style={{
                fontSize: 120,
                fontFamily: "font-p_regular_600",
                textAlign: "center",
              }}
            >
              <Fontisto name="locked" size={154} color="black" />
            </GradientText>

            <Text className="text-white text-lg my-8 font-p_semibold_600 text-center">
              Secure your wallet with biometric authentication
            </Text>

            <Text className="text-grey text-sm mb-10 font-i_regular_400 text-center">
              Enable <Text className="font-p_bold_700">Face ID</Text> or{" "}
              <Text className="font-p_bold_700">Fingerprint</Text> to quickly
              lock and safely unlock your wallet. Your{" "}
              <Text className="font-p_bold_700">private keys</Text> is encrypted
              and stay on your device. Account automatically backed up with your
              email and protected by{" "}
              <Text className="font-p_bold_700">Privy</Text> - you can
              automatically recover your account any time on any device.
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
              <Text className="text-grey-100 text-xs mt-2  font-p_regular_400 self-center">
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
      </Modal>
    </View>
  );
};

export default SignIn;
