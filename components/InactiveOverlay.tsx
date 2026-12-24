import { Image, View } from "react-native";

export const InactiveOverlay = () => (
  <View className="absolute inset-0 bg-primary items-center justify-center">
    <Image
      source={require("../assets/images/ascent-logo-white.png")}
      className="w-24 h-24"
      resizeMode="contain"
    />
  </View>
);
