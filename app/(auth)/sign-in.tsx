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
} from "react-native";
import { useLoginWithOAuth, useLoginWithEmail, usePrivy } from "@privy-io/expo";
import { router } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import GradientButton from "@/components/GradientButton";
import icons from "@/constants/icons";
import { FullScreenLoader } from "@/components/FullScreenLoader";

const SignIn = () => {
  const { isReady, user } = usePrivy();
  const [email, setEmail] = useState<string>("");
  const [code, setCode] = useState<string>("");
  const [isOtpModalVisible, setIsOtpModalVisible] = useState<boolean>(false);
  const [otpDigits, setOtpDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [resendTimer, setResendTimer] = useState<number>(0);
  const otpRefs = useRef<(TextInput | null)[]>([]);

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
      router.replace("/(tabs)/home");
    }
  }, [isReady, user]);

  // Resend timer effect
  useEffect(() => {
    let interval: number | null = null;
    if (resendTimer > 0) {
      interval = setInterval(() => {
        setResendTimer(timer => timer - 1);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [resendTimer]);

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
      const message = isNewUser
        ? "Welcome! Your account has been created successfully."
        : "Welcome back!";

      Alert.alert("Login Successful", message, [
        {
          text: "Continue",
          onPress: () => router.push("/(tabs)/home"),
        },
      ]);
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
      const message = isNewUser
        ? "Welcome! Your account has been created successfully."
        : "Welcome back!";

      Alert.alert("Login Successful", message, [
        {
          text: "Continue",
          onPress: () => router.push("/(tabs)/home"),
        },
      ]);
    },
    onError: (error: Error) => {
      Alert.alert(
        "Error",
        error.message || "Something went wrong with OAuth login.",
        [{ text: "OK" }]
      );
    },
  });

  // Show loading while Privy is initializing
  if (!isReady) {
    return (
      <FullScreenLoader/>
    );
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
      Alert.alert("Error", "Please enter the complete 6-digit verification code.");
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

          <Pressable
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
          </Pressable>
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
                    if (nativeEvent.key === 'Backspace' && !digit && index > 0) {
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
              <Pressable onPress={handleResendCode} disabled={resendTimer > 0}>
                <Text className={`underline ${resendTimer > 0 ? 'text-[#6B7280]' : 'text-[#5CC6FF]'} font-i_regular_400`}>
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
    </View>
  );
};

export default SignIn;