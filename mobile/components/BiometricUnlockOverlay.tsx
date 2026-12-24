import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  AppState,
  View,
  Text,
  Pressable,
  ActivityIndicator,
  Platform,
  Image,
} from "react-native";
import * as SecureStore from "expo-secure-store";
import * as LocalAuthentication from "expo-local-authentication";
import GradientButton from "@/components/GradientButton";
import { MaterialIcons } from "@expo/vector-icons";
import { setSystemPromptActive } from "@/utils/appLockGuard";
import { devError } from "@/utils/devLog";

const BiometricUnlockOverlay = ({ onUnlock }: { onUnlock: () => void }) => {
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [biometricType, setBiometricType] = useState<
    "face" | "fingerprint" | "devicePin" | null
  >(null);

  const isAuthenticatingRef = useRef(false);
  const lockTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleBiometricAuth = useCallback(async () => {
    if (isAuthenticatingRef.current) return;
    isAuthenticatingRef.current = true;
    setSystemPromptActive(true);
    try {
      setIsAuthenticating(true);
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: "Unlock your wallet",
        disableDeviceFallback: false,
        cancelLabel: "Use PIN instead",
      });

      if (result.success) {
        await SecureStore.setItemAsync("isLocked", "false");
        onUnlock();
      }
    } catch (error) {
      devError("Biometrics", "Unlock authentication error", {
        message: error instanceof Error ? error.message : "Unknown error",
      });
    } finally {
      setSystemPromptActive(false);
      isAuthenticatingRef.current = false;
      setIsAuthenticating(false);
    }
  }, [onUnlock]);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();

      if (cancelled) return;

      if (!hasHardware || !isEnrolled) {
        setBiometricType("devicePin");
        return;
      }

      const supportedTypes =
        await LocalAuthentication.supportedAuthenticationTypesAsync();
      if (cancelled) return;

      if (
        supportedTypes.includes(
          LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION
        )
      ) {
        setBiometricType("face");
      } else if (
        supportedTypes.includes(
          LocalAuthentication.AuthenticationType.FINGERPRINT
        )
      ) {
        setBiometricType("fingerprint");
      } else {
        setBiometricType("devicePin");
      }
    })();

    void (async () => {
      if (isAuthenticatingRef.current) return;
      isAuthenticatingRef.current = true;
      setSystemPromptActive(true);
      try {
        setIsAuthenticating(true);
        const result = await LocalAuthentication.authenticateAsync({
          promptMessage: "Unlock your wallet",
          disableDeviceFallback: false,
          cancelLabel: "Use PIN instead",
        });

        if (!cancelled && result.success) {
          await SecureStore.setItemAsync("isLocked", "false");
          onUnlock();
        }
      } catch (error) {
        devError("Biometrics", "Unlock authentication error", {
          message: error instanceof Error ? error.message : "Unknown error",
        });
      } finally {
        setSystemPromptActive(false);
        isAuthenticatingRef.current = false;
        if (!cancelled) {
          setIsAuthenticating(false);
        }
      }
    })();

    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        if (lockTimerRef.current) {
          clearTimeout(lockTimerRef.current);
          lockTimerRef.current = null;
        }
        void handleBiometricAuth();
      }
    });

    return () => {
      cancelled = true;
      if (lockTimerRef.current) {
        clearTimeout(lockTimerRef.current);
      }
      subscription.remove();
    };
  }, [handleBiometricAuth, onUnlock]);

  const handleDevicePinAuth = async () => {
    if (isAuthenticatingRef.current) return;
    isAuthenticatingRef.current = true;
    setSystemPromptActive(true);
    try {
      setIsAuthenticating(true);
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: "Enter your device PIN/password",
        disableDeviceFallback: false,
        fallbackLabel: "Use biometric instead",
      });

      if (result.success) {
        await SecureStore.setItemAsync("isLocked", "false");
        onUnlock();
      }
    } catch (error) {
      devError("Biometrics", "Device PIN auth error", {
        message: error instanceof Error ? error.message : "Unknown error",
      });
    } finally {
      setSystemPromptActive(false);
      isAuthenticatingRef.current = false;
      setIsAuthenticating(false);
    }
  };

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
          <Text className="text-white text-xl font-semibold text-center mb-2">
            Unlock Your Wallet
          </Text>

          {(biometricType === "face" || biometricType === "fingerprint") && (
            <>
              <Text className="text-gray-400 text-base text-center mb-8">
                {Platform.OS === "ios"
                  ? "Use Face ID or PIN to unlock your wallet"
                  : "Use your fingerprint to unlock your wallet"}
              </Text>
              <Pressable
                onPress={() => void handleBiometricAuth()}
                disabled={isAuthenticating}
                className="py-6 rounded-xl items-center mb-5 justify-center"
              >
                {isAuthenticating ? (
                  <ActivityIndicator color="#5CC6FF" />
                ) : (
                  <MaterialIcons
                    name={Platform.OS === "ios" ? "face" : "fingerprint"}
                    size={108}
                    color="#5CC6FF"
                  />
                )}
              </Pressable>
            </>
          )}

          {(biometricType === "devicePin" || biometricType === null) && (
            <>
              <Text className="text-gray-400 text-base text-center mb-8">
                Use your device PIN/password to unlock
              </Text>
              <GradientButton
                onPress={() => void handleDevicePinAuth()}
                disabled={isAuthenticating}
                colors={["#EFEDCE", "#5CC6FF"]}
                style={{ width: "100%", marginTop: 20 }}
              >
                {isAuthenticating ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text className="font-p_semibold_600 text-blue-200">
                    Unlock with Device PIN
                  </Text>
                )}
              </GradientButton>
            </>
          )}
        </View>
      </View>
    </View>
  );
};

export default BiometricUnlockOverlay;
