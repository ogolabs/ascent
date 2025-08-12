import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Image,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as SecureStore from "expo-secure-store";
import * as LocalAuthentication from "expo-local-authentication";
import { router } from "expo-router";
import { WalletAccount } from "@/types/types";
import { truncateWalletAddress } from "@/utils/utils";
import { usePrivy } from "@privy-io/expo";
import LogoutModal from "@/modals/LogoutModal";
import { SettingsRow, ToggleSwitch } from "@/components/SettingsUtils";

const Settings: React.FC = () => {
  const [pushNotifications, setPushNotifications] = useState<boolean>(true);
  const [emailNotifications, setEmailNotifications] = useState<boolean>(false);
  const [biometricUnlock, setBiometricUnlock] = useState<boolean>(false);
  const [biometricAvailable, setBiometricAvailable] = useState<boolean>(false);
  const [showLogoutModal, setShowLogoutModal] = useState<boolean>(false);

  const { user, logout } = usePrivy();

  // Google OAuth Account Data
  const googleAccount = user?.linked_accounts.find(
    (account) => account.type === "google_oauth"
  );
  const googleEmail = googleAccount?.email;
  const googleName = googleAccount?.name;

  // Wallet Account Data
  const walletAccount = user?.linked_accounts.find(
    (account) => account.type === "wallet"
  ) as WalletAccount | undefined;
  const walletAddress = walletAccount?.address;
  const shortenAddress = truncateWalletAddress(walletAddress as string);

  useEffect(() => {
    checkBiometricStatus();
  }, []);

  const checkBiometricStatus = async (): Promise<void> => {
    try {
      // Check if biometrics are enabled in SecureStore
      const enabled = await SecureStore.getItemAsync("biometricsEnabled");
      setBiometricUnlock(enabled === "true");

      // Check if device supports biometrics
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      setBiometricAvailable(hasHardware && isEnrolled);
    } catch (error) {
      console.error("Error checking biometric status:", error);
    }
  };

  const toggleBiometrics = async (value: boolean): Promise<void> => {
    if (value) {
      try {
        const hasHardware = await LocalAuthentication.hasHardwareAsync();
        const isEnrolled = await LocalAuthentication.isEnrolledAsync();

        if (!hasHardware || !isEnrolled) {
          Alert.alert(
            "Biometrics not available",
            "Your device doesn't support biometric authentication or you haven't set it up yet"
          );
          setBiometricUnlock(false);
          return;
        }

        const { success } = await LocalAuthentication.authenticateAsync({
          promptMessage: "Authenticate to enable biometric security",
        });

        if (success) {
          await SecureStore.setItemAsync("biometricsEnabled", "true");
          setBiometricUnlock(true);
          Alert.alert("Success", "Biometric authentication enabled");
        } else {
          setBiometricUnlock(false);
        }
      } catch (error) {
        console.error("Biometric auth error:", error);
        setBiometricUnlock(false);
        Alert.alert("Error", "Failed to enable biometric authentication");
      }
    } else {
      // Disable biometrics
      await SecureStore.setItemAsync("biometricsEnabled", "false");
      setBiometricUnlock(false);
      Alert.alert("Biometrics disabled", "You can enable it again anytime");
    }
  };

  const handleLogout = (): void => {
    setShowLogoutModal(true);
  };

  const confirmLogout = (): void => {
    setShowLogoutModal(false);
    logout();
    router.dismissTo("/(auth)/sign-in");
  };

  const cancelLogout = (): void => {
    setShowLogoutModal(false);
  };

  return (
    <SafeAreaView className="flex-1 bg-primary">
      {/* Header */}
      <Text className="text-center text-lg font-p_medium_500 text-white">
        Settings
      </Text>
      <ScrollView className="my-6" showsVerticalScrollIndicator={false}>
        {/* Profile Section */}
        <View className="items-center py-8 mb-10">
          <View className="w-20 h-20 rounded-full overflow-hidden mb-4">
            <Image
              source={{
                uri: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face",
              }}
              className="w-full h-full"
              resizeMode="cover"
            />
          </View>
          <Text className="text-lg font-medium text-white">
            {googleName || googleEmail || "User"}
          </Text>
          <Text className="text-sm mt-1 text-grey-100">
            Wallet: {shortenAddress}
          </Text>
        </View>

        <View className="px-4 space-y-6">
          {/* Security Section */}
          <View className="rounded-xl p-4 bg-[#EFEDCE1A]">
            <Text className="text-white text-lg font-medium mb-4">
              Security
            </Text>

            <View className="space-y-1">
              <View className="h-px bg-gray-600 mx-0" />

              <SettingsRow
                title="Biometric Unlock"
                rightComponent={
                  <ToggleSwitch
                    value={biometricUnlock}
                    onValueChange={toggleBiometrics}
                    disabled={!biometricAvailable}
                  />
                }
              />

              <View className="h-px bg-gray-600 mx-0" />
            </View>
          </View>

          {/* Logout Button */}
          <TouchableOpacity
            onPress={handleLogout}
            className="bg-red-500 rounded-xl py-4 px-4 my-5"
          >
            <Text className="text-white font-medium text-center text-base">
              Log Out
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Logout Modal */}
      <LogoutModal
        visible={showLogoutModal}
        onClose={cancelLogout}
        onConfirm={confirmLogout}
      />
    </SafeAreaView>
  );
};

export default Settings;