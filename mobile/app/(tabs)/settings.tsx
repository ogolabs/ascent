import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Alert,
  Image,
  Modal,
  Platform,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as SecureStore from "expo-secure-store";
import * as LocalAuthentication from "expo-local-authentication";
import Ionicons from "@expo/vector-icons/Ionicons";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { router } from "expo-router";
import { copyToClipboard, truncateWalletAddress } from "@/utils/utils";
import { useAuth } from "@/contexts/AuthContext";
import LogoutModal from "@/modals/LogoutModal";
import GradientButton from "@/components/GradientButton";
import { SavedContactsModal } from "@/components/SavedContactsModal";
import { SpendingLimitsModal } from "@/components/SpendingLimitsModal";
import { SettingsRow, ToggleSwitch } from "@/components/SettingsUtils";
import {
  VOICE_LANGUAGE_KEY,
  VOICE_REPLIES_KEY,
} from "@/hooks/useVoiceAssistant";

const VOICE_LANGUAGES = [
  { code: "en-US", label: "English (US)" },
  { code: "en-GB", label: "English (UK)" },
  { code: "fr-FR", label: "Français" },
  { code: "es-ES", label: "Español" },
];

const Settings: React.FC = () => {
  const [biometricUnlock, setBiometricUnlock] = useState<boolean>(false);
  const [biometricAvailable, setBiometricAvailable] = useState<boolean>(false);
  const [showLogoutModal, setShowLogoutModal] = useState<boolean>(false);
  const [showSavedContacts, setShowSavedContacts] = useState<boolean>(false);
  const [showSpendingLimits, setShowSpendingLimits] = useState<boolean>(false);
  const [linkingProvider, setLinkingProvider] = useState<
    "google" | "apple" | null
  >(null);
  const [isExportingKey, setIsExportingKey] = useState<boolean>(false);
  const [showExportModal, setShowExportModal] = useState<boolean>(false);
  const [exportedKey, setExportedKey] = useState<string | null>(null);
  const [revealKey, setRevealKey] = useState<boolean>(false);
  const [voiceRepliesEnabled, setVoiceRepliesEnabled] = useState<boolean>(true);
  const [voiceLanguage, setVoiceLanguage] = useState<string>("en-US");

  const { user, logout, linkOAuthProvider, exportPrivateKey } = useAuth();

  const googleAccount = user?.linked_accounts.find(
    (account) => account.type === "google_oauth"
  );
  const appleAccount = user?.linked_accounts.find(
    (account) => account.type === "apple_oauth"
  );
  const walletAccount = user?.linked_accounts.find(
    (account) => account.type === "wallet"
  );

  const displayName =
    user?.name ||
    googleAccount?.name ||
    appleAccount?.name ||
    user?.email ||
    googleAccount?.email ||
    appleAccount?.email ||
    "User";
  const displayInitial = displayName.slice(0, 1).toUpperCase() || "A";
  const walletAddress = walletAccount?.address ?? "";
  const shortenAddress = truncateWalletAddress(walletAddress);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const enabled = await SecureStore.getItemAsync("biometricsEnabled");
        const hasHardware = await LocalAuthentication.hasHardwareAsync();
        const isEnrolled = await LocalAuthentication.isEnrolledAsync();
        const savedVoiceReplies =
          await SecureStore.getItemAsync(VOICE_REPLIES_KEY);
        const savedVoiceLang =
          await SecureStore.getItemAsync(VOICE_LANGUAGE_KEY);
        if (!cancelled) {
          setBiometricUnlock(enabled === "true");
          setBiometricAvailable(hasHardware && isEnrolled);
          setVoiceRepliesEnabled(savedVoiceReplies !== "false");
          if (savedVoiceLang) setVoiceLanguage(savedVoiceLang);
        }
      } catch (error) {
        console.error("Error checking biometric status:", error);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    return () => {
      setExportedKey(null);
      setRevealKey(false);
    };
  }, []);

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
      await SecureStore.setItemAsync("biometricsEnabled", "false");
      setBiometricUnlock(false);
      Alert.alert("Biometrics disabled", "You can enable it again anytime");
    }
  };

  const handleCopyAddress = async (): Promise<void> => {
    if (!walletAddress) return;
    await copyToClipboard(walletAddress);
    Alert.alert("Copied", "Wallet address copied to clipboard.");
  };

  const handleLinkProvider = async (
    provider: "google" | "apple"
  ): Promise<void> => {
    setLinkingProvider(provider);
    try {
      await linkOAuthProvider(provider);
      Alert.alert(
        "Account Linked",
        `Your ${provider === "google" ? "Google" : "Apple"} account is now linked to this wallet.`
      );
    } catch (error) {
      Alert.alert(
        "Linking Failed",
        error instanceof Error
          ? error.message
          : "Unable to link this account. Please try again."
      );
    } finally {
      setLinkingProvider(null);
    }
  };

  const performKeyExport = async (): Promise<void> => {
    setIsExportingKey(true);
    try {
      const key = await exportPrivateKey();
      setExportedKey(key);
      setRevealKey(false);
      setShowExportModal(true);
    } catch (error) {
      Alert.alert(
        "Export Failed",
        error instanceof Error
          ? error.message
          : "Could not export your private key. Please try again."
      );
    } finally {
      setIsExportingKey(false);
    }
  };

  const handleExportPrivateKey = async (): Promise<void> => {
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();

      if (hasHardware && isEnrolled) {
        const { success } = await LocalAuthentication.authenticateAsync({
          promptMessage: "Authenticate to export your private key",
        });
        if (!success) {
          return;
        }
        await performKeyExport();
        return;
      }

      Alert.alert(
        "Export Private Key?",
        "Anyone with your private key has full control of your funds. Only continue in a private place.",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Continue",
            style: "destructive",
            onPress: () => {
              void performKeyExport();
            },
          },
        ]
      );
    } catch {
      Alert.alert("Error", "Authentication failed. Private key was not exported.");
    }
  };

  const handleCloseExportModal = (): void => {
    setShowExportModal(false);
    setExportedKey(null);
    setRevealKey(false);
  };

  const handleCopyPrivateKey = async (): Promise<void> => {
    if (!exportedKey) return;
    await copyToClipboard(exportedKey);
    Alert.alert(
      "Copied to Clipboard",
      "Clear your clipboard after pasting so other apps cannot read your private key."
    );
  };

  const handleLogout = (): void => {
    setShowLogoutModal(true);
  };

  const confirmLogout = async (): Promise<void> => {
    setShowLogoutModal(false);
    handleCloseExportModal();
    await logout();
    router.dismissTo("/(auth)/sign-in");
  };

  const cancelLogout = (): void => {
    setShowLogoutModal(false);
  };

  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      className="flex-1 bg-primary"
    >
      <Text className="text-center text-lg font-p_medium_500 text-white">
        Settings
      </Text>
      <ScrollView className="my-6" showsVerticalScrollIndicator={false}>
        {/* Profile Section */}
        <View className="items-center py-8 mb-6">
          {user?.avatarUrl ? (
            <Image
              source={{ uri: user.avatarUrl }}
              className="w-20 h-20 rounded-full border-2 border-blue-100 mb-4"
            />
          ) : (
            <View className="w-20 h-20 rounded-full bg-secondary-200 border-2 border-blue-100 items-center justify-center mb-4">
              <Text className="text-white text-2xl font-p_semibold_600">
                {displayInitial}
              </Text>
            </View>
          )}
          <Text className="text-lg font-p_medium_500 text-white">
            {displayName}
          </Text>
          <TouchableOpacity
            onPress={() => void handleCopyAddress()}
            disabled={!walletAddress}
            className="flex-row items-center mt-1"
          >
            <Text className="text-sm text-grey-100 mr-1.5">
              Wallet: {shortenAddress || "Setting up..."}
            </Text>
            {walletAddress ? (
              <Ionicons name="copy-outline" size={14} color="#5CC6FF" />
            ) : null}
          </TouchableOpacity>
        </View>

        <View className="px-4 gap-5">
          {/* Linked Accounts Section */}
          <View className="rounded-xl p-4 bg-[#EFEDCE1A]">
            <Text className="text-white text-lg font-p_medium_500 mb-3">
              Linked Accounts
            </Text>

            <View className="h-px bg-white/10" />
            <SettingsRow
              title="Google"
              rightComponent={
                googleAccount ? (
                  <Text className="text-green font-b_medium_500 text-sm">
                    Connected
                  </Text>
                ) : (
                  <TouchableOpacity
                    onPress={() => void handleLinkProvider("google")}
                    disabled={linkingProvider !== null}
                    className="bg-secondary-200 border border-blue-100/50 rounded-lg px-3 py-1.5"
                  >
                    {linkingProvider === "google" ? (
                      <ActivityIndicator size="small" color="#5CC6FF" />
                    ) : (
                      <Text className="text-white text-xs font-b_semibold_600">
                        Link
                      </Text>
                    )}
                  </TouchableOpacity>
                )
              }
            />

            {Platform.OS === "ios" && (
              <>
                <View className="h-px bg-white/10" />
                <SettingsRow
                  title="Apple"
                  rightComponent={
                    appleAccount ? (
                      <Text className="text-green font-b_medium_500 text-sm">
                        Connected
                      </Text>
                    ) : (
                      <TouchableOpacity
                        onPress={() => void handleLinkProvider("apple")}
                        disabled={linkingProvider !== null}
                        className="bg-secondary-200 border border-blue-100/50 rounded-lg px-3 py-1.5"
                      >
                        {linkingProvider === "apple" ? (
                          <ActivityIndicator size="small" color="#5CC6FF" />
                        ) : (
                          <Text className="text-white text-xs font-b_semibold_600">
                            Link
                          </Text>
                        )}
                      </TouchableOpacity>
                    )
                  }
                />
              </>
            )}

            <View className="h-px bg-white/10 mb-3" />
            <Text className="text-grey-100 text-xs font-i_regular_400 leading-4">
              Linking your Google account protects against duplicate wallets if
              you use Apple Private Relay.
            </Text>
          </View>

          {/* Security Section */}
          <View className="rounded-xl p-4 bg-[#EFEDCE1A]">
            <Text className="text-white text-lg font-p_medium_500 mb-3">
              Security
            </Text>

            <View className="h-px bg-white/10" />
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
            <View className="h-px bg-white/10" />

            <TouchableOpacity
              onPress={() => setShowSpendingLimits(true)}
              className="flex-row items-center justify-between py-4"
            >
              <Text className="text-white text-base font-i_regular_400">
                Spending Limits
              </Text>
              <MaterialIcons name="chevron-right" size={22} color="#A5A5A5" />
            </TouchableOpacity>
            <View className="h-px bg-white/10" />

            <TouchableOpacity
              onPress={() => setShowSavedContacts(true)}
              className="flex-row items-center justify-between py-4"
            >
              <Text className="text-white text-base font-i_regular_400">
                Saved Contacts
              </Text>
              <MaterialIcons name="chevron-right" size={22} color="#A5A5A5" />
            </TouchableOpacity>
            <View className="h-px bg-white/10" />

            <TouchableOpacity
              onPress={() => void handleExportPrivateKey()}
              disabled={isExportingKey || !walletAddress}
              className="flex-row items-center justify-between py-4"
            >
              <Text className="text-white text-base font-i_regular_400">
                Export Private Key
              </Text>
              {isExportingKey ? (
                <ActivityIndicator size="small" color="#5CC6FF" />
              ) : (
                <MaterialIcons name="chevron-right" size={22} color="#A5A5A5" />
              )}
            </TouchableOpacity>
            <View className="h-px bg-white/10" />
          </View>

          {/* Voice & AI Preferences Section */}
          <View className="rounded-xl p-4 bg-[#EFEDCE1A]">
            <Text className="text-white text-lg font-p_medium_500 mb-3">
              Voice & AI
            </Text>

            <View className="h-px bg-white/10" />
            <SettingsRow
              title="Voice Replies"
              rightComponent={
                <ToggleSwitch
                  value={voiceRepliesEnabled}
                  onValueChange={(next) => {
                    setVoiceRepliesEnabled(next);
                    void SecureStore.setItemAsync(
                      VOICE_REPLIES_KEY,
                      next ? "true" : "false"
                    );
                  }}
                />
              }
            />
            <View className="h-px bg-white/10 mb-3" />

            <Text className="text-grey text-xs font-i_regular_400 mb-2">
              Voice Language
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {VOICE_LANGUAGES.map((lang) => {
                const active = voiceLanguage === lang.code;
                return (
                  <TouchableOpacity
                    key={lang.code}
                    onPress={() => {
                      setVoiceLanguage(lang.code);
                      void SecureStore.setItemAsync(
                        VOICE_LANGUAGE_KEY,
                        lang.code
                      );
                    }}
                    className={`px-3 py-1.5 rounded-full border ${
                      active
                        ? "bg-blue-100 border-blue-100"
                        : "bg-secondary-200 border-white/10"
                    }`}
                  >
                    <Text
                      className={`text-xs font-b_medium_500 ${
                        active ? "text-blue-200" : "text-white"
                      }`}
                    >
                      {lang.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Logout Button */}
          <TouchableOpacity
            onPress={handleLogout}
            className="bg-destructive rounded-xl py-4 px-4 my-4"
          >
            <Text className="text-white font-b_semibold_600 text-center text-base">
              Log Out
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Export Private Key Modal */}
      <Modal
        visible={showExportModal}
        transparent={true}
        animationType="fade"
        onRequestClose={handleCloseExportModal}
      >
        <View className="flex-1 bg-black/70 justify-center items-center px-5">
          <View className="w-full bg-[#1E2A4A] rounded-3xl p-6 border border-white/10">
            <Text className="text-white text-lg font-p_semibold_600 text-center mb-3">
              Your Private Key
            </Text>
            <Text className="text-grey text-xs font-i_regular_400 text-center leading-5 mb-5">
              Never share your private key. Anyone with it has full control of
              your funds.
            </Text>

            <View className="bg-[#0F214D] border border-blue-100/40 rounded-xl p-4 mb-4">
              <Text
                selectable={revealKey}
                className="text-champagne text-sm font-i_medium_500 text-center"
              >
                {revealKey
                  ? (exportedKey ?? "")
                  : "• • • • • • • • • • • • • • • • • • • • • • • •"}
              </Text>
            </View>

            <View className="flex-row gap-3 mb-5">
              <TouchableOpacity
                onPress={() => setRevealKey((prev) => !prev)}
                className="flex-1 bg-[#EFEDCE1A] rounded-xl py-3 items-center"
              >
                <Text className="text-white text-sm font-b_semibold_600">
                  {revealKey ? "Hide" : "Reveal"}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => void handleCopyPrivateKey()}
                className="flex-1 bg-secondary-200 rounded-xl py-3 items-center"
              >
                <Text className="text-white text-sm font-b_semibold_600">
                  Copy
                </Text>
              </TouchableOpacity>
            </View>

            <GradientButton
              onPress={handleCloseExportModal}
              colors={["#EFEDCE", "#5CC6FF"]}
              style={{ width: "100%" }}
            >
              <Text className="text-blue-200 font-b_semibold_600">Done</Text>
            </GradientButton>
          </View>
        </View>
      </Modal>

      {/* Logout Modal */}
      <LogoutModal
        visible={showLogoutModal}
        onClose={cancelLogout}
        onConfirm={() => void confirmLogout()}
      />

      <SavedContactsModal
        visible={showSavedContacts}
        onClose={() => setShowSavedContacts(false)}
      />

      <SpendingLimitsModal
        visible={showSpendingLimits}
        onClose={() => setShowSpendingLimits(false)}
      />
    </SafeAreaView>
  );
};

export default Settings;
