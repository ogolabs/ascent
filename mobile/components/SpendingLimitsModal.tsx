import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import GradientButton from "@/components/GradientButton";
import { useAuth } from "@/contexts/AuthContext";
import {
  fetchUserProfile,
  updateSpendingLimits,
  type UserProfileData,
} from "@/services/walletApi";

interface SpendingLimitsModalProps {
  visible: boolean;
  onClose: () => void;
}

function parseOptionalLimit(raw: string): number | null | "invalid" {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num <= 0 || num > 1_000_000) {
    return "invalid";
  }
  return num;
}

export const SpendingLimitsModal: React.FC<SpendingLimitsModalProps> = ({
  visible,
  onClose,
}) => {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { user, getAccessToken } = useAuth();
  const walletAddress =
    user?.linked_accounts.find((a) => a.type === "wallet")?.address ?? "";
  const profileQueryKey = ["userProfile", walletAddress] as const;

  const { data: profile } = useQuery<UserProfileData | null>({
    queryKey: profileQueryKey,
    enabled: visible && Boolean(walletAddress),
    staleTime: 30_000,
    queryFn: async () => fetchUserProfile(await getAccessToken()),
  });

  const [draftPerTx, setDraftPerTx] = useState<string | null>(null);
  const [draftDaily, setDraftDaily] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const perTxInput =
    draftPerTx ??
    (profile?.spendingLimits?.perTxUsd
      ? String(profile.spendingLimits.perTxUsd)
      : "");
  const dailyInput =
    draftDaily ??
    (profile?.spendingLimits?.dailyUsd
      ? String(profile.spendingLimits.dailyUsd)
      : "");

  const handleClose = () => {
    setDraftPerTx(null);
    setDraftDaily(null);
    onClose();
  };

  const handleSave = async () => {
    const perTxUsd = parseOptionalLimit(perTxInput);
    const dailyUsd = parseOptionalLimit(dailyInput);

    if (perTxUsd === "invalid" || dailyUsd === "invalid") {
      Alert.alert(
        "Invalid Limit",
        "Enter positive USD amounts up to $1,000,000, or leave blank for no limit."
      );
      return;
    }

    setIsSaving(true);
    try {
      const updated = await updateSpendingLimits(await getAccessToken(), {
        perTxUsd,
        dailyUsd,
      });
      queryClient.setQueryData<UserProfileData | null>(
        profileQueryKey,
        updated
      );
      Alert.alert("Saved", "Your spending limits have been updated.");
      handleClose();
    } catch (error) {
      Alert.alert(
        "Could Not Save Limits",
        error instanceof Error ? error.message : "Please try again."
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <View className="flex-1 bg-black/60 justify-end">
        <View
          className="bg-[#1E2A4A] rounded-t-3xl px-5 pt-5 border-t border-white/10"
          style={{ paddingBottom: Math.max(insets.bottom, 24) }}
        >
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-white text-lg font-p_semibold_600">
              Spending Limits
            </Text>
            <TouchableOpacity
              onPress={handleClose}
              className="w-8 h-8 rounded-full bg-[#EFEDCE1A] items-center justify-center"
            >
              <Ionicons name="close" size={18} color="white" />
            </TouchableOpacity>
          </View>

          <Text className="text-grey-100 text-xs font-i_regular_400 mb-5 leading-5">
            Protect your wallet by capping how much can be sent per transfer or
            per day. Leave blank for no limit.
          </Text>

          <Text className="text-white text-xs font-p_medium_500 mb-1.5">
            Per-Transfer Limit (USD)
          </Text>
          <TextInput
            value={perTxInput}
            onChangeText={setDraftPerTx}
            placeholder="e.g. 50 (optional)"
            placeholderTextColor="#A5A5A5"
            keyboardType="decimal-pad"
            className="rounded-xl px-4 py-3 text-sm font-i_regular_400 bg-[#EFEDCE1F] border border-blue-100 text-white mb-4"
          />

          <Text className="text-white text-xs font-p_medium_500 mb-1.5">
            Daily Limit (USD)
          </Text>
          <TextInput
            value={dailyInput}
            onChangeText={setDraftDaily}
            placeholder="e.g. 200 (optional)"
            placeholderTextColor="#A5A5A5"
            keyboardType="decimal-pad"
            className="rounded-xl px-4 py-3 text-sm font-i_regular_400 bg-[#EFEDCE1F] border border-blue-100 text-white mb-6"
          />

          <GradientButton
            colors={["#EFEDCE", "#5CC6FF"]}
            onPress={() => void handleSave()}
            disabled={isSaving}
            style={{ width: "100%" }}
          >
            {isSaving ? (
              <ActivityIndicator color="#050C1B" />
            ) : (
              <Text className="text-blue-200 font-b_semibold_600">
                Save Limits
              </Text>
            )}
          </GradientButton>
        </View>
      </View>
    </Modal>
  );
};
