import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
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
  deleteSavedContact,
  fetchSavedContacts,
  saveContactNickname,
  type SavedContactItem,
} from "@/services/walletApi";
import { formatAddress } from "@/utils/walletUtils";

interface SavedContactsModalProps {
  visible: boolean;
  onClose: () => void;
}

export const SavedContactsModal: React.FC<SavedContactsModalProps> = ({
  visible,
  onClose,
}) => {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { user, getAccessToken } = useAuth();
  const walletAddress =
    user?.linked_accounts.find((a) => a.type === "wallet")?.address ?? "";
  const queryKey = ["savedContacts", walletAddress] as const;

  const [nickname, setNickname] = useState("");
  const [recipient, setRecipient] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const { data: contacts = [], isLoading } = useQuery<SavedContactItem[]>({
    queryKey,
    enabled: visible && Boolean(walletAddress),
    staleTime: 30_000,
    queryFn: async () => fetchSavedContacts(await getAccessToken()),
  });

  const handleSave = async () => {
    const cleanNick = nickname.trim();
    const cleanRec = recipient.trim();
    if (cleanNick.length < 2 || cleanRec.length < 2) {
      Alert.alert("Missing Info", "Enter both a nickname and recipient.");
      return;
    }

    setIsSaving(true);
    try {
      await saveContactNickname(await getAccessToken(), {
        nickname: cleanNick,
        recipient: cleanRec,
      });
      setNickname("");
      setRecipient("");
      void queryClient.invalidateQueries({ queryKey });
    } catch (error) {
      Alert.alert(
        "Could Not Save Contact",
        error instanceof Error ? error.message : "Please try again."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = (item: SavedContactItem) => {
    Alert.alert("Remove Contact", `Remove "${item.nickname}" from saved contacts?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () => {
          void (async () => {
            try {
              await deleteSavedContact(await getAccessToken(), item.nickname);
              void queryClient.invalidateQueries({ queryKey });
            } catch (error) {
              Alert.alert(
                "Error",
                error instanceof Error ? error.message : "Could not remove contact."
              );
            }
          })();
        },
      },
    ]);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black/60 justify-end">
        <View
          className="bg-[#1E2A4A] rounded-t-3xl px-5 pt-5 border-t border-white/10 max-h-[85%]"
          style={{ paddingBottom: Math.max(insets.bottom, 20) }}
        >
          <View className="flex-row items-center justify-between mb-4">
            <Text className="text-white text-lg font-p_semibold_600">
              Saved Contacts
            </Text>
            <TouchableOpacity
              onPress={onClose}
              className="w-8 h-8 rounded-full bg-[#EFEDCE1A] items-center justify-center"
            >
              <Ionicons name="close" size={18} color="white" />
            </TouchableOpacity>
          </View>

          <Text className="text-grey-100 text-xs font-i_regular_400 mb-3">
            Save nicknames like &ldquo;Mom&rdquo; so you can pay them faster by voice or text.
          </Text>

          <View className="bg-primary rounded-2xl p-3.5 border border-white/10 mb-4 gap-2.5">
            <TextInput
              value={nickname}
              onChangeText={setNickname}
              placeholder="Nickname (e.g. Mom)"
              placeholderTextColor="#A5A5A5"
              className="rounded-xl px-3.5 py-2.5 text-sm font-i_regular_400 bg-[#EFEDCE1F] border border-blue-100 text-white"
            />
            <TextInput
              value={recipient}
              onChangeText={setRecipient}
              placeholder="@handle, email, or 0x address"
              placeholderTextColor="#A5A5A5"
              autoCapitalize="none"
              autoCorrect={false}
              className="rounded-xl px-3.5 py-2.5 text-sm font-i_regular_400 bg-[#EFEDCE1F] border border-blue-100 text-white"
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
                  Save Contact
                </Text>
              )}
            </GradientButton>
          </View>

          {isLoading ? (
            <View className="py-8 items-center">
              <ActivityIndicator size="small" color="#5CC6FF" />
            </View>
          ) : (
            <FlatList
              data={contacts}
              keyExtractor={(item) => item.nickname}
              showsVerticalScrollIndicator={false}
              renderItem={({ item }) => (
                <View className="flex-row items-center justify-between bg-[#EFEDCE1A] rounded-2xl px-4 py-3 mb-2 border border-white/10">
                  <View className="flex-1 mr-3">
                    <Text className="text-white text-sm font-p_medium_500">
                      {item.nickname}
                    </Text>
                    <Text className="text-grey-100 text-xs font-i_regular_400 mt-0.5">
                      {item.handle
                        ? `@${item.handle}`
                        : formatAddress(item.walletAddress)}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => handleDelete(item)}
                    className="w-8 h-8 rounded-full bg-primary items-center justify-center"
                  >
                    <Ionicons name="trash-outline" size={16} color="#F21B1B" />
                  </TouchableOpacity>
                </View>
              )}
              ListEmptyComponent={
                <Text className="text-grey-100 text-xs font-i_regular_400 text-center py-6">
                  No saved contacts yet.
                </Text>
              }
            />
          )}
        </View>
      </View>
    </Modal>
  );
};
