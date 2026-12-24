import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { SafeAreaView } from "react-native-safe-area-context";
import QRCodeScanner from "@/components/QRScanner";
import {
  AiCommandDock,
  type ChatEndedReason,
  type QuickChipItem,
} from "@/components/ai/AiCommandDock";
import { BalanceCard } from "@/components/ai/BalanceCard";
import { BalanceHeaderPill } from "@/components/ai/BalanceHeaderPill";
import { BridgeQuoteCard } from "@/components/ai/BridgeQuoteCard";
import { GoalCard } from "@/components/ai/GoalCard";
import { HistoryCard } from "@/components/ai/HistoryCard";
import { MiniAppCard } from "@/components/ai/MiniAppCard";
import { PastChatsModal } from "@/components/ai/PastChatsModal";
import { PaymentLinkCard } from "@/components/ai/PaymentLinkCard";
import { ReceiptCard, type InlineReceiptData } from "@/components/ai/ReceiptCard";
import { ReceiveCard } from "@/components/ai/ReceiveCard";
import { TransferConfirmCard } from "@/components/ai/TransferConfirmCard";
import { useAuth } from "@/contexts/AuthContext";
import { useTokenBalances } from "@/hooks/useTokenBalances";
import { useVoiceAssistant } from "@/hooks/useVoiceAssistant";
import SendTokensModal from "@/modals/SendTokensModal/SendTokensModal";
import {
  fetchAiHistory,
  saveAiSessionReceipt,
  sendAiChatMessage,
  type AiInlineCardData,
} from "@/services/aiApi";
import type { WalletAccount } from "@/types/types";

const MAX_SESSION_MESSAGES = 24;

interface StreamMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  card?: AiInlineCardData;
  receipt?: InlineReceiptData;
}

interface AiStreamCacheState {
  sessionId: string;
  messages: StreamMessage[];
  endedReason: ChatEndedReason | null;
  hydrated?: boolean;
}

function createSessionId(): string {
  return `chat-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
}

function getSessionStorageKey(walletKey: string): string {
  return `ascent_ai_session_${walletKey.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
}

export default function AiCommandScreen() {
  const { user, getAccessToken } = useAuth();

  const walletAccount = user?.linked_accounts.find(
    (account) => account.type === "wallet"
  ) as WalletAccount | undefined;
  const walletAddress = walletAccount?.address as `0x${string}` | undefined;

  const { data: tokenData, refetch: refetchBalances } = useTokenBalances(
    walletAddress,
    {
      enabled: Boolean(walletAddress),
      staleTime: 30_000,
      refetchInterval: 900_000,
    }
  );

  const queryClient = useQueryClient();
  const cacheKey = useMemo(
    () => ["aiChatStream", walletAddress ?? "anon"] as const,
    [walletAddress]
  );

  const [streamState, setStreamState] = useState<AiStreamCacheState>(
    () =>
      queryClient.getQueryData<AiStreamCacheState>(cacheKey) ?? {
        sessionId: "default",
        messages: [],
        endedReason: null,
      }
  );
  const { messages, endedReason, sessionId } = streamState;

  const [inputText, setInputText] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isHydrating, setIsHydrating] = useState<boolean>(
    () => !queryClient.getQueryData<AiStreamCacheState>(cacheKey)?.hydrated
  );
  const [balanceVisible, setBalanceVisible] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showSendModal, setShowSendModal] = useState(false);
  const [showQRScanner, setShowQRScanner] = useState(false);
  const [showPastChats, setShowPastChats] = useState(false);
  const [scannedRecipient, setScannedRecipient] = useState("");

  const listRef = useRef<FlatList<StreamMessage>>(null);
  const hasHydratedKeyRef = useRef<string | null>(null);
  const sendMessageRef = useRef<
    (text: string, options?: { fromVoice?: boolean }) => Promise<void>
  >(async () => {});

  const updateStreamState = useCallback(
    (updater: (prev: AiStreamCacheState) => AiStreamCacheState) => {
      setStreamState((prev) => {
        const next = updater(prev);
        queryClient.setQueryData<AiStreamCacheState>(cacheKey, next);
        return next;
      });
    },
    [cacheKey, queryClient]
  );

  const voice = useVoiceAssistant({
    onFinalTranscript: (transcript) => {
      void sendMessageRef.current(transcript, { fromVoice: true });
    },
  });

  const totalBalanceDisplay =
    typeof tokenData?.totalBalance === "number"
      ? `$${tokenData.totalBalance.toFixed(2)}`
      : "$0.00";

  const scrollToEnd = useCallback(() => {
    setTimeout(() => {
      listRef.current?.scrollToEnd({ animated: true });
    }, 80);
  }, []);

  useEffect(() => {
    const keyId = cacheKey[1];
    if (!walletAddress) {
      return;
    }

    let cancelled = false;
    void (async () => {
      const cached = queryClient.getQueryData<AiStreamCacheState>(cacheKey);
      if (cached?.hydrated) {
        hasHydratedKeyRef.current = keyId;
        if (!cancelled) {
          setStreamState(cached);
          setIsHydrating(false);
        }
        return;
      }
      if (hasHydratedKeyRef.current === keyId) {
        return;
      }
      hasHydratedKeyRef.current = keyId;

      try {
        const storageKey = getSessionStorageKey(keyId);
        const savedSessionId =
          (await SecureStore.getItemAsync(storageKey).catch(() => null)) ||
          "default";
        const accessToken = await getAccessToken();
        if (!accessToken) {
          if (!cancelled) {
            setStreamState((prev) => ({
              ...prev,
              sessionId: savedSessionId,
              hydrated: true,
            }));
          }
          return;
        }

        const history = await fetchAiHistory(accessToken, savedSessionId);
        if (cancelled) return;

        const existing = queryClient.getQueryData<AiStreamCacheState>(cacheKey);
        if (
          existing &&
          (existing.messages.length > 0 || existing.endedReason !== null)
        ) {
          return;
        }

        const hydrated: StreamMessage[] = history.messages.map((item, idx) => ({
          id: `hist-${idx}-${item.createdAt}`,
          role: item.role,
          text: item.text,
          ...(item.card ? { card: item.card } : {}),
          ...(item.receipt ? { receipt: item.receipt } : {}),
        }));
        const nextState: AiStreamCacheState = {
          sessionId: savedSessionId,
          messages: hydrated,
          endedReason:
            history.endedReason ??
            (history.sessionLimitReached || hydrated.length >= MAX_SESSION_MESSAGES
              ? "chat_too_long"
              : null),
          hydrated: true,
        };
        queryClient.setQueryData<AiStreamCacheState>(cacheKey, nextState);
        setStreamState(nextState);
        if (hydrated.length > 0) {
          scrollToEnd();
        }
      } finally {
        if (!cancelled) {
          setIsHydrating(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [cacheKey, getAccessToken, queryClient, scrollToEnd, walletAddress]);

  const startNewChat = useCallback(() => {
    voice.endConversation();
    voice.setVoiceError(null);
    setInputText("");
    setIsHydrating(false);
    const nextSessionId = createSessionId();
    updateStreamState(() => ({
      sessionId: nextSessionId,
      messages: [],
      endedReason: null,
      hydrated: true,
    }));
    void SecureStore.setItemAsync(
      getSessionStorageKey(cacheKey[1]),
      nextSessionId
    ).catch(() => undefined);
    void queryClient.invalidateQueries({ queryKey: ["aiSessions"] });
  }, [cacheKey, queryClient, updateStreamState, voice]);

  const handleSelectSession = useCallback(
    async (selectedSessionId: string) => {
      voice.endConversation();
      voice.setVoiceError(null);
      setInputText("");
      setIsHydrating(true);
      try {
        const accessToken = await getAccessToken();
        if (!accessToken) return;
        const history = await fetchAiHistory(accessToken, selectedSessionId);
        const hydrated: StreamMessage[] = history.messages.map((item, idx) => ({
          id: `hist-${selectedSessionId}-${idx}-${item.createdAt}`,
          role: item.role,
          text: item.text,
          ...(item.card ? { card: item.card } : {}),
          ...(item.receipt ? { receipt: item.receipt } : {}),
        }));
        const nextState: AiStreamCacheState = {
          sessionId: selectedSessionId,
          messages: hydrated,
          endedReason:
            history.endedReason ??
            (history.sessionLimitReached || hydrated.length >= MAX_SESSION_MESSAGES
              ? "chat_too_long"
              : null),
          hydrated: true,
        };
        queryClient.setQueryData<AiStreamCacheState>(cacheKey, nextState);
        setStreamState(nextState);
        void SecureStore.setItemAsync(
          getSessionStorageKey(cacheKey[1]),
          selectedSessionId
        ).catch(() => undefined);
        if (hydrated.length > 0) {
          scrollToEnd();
        }
      } finally {
        setIsHydrating(false);
      }
    },
    [cacheKey, getAccessToken, queryClient, scrollToEnd, voice]
  );

  const handleSendMessage = useCallback(
    async (rawText: string, options?: { fromVoice?: boolean }) => {
      const trimmed = rawText.trim();
      if (!trimmed || isSending || endedReason !== null) return;

      if (!options?.fromVoice && voice.isConversationActive) {
        voice.endConversation();
      } else {
        voice.stopSpeaking();
      }
      voice.setVoiceError(null);
      setInputText("");
      setIsSending(true);
      voice.setVoiceState("thinking");

      const activeSessionId = sessionId;
      const userMsg: StreamMessage = {
        id: `u-${Date.now()}`,
        role: "user",
        text: trimmed,
      };
      updateStreamState((prev) => ({
        ...prev,
        messages: [...prev.messages, userMsg],
      }));
      scrollToEnd();

      try {
        const accessToken = await getAccessToken();
        const res = await sendAiChatMessage(accessToken, {
          message: trimmed,
          sessionId: activeSessionId,
        });
        const assistantMsg: StreamMessage = {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: res.reply,
          card: res.card,
        };
        let reachedLimit = Boolean(res.sessionLimitReached);
        updateStreamState((prev) => {
          const nextMessages = [...prev.messages, assistantMsg];
          if (nextMessages.length >= MAX_SESSION_MESSAGES) {
            reachedLimit = true;
          }
          return {
            ...prev,
            messages: nextMessages,
            endedReason: reachedLimit ? "chat_too_long" : prev.endedReason,
          };
        });
        scrollToEnd();
        if (reachedLimit) {
          voice.deactivateConversationKeepSpeaking();
        }
        void voice.speakReply(res.reply);
      } catch (err) {
        const friendly =
          err instanceof Error
            ? err.message
            : "I couldn't process that right now. Please try again.";
        updateStreamState((prev) => ({
          ...prev,
          messages: [
            ...prev.messages,
            {
              id: `e-${Date.now()}`,
              role: "assistant",
              text: friendly,
            },
          ],
        }));
        voice.handleTurnError();
        scrollToEnd();
      } finally {
        setIsSending(false);
      }
    },
    [
      endedReason,
      getAccessToken,
      isSending,
      scrollToEnd,
      sessionId,
      updateStreamState,
      voice,
    ]
  );

  useEffect(() => {
    sendMessageRef.current = handleSendMessage;
  }, [handleSendMessage]);

  const handleOrbPress = () => {
    if (endedReason !== null) return;
    if (!voice.isConversationActive) {
      void voice.startConversation();
      return;
    }
    if (voice.voiceState === "speaking") {
      void voice.interruptAndListen();
      return;
    }
    voice.endConversation();
  };

  const handleNewChatPress = () => {
    if (endedReason !== null) {
      startNewChat();
      return;
    }
    Alert.alert("Start New Chat", "Start a fresh conversation with Ascent AI?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "New Chat",
        onPress: startNewChat,
      },
    ]);
  };

  const handleChipPress = (chip: QuickChipItem) => {
    if (endedReason !== null) return;
    void handleSendMessage(chip.prompt);
  };

  const renderCard = (card: AiInlineCardData, messageId: string) => {
    switch (card.type) {
      case "balance":
        return (
          <BalanceCard
            data={card}
            balanceVisible={balanceVisible}
            onReceivePress={() => router.push("/(wallet)/receive")}
            onSendPress={() => {
              setScannedRecipient("");
              setShowSendModal(true);
            }}
          />
        );
      case "transfer_confirm":
        return (
          <TransferConfirmCard
            data={card}
            onSuccess={(receipt) => {
              voice.endConversation();
              updateStreamState((prev) => ({
                ...prev,
                messages: prev.messages.map((m) =>
                  m.id === messageId ? { ...m, receipt } : m
                ),
                endedReason: "transaction_completed",
              }));
              void (async () => {
                await saveAiSessionReceipt(
                  await getAccessToken(),
                  sessionId,
                  receipt
                );
                void queryClient.invalidateQueries({
                  queryKey: ["aiSessions"],
                });
              })();
              void refetchBalances();
            }}
          />
        );
      case "history":
        return (
          <HistoryCard
            data={card}
            onViewAll={() => router.push("/(wallet)/token-transactions")}
          />
        );
      case "receive":
        return (
          <ReceiveCard
            data={card}
            onShowQr={() => router.push("/(wallet)/receive")}
          />
        );
      case "bridge_quote":
        return <BridgeQuoteCard data={card} />;
      case "payment_link":
        return <PaymentLinkCard data={card} />;
      case "mini_app":
        return <MiniAppCard data={card} />;
      case "goal":
        return <GoalCard data={card} />;
      default:
        return null;
    }
  };

  const renderMessage = ({ item }: { item: StreamMessage }) => {
    const isUser = item.role === "user";
    return (
      <View
        className={`mb-3 px-4 ${isUser ? "items-end" : "items-start"}`}
      >
        <View
          className={`max-w-[92%] rounded-2xl px-4 py-3 ${
            isUser
              ? "bg-secondary-200 border border-blue-100/30"
              : "bg-[#EFEDCE1A] border border-white/10"
          }`}
        >
          <Text className="text-white text-sm font-i_regular_400 leading-5">
            {item.text}
          </Text>
        </View>
        {item.receipt ? (
          <View className="w-full">
            <ReceiptCard data={item.receipt} />
          </View>
        ) : item.card ? (
          <View className="w-full">{renderCard(item.card, item.id)}</View>
        ) : null}
      </View>
    );
  };

  const renderEmptyState = () => {
    if (isHydrating) {
      return (
        <View className="flex-1 justify-center items-center py-10">
          <ActivityIndicator size="small" color="#5CC6FF" />
        </View>
      );
    }

    return (
      <View className="flex-1 justify-center items-center px-6 py-10">
        <Image
          source={require("../../assets/icons/ascent-ai-orb-1024.png")}
          style={{ width: 72, height: 72, borderRadius: 36, marginBottom: 16 }}
          resizeMode="cover"
        />
        <Text className="text-white text-xl font-p_semibold_600 text-center mb-2">
          Ask Ascent anything
        </Text>
        <Text className="text-grey text-sm font-i_regular_400 text-center mb-6 leading-5">
          Check your digital dollar balance, draft zero-gas transfers by voice or
          text, or explore curated mini-apps — every send stays biometric-protected.
        </Text>

        <View className="w-full gap-2.5">
          {[
            "What's my balance?",
            "Show my recent activity",
            "Calculate my 2.5% annual impact contribution",
            "Which chains can I bridge USDC to?",
          ].map((suggestion) => (
            <TouchableOpacity
              key={suggestion}
              onPress={() => void handleSendMessage(suggestion)}
              className="bg-[#EFEDCE1A] border border-white/10 rounded-2xl px-4 py-3 flex-row items-center justify-between"
            >
              <Text className="text-white text-xs font-i_medium_500">
                {suggestion}
              </Text>
              <Ionicons name="arrow-forward" size={14} color="#5CC6FF" />
            </TouchableOpacity>
          ))}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      className="flex-1 bg-primary"
    >
      <BalanceHeaderPill
        totalBalanceDisplay={totalBalanceDisplay}
        balanceVisible={balanceVisible}
        onToggleBalanceVisible={() => setBalanceVisible((v) => !v)}
        drawerOpen={drawerOpen}
        onToggleDrawer={() => setDrawerOpen((prev) => !prev)}
        tokens={tokenData?.tokens ?? []}
        hasMessages={messages.length > 0}
        onReceivePress={() => router.push("/(wallet)/receive")}
        onQrPress={() => {
          if (voice.isConversationActive) voice.endConversation();
          setShowQRScanner(true);
        }}
        onPastChatsPress={() => {
          if (voice.isConversationActive) voice.endConversation();
          setShowPastChats(true);
        }}
        onNewChatPress={handleNewChatPress}
        onSendPress={() => {
          setDrawerOpen(false);
          if (voice.isConversationActive) voice.endConversation();
          setScannedRecipient("");
          setShowSendModal(true);
        }}
        onActivityPress={() => {
          setDrawerOpen(false);
          router.push("/(wallet)/token-transactions");
        }}
      />

      {/* Main Stream + Command Dock */}
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
      >
        <FlatList
          ref={listRef}
          data={messages}
          renderItem={renderMessage}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={renderEmptyState}
          contentContainerStyle={{
            flexGrow: 1,
            paddingTop: 8,
            paddingBottom: 12,
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        />

        <AiCommandDock
          endedReason={endedReason}
          onStartNewChat={startNewChat}
          isConversationActive={voice.isConversationActive}
          voiceState={voice.voiceState}
          voiceError={voice.voiceError}
          onEndVoice={voice.endConversation}
          inputText={inputText}
          onChangeInputText={setInputText}
          isSending={isSending}
          onSendText={() => void handleSendMessage(inputText)}
          onChipPress={handleChipPress}
          onOrbPress={handleOrbPress}
        />
      </KeyboardAvoidingView>

      <QRCodeScanner
        visible={showQRScanner}
        onClose={() => setShowQRScanner(false)}
        onScanSuccess={(addr) => {
          setScannedRecipient(addr);
          setShowQRScanner(false);
          setShowSendModal(true);
        }}
      />

      <SendTokensModal
        visible={showSendModal}
        onClose={() => {
          setShowSendModal(false);
          setScannedRecipient("");
        }}
        navigation={router}
        initialRecipientAddress={scannedRecipient}
      />

      <PastChatsModal
        visible={showPastChats}
        activeSessionId={sessionId}
        onClose={() => setShowPastChats(false)}
        onSelectSession={(id) => void handleSelectSession(id)}
        onStartNewChat={startNewChat}
      />
    </SafeAreaView>
  );
}
