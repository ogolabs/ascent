import React from "react";
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import GradientButton from "@/components/GradientButton";
import type { VoiceState } from "@/hooks/useVoiceAssistant";
import { VoiceOrb } from "./VoiceOrb";

export type ChatEndedReason = "transaction_completed" | "chat_too_long";

export const QUICK_CHIPS = [
  { label: "Balance", prompt: "What's my balance?" },
  { label: "Send", prompt: "I want to send stablecoins" },
  { label: "Receive", prompt: "Show my receive address" },
  { label: "History", prompt: "Show my recent activity" },
  { label: "Bridge", prompt: "Which chains can I bridge USDC to?" },
  { label: "Impact", prompt: "Calculate my 2.5% annual impact contribution" },
  { label: "Mini-Apps", prompt: "Show curated mini-apps" },
] as const;

export type QuickChipItem = (typeof QUICK_CHIPS)[number];

interface AiCommandDockProps {
  endedReason: ChatEndedReason | null;
  onStartNewChat: () => void;
  isConversationActive: boolean;
  voiceState: VoiceState;
  voiceError: string | null;
  onEndVoice: () => void;
  inputText: string;
  onChangeInputText: (text: string) => void;
  isSending: boolean;
  onSendText: () => void;
  onChipPress: (chip: QuickChipItem) => void;
  onOrbPress: () => void;
}

export const AiCommandDock: React.FC<AiCommandDockProps> = ({
  endedReason,
  onStartNewChat,
  isConversationActive,
  voiceState,
  voiceError,
  onEndVoice,
  inputText,
  onChangeInputText,
  isSending,
  onSendText,
  onChipPress,
  onOrbPress,
}) => (
  <View className="px-4 pt-2 pb-3 bg-primary border-t border-white/10">
    {endedReason !== null ? (
      <View className="bg-secondary-200 border border-white/10 rounded-3xl p-4">
        <Text className="text-grey text-xs font-i_regular_400 text-center mb-3 leading-5">
          {endedReason === "transaction_completed"
            ? "Transfer complete! Your receipt is saved above. Start a new chat for your next request."
            : "This chat reached its limit. Start a new chat to keep things fast and clear."}
        </Text>
        <GradientButton
          colors={["#EFEDCE", "#5CC6FF"]}
          onPress={onStartNewChat}
          style={{ width: "100%" }}
        >
          <Text className="text-blue-200 font-b_semibold_600">
            Start New Chat
          </Text>
        </GradientButton>
      </View>
    ) : (
      <>
        {isConversationActive && (
          <View className="mb-2 px-3.5 py-2 rounded-2xl bg-secondary-200 border border-blue-100/30 flex-row items-center justify-between">
            <View className="flex-row items-center flex-1 mr-3">
              <View
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 4,
                  backgroundColor:
                    voiceState === "listening" ? "#AAF1FF" : "#5CC6FF",
                  marginRight: 8,
                }}
              />
              <Text className="text-waterspout text-xs font-i_medium_500">
                {voiceState === "listening"
                  ? "Listening — speak naturally"
                  : voiceState === "thinking"
                    ? "Thinking..."
                    : voiceState === "speaking"
                      ? "Speaking — tap orb to interrupt"
                      : "Voice chat active"}
              </Text>
            </View>
            <TouchableOpacity
              onPress={onEndVoice}
              className="bg-[#EFEDCE1A] px-3 py-1 rounded-full"
            >
              <Text className="text-champagne text-xs font-b_semibold_600">
                End
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {voiceError && (
          <View className="mb-2 px-3 py-2 rounded-xl bg-[#EFEDCE1A]">
            <Text className="text-xs font-i_regular_400 text-champagne">
              {voiceError}
            </Text>
          </View>
        )}

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingBottom: 10 }}
        >
          {QUICK_CHIPS.map((chip) => (
            <TouchableOpacity
              key={chip.label}
              onPress={() => onChipPress(chip)}
              className="bg-secondary-200 border border-white/10 rounded-full px-3.5 py-1.5"
            >
              <Text className="text-white text-xs font-b_medium_500">
                {chip.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View className="flex-row items-center gap-2.5">
          <View className="flex-1 flex-row items-center bg-[#EFEDCE1F] border border-blue-100 rounded-2xl px-3.5 py-1">
            <TextInput
              value={inputText}
              onChangeText={onChangeInputText}
              placeholder={
                isConversationActive
                  ? "Voice chat is active — or type here"
                  : "Ask Ascent or say 'Send 5 USDC to @alex'"
              }
              placeholderTextColor="#A5A5A5"
              className="flex-1 text-white text-sm font-i_regular_400 py-2.5"
              returnKeyType="send"
              onSubmitEditing={onSendText}
              editable={!isSending}
            />
            {isSending ? (
              <ActivityIndicator size="small" color="#5CC6FF" />
            ) : inputText.trim().length > 0 ? (
              <TouchableOpacity
                onPress={onSendText}
                className="ml-2 w-8 h-8 rounded-full bg-blue-100 items-center justify-center"
              >
                <Ionicons name="arrow-up" size={18} color="#050C1B" />
              </TouchableOpacity>
            ) : null}
          </View>

          <VoiceOrb
            state={voiceState}
            isConversationActive={isConversationActive}
            onPress={onOrbPress}
            size={48}
          />
        </View>
      </>
    )}
  </View>
);
