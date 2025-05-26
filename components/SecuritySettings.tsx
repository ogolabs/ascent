import React, { useState, useEffect } from "react";
import { View, Text, Switch, Alert} from "react-native";
import * as SecureStore from "expo-secure-store";
import * as LocalAuthentication from "expo-local-authentication";
import LogoutButton from "@/components/LogoutButton";

const SecuritySettings = () => {
  const [biometricsEnabled, setBiometricsEnabled] = useState(false);
  const [biometricAvailable, setBiometricAvailable] = useState(false);

  useEffect(() => {
    checkBiometricStatus();
  }, []);

  const checkBiometricStatus = async () => {
    // Check if biometrics are enabled in SecureStore
    const enabled = await SecureStore.getItemAsync("biometricsEnabled");
    setBiometricsEnabled(enabled === "true");

    // Check if device supports biometrics
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const isEnrolled = await LocalAuthentication.isEnrolledAsync();
    setBiometricAvailable(hasHardware && isEnrolled);
  };

  const toggleBiometrics = async (value: boolean) => {
    if (value) {
      try {
        const hasHardware = await LocalAuthentication.hasHardwareAsync();
        const isEnrolled = await LocalAuthentication.isEnrolledAsync();

        if (!hasHardware || !isEnrolled) {
          Alert.alert(
            "Biometrics not available",
            "Your device doesn't support biometric authentication or you haven't set it up yet"
          );
          setBiometricsEnabled(false);
          return;
        }

        const { success } = await LocalAuthentication.authenticateAsync({
          promptMessage: "Authenticate to enable biometric security",
        });

        if (success) {
          await SecureStore.setItemAsync("biometricsEnabled", "true");
          setBiometricsEnabled(true);
          Alert.alert("Success", "Biometric authentication enabled");
        } else {
          setBiometricsEnabled(false);
        }
      } catch (error) {
        console.error("Biometric auth error:", error);
        setBiometricsEnabled(false);
        Alert.alert("Error", "Failed to enable biometric authentication");
      }
    } else {
      // Disable biometrics
      await SecureStore.setItemAsync("biometricsEnabled", "false");
      setBiometricsEnabled(false);
      Alert.alert("Biometrics disabled", "You can enable it again anytime");
    }
  };

  return (
    <View className="p-4 bg-primary">
      <Text className="text-xl font-bold mb-6">Security Settings</Text>

      <View className="flex-row justify-between items-center mb-4 p-3 bg-gray-100 rounded-lg">
        <Switch
          value={biometricsEnabled}
          onValueChange={toggleBiometrics}
          disabled={!biometricAvailable}
          trackColor={{ false: "#767577", true: "#5CC6FF" }}
          thumbColor={biometricsEnabled ? "#f4f3f4" : "#f4f3f4"}
        />

        <LogoutButton />
      </View>
    </View>
  );
};

export default SecuritySettings;
