import AntDesign from "@expo/vector-icons/AntDesign";
import Ionicons from "@expo/vector-icons/Ionicons";
import Feather from "@expo/vector-icons/Feather";
import { router } from "expo-router";

export const actionButtons = [
    { icon: <AntDesign name="upload" size={24} />, label: "Send", },
    { icon: <AntDesign name="download" size={24} />, label: "Receive", route: () => router.push("/(wallet)/receive")  },
    { icon: <Ionicons name="card-outline" size={24} />, label: "Buy" },
    { icon: <Feather name="refresh-ccw" size={26} />, label: "Swap", route: () => router.push("/(wallet)/swap") },
];