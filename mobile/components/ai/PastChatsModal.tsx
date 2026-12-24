import React from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import GradientButton from "@/components/GradientButton";
import { useAuth } from "@/contexts/AuthContext";
import { fetchAiSessions, type AiSessionSummary } from "@/services/aiApi";

interface PastChatsModalProps {
  visible: boolean;
  activeSessionId: string;
  onClose: () => void;
  onSelectSession: (sessionId: string) => void;
  onStartNewChat: () => void;
}

function formatSessionDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export const PastChatsModal: React.FC<PastChatsModalProps> = ({
  visible,
  activeSessionId,
  onClose,
  onSelectSession,
  onStartNewChat,
}) => {
  const insets = useSafeAreaInsets();
  const { user, getAccessToken } = useAuth();
  const walletAddress =
    user?.linked_accounts.find((a) => a.type === "wallet")?.address ?? "";

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["aiSessions", walletAddress],
    enabled: visible && Boolean(walletAddress),
    staleTime: 10_000,
    queryFn: async () => fetchAiSessions(await getAccessToken()),
  });

  const sessions = data?.sessions ?? [];

  const renderItem = ({ item }: { item: AiSessionSummary }) => {
    const isActive = item.sessionId === activeSessionId;
    const isCompleted = item.endedReason === "transaction_completed";
    const isFull = item.endedReason === "chat_too_long";

    return (
      <TouchableOpacity
        onPress={() => {
          onSelectSession(item.sessionId);
          onClose();
        }}
        className={`rounded-2xl p-3.5 mb-2.5 border ${
          isActive
            ? "bg-secondary-200 border-blue-100/60"
            : "bg-[#EFEDCE1A] border-white/10"
        }`}
      >
        <View className="flex-row items-start justify-between mb-1">
          <Text
            numberOfLines={2}
            className="text-white text-sm font-p_medium_500 flex-1 mr-2"
          >
            {item.preview}
          </Text>
          {isCompleted ? (
            <View className="bg-green/20 px-2 py-0.5 rounded-full">
              <Text className="text-green text-[10px] font-b_semibold_600">
                Completed
              </Text>
            </View>
          ) : isFull ? (
            <View className="bg-champagne/20 px-2 py-0.5 rounded-full">
              <Text className="text-champagne text-[10px] font-b_semibold_600">
                Ended
              </Text>
            </View>
          ) : null}
        </View>
        <View className="flex-row items-center justify-between">
          <Text className="text-grey-100 text-[11px] font-i_regular_400">
            {formatSessionDate(item.updatedAt)}
          </Text>
          <Text className="text-grey-100 text-[11px] font-i_regular_400">
            {item.messageCount} messages
          </Text>
        </View>
      </TouchableOpacity>
    );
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
          className="bg-[#1E2A4A] rounded-t-3xl px-5 pt-5 border-t border-white/10 max-h-[82%]"
          style={{ paddingBottom: Math.max(insets.bottom, 20) }}
        >
          <View className="flex-row items-center justify-between mb-4">
            <Text className="text-white text-lg font-p_semibold_600">
              Past Chats
            </Text>
            <View className="flex-row items-center gap-2">
              <TouchableOpacity
                onPress={() => void refetch()}
                className="w-8 h-8 rounded-full bg-[#EFEDCE1A] items-center justify-center"
              >
                <Ionicons name="refresh-outline" size={16} color="#5CC6FF" />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={onClose}
                className="w-8 h-8 rounded-full bg-[#EFEDCE1A] items-center justify-center"
              >
                <Ionicons name="close" size={18} color="white" />
              </TouchableOpacity>
            </View>
          </View>

          {isLoading ? (
            <View className="py-12 items-center">
              <ActivityIndicator size="small" color="#5CC6FF" />
            </View>
          ) : (
            <FlatList
              data={sessions}
              keyExtractor={(item) => item.sessionId}
              renderItem={renderItem}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 12 }}
              ListEmptyComponent={
                <View className="py-10 items-center">
                  <Ionicons
                    name="chatbubbles-outline"
                    size={36}
                    color="#669199"
                  />
                  <Text className="text-grey text-xs font-i_regular_400 mt-3 text-center">
                    No saved chats yet. Your conversations and receipts will
                    appear here.
                  </Text>
                </View>
              }
            />
          )}

          <GradientButton
            colors={["#EFEDCE", "#5CC6FF"]}
            onPress={() => {
              onStartNewChat();
              onClose();
            }}
            style={{ width: "100%", marginTop: 8 }}
          >
            <Text className="text-blue-200 font-b_semibold_600">
              Start New Chat
            </Text>
          </GradientButton>
        </View>
      </View>
    </Modal>
  );
};
