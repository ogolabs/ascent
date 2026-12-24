import { useCallback, useEffect, useRef, useState } from "react";
import { Platform } from "react-native";
import { requireOptionalNativeModule } from "expo";
import * as Haptics from "expo-haptics";
import * as SecureStore from "expo-secure-store";
import * as Speech from "expo-speech";
import { setSystemPromptActive } from "@/utils/appLockGuard";
import { devError, devLog, devWarn } from "@/utils/devLog";
import { formatTextForSpeech } from "@/utils/speechText";

export type VoiceState = "idle" | "listening" | "thinking" | "speaking";

export const VOICE_REPLIES_KEY = "voiceRepliesEnabled";
export const VOICE_LANGUAGE_KEY = "voiceLanguage";

const TURN_PAUSE_COMMIT_MS = 1_500;
const RESUME_AFTER_SPEAK_MS = 350;
const REOPEN_AFTER_SILENCE_MS = 300;
const REOPEN_AFTER_ERROR_MS = 600;
const BARGE_IN_DELAY_MS = 120;
const MAX_SILENT_CYCLES = 3;

const CONTEXTUAL_PHRASES = [
  "Ascent",
  "USDC",
  "USDT",
  "tUSDC",
  "tUSDT",
  "Electroneum",
  "Hyperlane",
  "Fee Inclusive",
  "Fee on Top",
];

interface SpeechRecognitionModuleLike {
  requestPermissionsAsync: () => Promise<{ granted: boolean }>;
  start: (options: {
    lang: string;
    interimResults: boolean;
    continuous: boolean;
    addsPunctuation?: boolean;
    contextualStrings?: string[];
    iosTaskHint?: string;
    androidIntentOptions?: Record<string, unknown>;
  }) => void;
  stop: () => void;
  abort?: () => void;
  addListener: (
    event: string,
    listener: (payload: {
      results?: { transcript?: string }[];
      isFinal?: boolean;
      error?: string;
      message?: string;
    }) => void
  ) => { remove: () => void };
}

function getOptionalSpeechRecognitionModule(): SpeechRecognitionModuleLike | null {
  try {
    return requireOptionalNativeModule<SpeechRecognitionModuleLike>(
      "ExpoSpeechRecognition"
    );
  } catch {
    return null;
  }
}

export function useVoiceAssistant(options: {
  onFinalTranscript: (text: string) => void;
}) {
  const onFinalTranscriptRef = useRef(options.onFinalTranscript);
  useEffect(() => {
    onFinalTranscriptRef.current = options.onFinalTranscript;
  }, [options.onFinalTranscript]);

  const [speechModule] = useState<SpeechRecognitionModuleLike | null>(() =>
    getOptionalSpeechRecognitionModule()
  );
  const isVoiceRecognitionAvailable = Boolean(speechModule);

  const [voiceState, setVoiceState] = useState<VoiceState>("idle");
  const [isConversationActive, setIsConversationActive] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const voiceStateRef = useRef<VoiceState>("idle");
  useEffect(() => {
    voiceStateRef.current = voiceState;
  }, [voiceState]);

  const conversationActiveRef = useRef(false);
  const micGuardActiveRef = useRef(false);
  const accumulatedSegmentsRef = useRef<string[]>([]);
  const currentSegmentRef = useRef("");
  const turnCommitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const turnCommittedRef = useRef(false);
  const silentCyclesRef = useRef(0);
  const preferredVoiceCacheRef = useRef<Map<string, string | undefined>>(
    new Map()
  );

  const acquireMicGuard = useCallback(() => {
    if (micGuardActiveRef.current) return;
    micGuardActiveRef.current = true;
    setSystemPromptActive(true);
  }, []);

  const releaseMicGuard = useCallback(() => {
    if (!micGuardActiveRef.current) return;
    micGuardActiveRef.current = false;
    setSystemPromptActive(false);
  }, []);

  const clearTurnTimer = useCallback(() => {
    if (turnCommitTimerRef.current) {
      clearTimeout(turnCommitTimerRef.current);
      turnCommitTimerRef.current = null;
    }
  }, []);

  const clearResumeTimer = useCallback(() => {
    if (resumeTimerRef.current) {
      clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = null;
    }
  }, []);

  const clearBuffers = useCallback(() => {
    accumulatedSegmentsRef.current = [];
    currentSegmentRef.current = "";
  }, []);

  const resolvePreferredVoice = useCallback(
    async (language: string): Promise<string | undefined> => {
      if (preferredVoiceCacheRef.current.has(language)) {
        return preferredVoiceCacheRef.current.get(language);
      }

      try {
        const voices = await Speech.getAvailableVoicesAsync();
        const normalizedLang = language.toLowerCase();
        const prefix = normalizedLang.split("-")[0];

        const exactMatches = voices.filter(
          (v) => v.language.toLowerCase() === normalizedLang
        );
        const candidates =
          exactMatches.length > 0
            ? exactMatches
            : voices.filter((v) =>
                v.language.toLowerCase().startsWith(prefix)
              );

        const rankVoice = (v: Speech.Voice): number => {
          let score = 0;
          if (v.quality === Speech.VoiceQuality.Enhanced) score += 10;
          const lowerName = `${v.name} ${v.identifier}`.toLowerCase();
          if (lowerName.includes("neural")) score += 6;
          if (lowerName.includes("natural")) score += 5;
          if (lowerName.includes("siri")) score += 4;
          if (lowerName.includes("network")) score += 3;
          return score;
        };

        const best = [...candidates].sort(
          (a, b) => rankVoice(b) - rankVoice(a)
        )[0];
        preferredVoiceCacheRef.current.set(language, best?.identifier);
        return best?.identifier;
      } catch {
        return undefined;
      }
    },
    []
  );

  const endConversation = useCallback(() => {
    conversationActiveRef.current = false;
    setIsConversationActive(false);
    clearTurnTimer();
    clearResumeTimer();
    clearBuffers();
    turnCommittedRef.current = true;
    silentCyclesRef.current = 0;
    releaseMicGuard();

    try {
      speechModule?.abort?.();
    } catch {
      // Ignore abort errors
    }
    void Speech.stop();
    setVoiceState("idle");
  }, [clearBuffers, clearResumeTimer, clearTurnTimer, releaseMicGuard, speechModule]);

  const deactivateConversationKeepSpeaking = useCallback(() => {
    conversationActiveRef.current = false;
    setIsConversationActive(false);
    clearTurnTimer();
    clearResumeTimer();
    clearBuffers();
    turnCommittedRef.current = true;
    silentCyclesRef.current = 0;
    releaseMicGuard();

    try {
      speechModule?.abort?.();
    } catch {
      // Ignore abort errors
    }
  }, [clearBuffers, clearResumeTimer, clearTurnTimer, releaseMicGuard, speechModule]);

  const openMicrophone = useCallback(async () => {
    const mod = speechModule;
    if (!mod || !conversationActiveRef.current) return;

    clearTurnTimer();
    clearResumeTimer();
    clearBuffers();
    turnCommittedRef.current = false;

    acquireMicGuard();
    try {
      await Speech.stop();
      if (!conversationActiveRef.current) {
        releaseMicGuard();
        return;
      }

      const lang =
        (await SecureStore.getItemAsync(VOICE_LANGUAGE_KEY)) || "en-US";
      const supportsContinuous =
        Platform.OS === "ios" ||
        (Platform.OS === "android" && Number(Platform.Version) >= 33);

      mod.start({
        lang,
        interimResults: true,
        continuous: supportsContinuous,
        addsPunctuation: true,
        iosTaskHint: "dictation",
        contextualStrings: CONTEXTUAL_PHRASES,
        androidIntentOptions: {
          EXTRA_LANGUAGE_MODEL: "free_form",
          EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS: 1800,
          EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS: 1400,
        },
      });
    } catch (err) {
      releaseMicGuard();
      devError("Voice", "Failed to open microphone", {
        message: err instanceof Error ? err.message : "Unknown error",
      });
      endConversation();
      setVoiceError("Voice chat couldn't start. Please try typing instead.");
    }
  }, [
    acquireMicGuard,
    clearBuffers,
    clearResumeTimer,
    clearTurnTimer,
    endConversation,
    releaseMicGuard,
    speechModule,
  ]);

  const scheduleReopen = useCallback(
    (delayMs: number) => {
      clearResumeTimer();
      if (!conversationActiveRef.current) return;
      resumeTimerRef.current = setTimeout(() => {
        resumeTimerRef.current = null;
        if (conversationActiveRef.current) {
          void openMicrophone();
        }
      }, delayMs);
    },
    [clearResumeTimer, openMicrophone]
  );

  const commitCurrentTurn = useCallback((): boolean => {
    const fullText = [
      ...accumulatedSegmentsRef.current,
      currentSegmentRef.current,
    ]
      .map((segment) => segment.trim())
      .filter(Boolean)
      .join(" ")
      .trim();

    if (!fullText || turnCommittedRef.current) {
      return false;
    }

    turnCommittedRef.current = true;
    clearTurnTimer();
    clearBuffers();
    silentCyclesRef.current = 0;

    try {
      speechModule?.stop();
    } catch {
      // Ignore stop errors while transitioning to thinking
    }
    releaseMicGuard();

    devLog("Voice", "Voice turn committed", { length: fullText.length });
    setVoiceState("thinking");
    onFinalTranscriptRef.current(fullText);
    return true;
  }, [clearBuffers, clearTurnTimer, releaseMicGuard, speechModule]);

  useEffect(() => {
    const mod = speechModule;
    if (!mod) return;

    const subs = [
      mod.addListener("start", () => {
        devLog("Voice", "Speech recognition started");
        setVoiceError(null);
        setVoiceState("listening");
      }),
      mod.addListener("result", (event) => {
        if (turnCommittedRef.current) return;
        const transcript = event.results?.[0]?.transcript?.trim() ?? "";
        if (!transcript) return;

        silentCyclesRef.current = 0;

        if (event.isFinal) {
          const prev = accumulatedSegmentsRef.current;
          if (prev[prev.length - 1] !== transcript) {
            prev.push(transcript);
          }
          currentSegmentRef.current = "";
        } else {
          currentSegmentRef.current = transcript;
        }

        clearTurnTimer();
        turnCommitTimerRef.current = setTimeout(() => {
          turnCommitTimerRef.current = null;
          commitCurrentTurn();
        }, TURN_PAUSE_COMMIT_MS);
      }),
      mod.addListener("end", () => {
        devLog("Voice", "Speech recognition ended");
        clearTurnTimer();
        releaseMicGuard();

        if (!turnCommittedRef.current && commitCurrentTurn()) {
          return;
        }

        if (
          conversationActiveRef.current &&
          voiceStateRef.current === "listening" &&
          !turnCommittedRef.current
        ) {
          silentCyclesRef.current += 1;
          if (silentCyclesRef.current <= MAX_SILENT_CYCLES) {
            scheduleReopen(REOPEN_AFTER_SILENCE_MS);
          } else {
            endConversation();
          }
          return;
        }

        if (!conversationActiveRef.current) {
          setVoiceState((current) =>
            current === "listening" ? "idle" : current
          );
        }
      }),
      mod.addListener("error", (event) => {
        devWarn("Voice", "Speech recognition error", {
          error: event.error,
          message: event.message,
        });
        clearTurnTimer();
        releaseMicGuard();

        if (event.error === "no-speech" || event.error === "speech-timeout") {
          if (conversationActiveRef.current && !turnCommittedRef.current) {
            if (commitCurrentTurn()) {
              return;
            }
            silentCyclesRef.current += 1;
            if (silentCyclesRef.current <= MAX_SILENT_CYCLES) {
              scheduleReopen(RESUME_AFTER_SPEAK_MS);
            } else {
              endConversation();
            }
          }
          return;
        }

        if (event.error === "aborted") {
          return;
        }

        endConversation();
        setVoiceError(
          "I couldn't hear that clearly. Tap the mic to start again or type your message."
        );
      }),
    ];

    return () => {
      subs.forEach((sub) => sub.remove());
      conversationActiveRef.current = false;
      clearTurnTimer();
      clearResumeTimer();
      releaseMicGuard();
      try {
        mod.abort?.();
      } catch {
        // Ignore cleanup abort errors
      }
      void Speech.stop();
    };
  }, [
    clearResumeTimer,
    clearTurnTimer,
    commitCurrentTurn,
    endConversation,
    releaseMicGuard,
    scheduleReopen,
    speechModule,
  ]);

  const startConversation = useCallback(async () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setVoiceError(null);

    const mod = speechModule;
    if (!mod) {
      setVoiceError(
        "Voice chat needs an updated app build. You can type your request below for now."
      );
      return;
    }

    acquireMicGuard();
    try {
      const perm = await mod.requestPermissionsAsync();
      if (!perm.granted) {
        releaseMicGuard();
        setVoiceError(
          "Microphone access is off. Enable it in phone Settings to use voice chat."
        );
        return;
      }

      silentCyclesRef.current = 0;
      conversationActiveRef.current = true;
      setIsConversationActive(true);
      await openMicrophone();
    } catch (err) {
      releaseMicGuard();
      devError("Voice", "Failed to start voice conversation", {
        message: err instanceof Error ? err.message : "Unknown error",
      });
      endConversation();
      setVoiceError("Voice chat couldn't start. Please try typing instead.");
    }
  }, [
    acquireMicGuard,
    endConversation,
    openMicrophone,
    releaseMicGuard,
    speechModule,
  ]);

  const interruptAndListen = useCallback(async () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    clearTurnTimer();
    clearResumeTimer();
    await Speech.stop();
    if (conversationActiveRef.current) {
      silentCyclesRef.current = 0;
      scheduleReopen(BARGE_IN_DELAY_MS);
    } else {
      setVoiceState("idle");
    }
  }, [clearResumeTimer, clearTurnTimer, scheduleReopen]);

  const speakReply = useCallback(
    async (text: string) => {
      try {
        const spokenText = formatTextForSpeech(text);
        const enabled = await SecureStore.getItemAsync(VOICE_REPLIES_KEY);
        if (enabled === "false" || !spokenText) {
          if (conversationActiveRef.current) {
            scheduleReopen(RESUME_AFTER_SPEAK_MS);
          } else {
            setVoiceState("idle");
          }
          return;
        }

        const language =
          (await SecureStore.getItemAsync(VOICE_LANGUAGE_KEY)) || "en-US";
        const voice = await resolvePreferredVoice(language);

        setVoiceState("speaking");
        Speech.speak(spokenText, {
          language,
          voice,
          rate: 1.0,
          pitch: 1.0,
          useApplicationAudioSession: false,
          onDone: () => {
            if (conversationActiveRef.current) {
              scheduleReopen(RESUME_AFTER_SPEAK_MS);
            } else {
              setVoiceState("idle");
            }
          },
          onError: () => {
            if (conversationActiveRef.current) {
              scheduleReopen(RESUME_AFTER_SPEAK_MS);
            } else {
              setVoiceState("idle");
            }
          },
          onStopped: () => {
            // Caller (endConversation / interruptAndListen) manages next state
          },
        });
      } catch {
        if (conversationActiveRef.current) {
          scheduleReopen(RESUME_AFTER_SPEAK_MS);
        } else {
          setVoiceState("idle");
        }
      }
    },
    [resolvePreferredVoice, scheduleReopen]
  );

  const stopSpeaking = useCallback(() => {
    clearResumeTimer();
    void Speech.stop();
    if (!conversationActiveRef.current) {
      setVoiceState("idle");
    }
  }, [clearResumeTimer]);

  const handleTurnError = useCallback(() => {
    if (conversationActiveRef.current) {
      scheduleReopen(REOPEN_AFTER_ERROR_MS);
    } else {
      setVoiceState("idle");
    }
  }, [scheduleReopen]);

  return {
    voiceState,
    setVoiceState,
    isConversationActive,
    voiceError,
    setVoiceError,
    isVoiceRecognitionAvailable,
    startConversation,
    endConversation,
    deactivateConversationKeepSpeaking,
    interruptAndListen,
    speakReply,
    stopSpeaking,
    handleTurnError,
  };
}
