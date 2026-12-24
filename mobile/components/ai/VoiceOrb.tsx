import React, { useEffect } from "react";
import { TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import type { VoiceState } from "@/hooks/useVoiceAssistant";

interface VoiceOrbProps {
  state: VoiceState;
  isConversationActive?: boolean;
  onPress: () => void;
  size?: number;
}

export const VoiceOrb: React.FC<VoiceOrbProps> = ({
  state,
  isConversationActive = false,
  onPress,
  size = 52,
}) => {
  const pulse = useSharedValue(1);
  const ringOpacity = useSharedValue(0.25);

  useEffect(() => {
    if (state === "listening") {
      pulse.value = withRepeat(
        withTiming(1.32, { duration: 850, easing: Easing.inOut(Easing.ease) }),
        -1,
        true
      );
      ringOpacity.value = withRepeat(
        withTiming(0.7, { duration: 850, easing: Easing.inOut(Easing.ease) }),
        -1,
        true
      );
    } else if (state === "thinking" || state === "speaking") {
      pulse.value = withRepeat(
        withTiming(1.18, { duration: 1100, easing: Easing.inOut(Easing.ease) }),
        -1,
        true
      );
      ringOpacity.value = withRepeat(
        withTiming(0.45, { duration: 1100, easing: Easing.inOut(Easing.ease) }),
        -1,
        true
      );
    } else {
      pulse.value = withTiming(1, { duration: 250 });
      ringOpacity.value = withTiming(0.22, { duration: 250 });
    }
  }, [pulse, ringOpacity, state]);

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
    opacity: ringOpacity.value,
  }));

  const iconName =
    state === "speaking"
      ? "volume-high"
      : state === "thinking"
        ? "ellipsis-horizontal"
        : "mic";

  const accessibilityLabel =
    state === "speaking"
      ? "Tap to interrupt"
      : isConversationActive
        ? "End voice chat"
        : "Start voice chat";

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={{
        width: size + 10,
        height: size + 10,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          ringStyle,
          {
            position: "absolute",
            width: size + 6,
            height: size + 6,
            borderRadius: (size + 6) / 2,
            backgroundColor: "#AAF1FF",
          },
        ]}
      />
      <LinearGradient
        colors={
          state === "listening"
            ? ["#5CC6FF", "#AAF1FF"]
            : ["#EFEDCE", "#5CC6FF"]
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <View className="items-center justify-center">
          <Ionicons name={iconName} size={22} color="#050C1B" />
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );
};
