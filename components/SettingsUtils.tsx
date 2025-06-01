import { useTheme } from "@/contexts/ThemeContext";
import { SettingsRowProps, ToggleSwitchProps } from "@/types/interfaces";
import { Ionicons } from "@expo/vector-icons";
import { Switch, Text, TouchableOpacity, View } from "react-native";

export const SettingsRow: React.FC<SettingsRowProps> = ({
    title,
    onPress,
    rightComponent,
    showArrow = false,
  }) => {
    const { lightMode } = useTheme();
    
    return (
      <TouchableOpacity
      onPress={onPress}
      className="flex-row items-center justify-between py-4"
      disabled={!onPress}
    >
      <Text className={`text-base font-i_regular_400 ${lightMode ? 'text-light-text' : 'text-white'}`}>
        {title}
      </Text>
        <View className="flex-row items-center">
          {rightComponent}
          {showArrow && (
            <Ionicons
              name="chevron-forward"
              size={20}
              color="#9CA3AF"
              style={{ marginLeft: 8 }}
            />
          )}
        </View>
      </TouchableOpacity>
    );
  };


export const ToggleSwitch: React.FC<ToggleSwitchProps> = ({
    value,
    onValueChange,
    disabled = false,
  }) => {
    return (
      <Switch
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        trackColor={{ false: "#4B5563", true: "#10B981" }}
        thumbColor={value ? "#FFFFFF" : "#FFFFFF"}
        ios_backgroundColor="#4B5563"
      />
    );
  };