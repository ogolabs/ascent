import { WalletAccount } from "@/types/types";
import { truncateWalletAddress } from "@/utils/utils";
import { usePrivy } from "@privy-io/expo";
import React, { useState } from "react";
import {
  Image,
  ScrollView,
  Text,
  View,
  TouchableOpacity,
  ImageBackground,
  Pressable,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import Feather from "@expo/vector-icons/Feather";
import AntDesign from "@expo/vector-icons/AntDesign";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import icons from "@/constants/icons";
import GradientText from "@/components/GradientText";

export default function HomeScreen() {
  const { user } = usePrivy();
  const [balanceVisible, setBalanceVisible] = useState(true); // State for balance visibility

  // Toggle balance visibility
  const toggleBalanceVisibility = () => {
    setBalanceVisible(!balanceVisible);
  };

  // Main user properties
  const userId = user?.id;
  const userCreatedAt = user?.created_at;
  const hasAcceptedTerms = user?.has_accepted_terms;
  const isGuest = user?.is_guest;
  const mfaMethods = user?.mfa_methods;

  // Google OAuth Account Data
  const googleAccount = user?.linked_accounts.find(
    (account) => account.type === "google_oauth"
  );
  const googleEmail = googleAccount?.email;
  const googleName = googleAccount?.name;
  const googleFirstName = googleName ? googleName.split(" ")[0] : null;
  const googleSubject = googleAccount?.subject;
  const googleType = googleAccount?.type;
  const googleVerifiedAt = googleAccount?.verified_at;
  const googleFirstVerifiedAt = googleAccount?.first_verified_at;
  const googleLatestVerifiedAt = googleAccount?.latest_verified_at;

  // Wallet Account Data
  const walletAccount = user?.linked_accounts.find(
    (account) => account.type === "wallet"
  ) as WalletAccount | undefined;
  const walletAddress = walletAccount?.address;
  const shortenAddress = truncateWalletAddress(walletAddress as string);
  const walletChainId = walletAccount?.chain_id;
  const walletChainType = walletAccount?.chain_type;
  const walletConnectorType = walletAccount?.connector_type;
  const walletDelegated = walletAccount?.delegated;
  const walletId = walletAccount?.id;
  const walletImported = walletAccount?.imported;
  const walletRecoveryMethod = walletAccount?.recovery_method;
  const walletType = walletAccount?.type;
  const walletVerifiedAt = walletAccount?.verified_at;
  const walletFirstVerifiedAt = walletAccount?.first_verified_at;
  const walletLatestVerifiedAt = walletAccount?.latest_verified_at;
  const walletClient = walletAccount?.wallet_client;
  const walletClientType = walletAccount?.wallet_client_type;
  const walletIndex = walletAccount?.wallet_index;

  // Arrays for easier access
  const linkedAccounts = user?.linked_accounts;
  const totalLinkedAccounts = linkedAccounts?.length;

  // Log all variables for verification
  console.log("=== USER DATA ===");
  console.log("User ID:", userId);
  console.log("Created At:", userCreatedAt);
  console.log("Has Accepted Terms:", hasAcceptedTerms);
  console.log("Is Guest:", isGuest);
  console.log("MFA Methods:", mfaMethods);

  console.log("\n=== GOOGLE ACCOUNT ===");
  console.log("Email:", googleEmail);
  console.log("Name:", googleName);
  console.log("Subject:", googleSubject);
  console.log("Type:", googleType);
  console.log("Verified At:", googleVerifiedAt);
  console.log("First Verified At:", googleFirstVerifiedAt);
  console.log("Latest Verified At:", googleLatestVerifiedAt);

  console.log("\n=== WALLET ACCOUNT ===");
  console.log("Address:", walletAddress);
  console.log("Chain ID:", walletChainId);
  console.log("Chain Type:", walletChainType);
  console.log("Connector Type:", walletConnectorType);
  console.log("Delegated:", walletDelegated);
  console.log("ID:", walletId);
  console.log("Imported:", walletImported);
  console.log("Recovery Method:", walletRecoveryMethod);
  console.log("Type:", walletType);
  console.log("Verified At:", walletVerifiedAt);
  console.log("First Verified At:", walletFirstVerifiedAt);
  console.log("Latest Verified At:", walletLatestVerifiedAt);
  console.log("Wallet Client:", walletClient);
  console.log("Wallet Client Type:", walletClientType);
  console.log("Wallet Index:", walletIndex);

  console.log("\n=== SUMMARY ===");
  console.log("Total Linked Accounts:", totalLinkedAccounts);

  const handleNotificationPress = () => {
    // Handle notification press
    console.log("Notifications pressed");
  };

  const handleScanPress = () => {
    // Handle scan press
    console.log("Scanner pressed");
  };

  const handleProfilePress = () => {
    // Handle profile press
    console.log("Profile pressed");
  };

  const handleSendPress = () => {
    console.log("Send pressed");
    // Navigate to send screen or open send modal
  };

  const handleReceivePress = () => {
    console.log("Receive pressed");
    // Navigate to receive screen or open receive modal
  };

  const handleBuyPress = () => {
    console.log("Buy pressed");
    // Navigate to buy screen or open buy modal
  };

  const handleSwapPress = () => {
    console.log("Swap pressed");
    // Navigate to swap screen or open swap modal
  };

  return (
    <SafeAreaView className="flex-1 bg-primary">
      <ScrollView
        className="flex-1 px-4 pt-2"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 20 }}
      >
        {/* Header */}
        <View className="flex-row justify-between items-center mb-6 pt-2">
          <TouchableOpacity
            className="flex-row items-center gap-3 flex-1"
            onPress={handleProfilePress}
            activeOpacity={0.7}
          >
            <View className="relative">
              <Image
                source={require("../../assets/images/HolaPow1.jpeg")}
                className="w-11 h-11 rounded-full"
                style={{ resizeMode: "cover" }}
              />
              {/* Online status indicator */}
              <View className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 rounded-full border-2 border-primary" />
            </View>
            <View className="flex-1">
              <Text
                className="text-white text-sm font-p_semibold_600"
                numberOfLines={1}
              >
                Hi, {googleFirstName || shortenAddress || "User"}
              </Text>
              <Text
                className="text-white/70 text-xs font-i_light_300"
                numberOfLines={1}
              >
                Welcome, let's enjoy DeFi
              </Text>
            </View>
          </TouchableOpacity>

          <View className="flex-row gap-4 ml-2">
            <TouchableOpacity
              onPress={handleNotificationPress}
              className="p-2 -m-2"
              activeOpacity={0.7}
            >
              <Ionicons
                name="notifications-outline"
                size={24}
                color="#E7E9ED"
              />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleScanPress}
              className="p-2 -m-2"
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons
                name="line-scan"
                size={24}
                color="#E7E9ED"
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Wallet Value */}
        <View className="h-48 w-full rounded-2xl bg-secondary-200">
          <View className="flex-1 flex-row">
            {/* Content with higher zIndex */}
            <View className="p-5 flex-1 justify-between z-10">
              <Text className="text-white text-lg font-p_regular_400">
                Total Wallet Value
              </Text>
              <View className="flex-row gap-2 items-center">
                <Text className="text-white text-3xl font-p_semibold_600">
                  {balanceVisible ? "$ 141,012.7" : "•••••••"}
                </Text>
                <TouchableOpacity onPress={toggleBalanceVisibility}>
                  {balanceVisible ? (
                    <Feather name="eye" size={24} color="white" />
                  ) : (
                    <Feather name="eye-off" size={24} color="white" />
                  )}
                </TouchableOpacity>
              </View>
              <Text className="text-white font-p_regular_400 opacity-70">
                Real-time USD
              </Text>
            </View>

            {/* Image with lower zIndex */}
            <ImageBackground
              source={require("../../assets/images/circle-shadow.png")}
              className="absolute right-0 h-full w-1/2 z-0"
              resizeMode="cover"
            />
          </View>
        </View>

        {/* Send, Receive, Buy, Swap */}
        <View className="flex-row justify-between mt-6 mb-4">
          {/* Send Button */}
          <TouchableOpacity
            className="items-center gap-2"
            onPress={handleSendPress}
            activeOpacity={0.7}
          >
            <View className="bg-[#EFEDCE1A] w-20 h-14 justify-center items-center rounded-2xl">
              <GradientText
                colors={["#5CC6FF", "#EFEDCE"]} 
                style={{ fontFamily: "font-p_regular_400", textAlign: "center" }}
              >
                <AntDesign name="upload" size={24} />
              </GradientText>
              
            </View>
            <GradientText
              colors={["#5CC6FF", "#EFEDCE"]} 
              style={{ fontSize: 14, fontFamily: "font-p_regular_400", textAlign: "center" }}
            >
              Send
            </GradientText>
          </TouchableOpacity>

          {/* Receive Button */}
          <TouchableOpacity
            className="items-center gap-2"
            onPress={handleReceivePress}
            activeOpacity={0.7}
          >
            <View className="bg-[#EFEDCE1A] w-20 h-14 justify-center items-center rounded-2xl">
            <GradientText
                colors={["#5CC6FF", "#EFEDCE"]} 
                style={{ fontFamily: "font-p_regular_400", textAlign: "center" }}
              >
                <AntDesign name="download" size={24} />
              </GradientText>
            </View>
            <GradientText
              colors={["#5CC6FF", "#EFEDCE"]}
              style={{ fontSize: 14, fontFamily: "font-p_regular_400", textAlign: "center" }}

            >
              Receive
            </GradientText>
          </TouchableOpacity>

          {/* Buy Button */}
          <TouchableOpacity
            className="justify-center items-center gap-2"
            onPress={handleBuyPress}
            activeOpacity={0.7}
          >
            <View className="bg-[#EFEDCE1A] w-20 h-14 justify-center items-center rounded-2xl">
            <GradientText
                colors={["#5CC6FF", "#EFEDCE"]} 
                style={{ fontFamily: "font-p_regular_400", textAlign: "center" }}
              >
                <Ionicons name="card-outline" size={24} />
              </GradientText>
            </View>
            <GradientText
              colors={["#5CC6FF", "#EFEDCE"]} 
              style={{ fontSize: 14, fontFamily: "font-p_regular_400", textAlign: "center" }}
            >
              Buy
            </GradientText>
          </TouchableOpacity>

          {/* Swap Button */}
          <TouchableOpacity
            className="items-center gap-2"
            onPress={handleSwapPress}
            activeOpacity={0.7}
          >
            <View className="bg-[#EFEDCE1A] w-20 h-14 justify-center items-center rounded-2xl">
            <GradientText
                colors={["#5CC6FF", "#EFEDCE"]} 
                style={{ fontFamily: "font-p_regular_400", textAlign: "center" }}
              >
                <Feather name="refresh-ccw" size={26}/>
              </GradientText>
            </View>
            <GradientText
              colors={["#5CC6FF", "#EFEDCE"]} 
              style={{ fontSize: 14, fontFamily: "font-p_regular_400", textAlign: "center" }}
            >
              Swap
            </GradientText>
          </TouchableOpacity>
        </View>
        {/* Tokens and NFTs*/}
      </ScrollView>
    </SafeAreaView>
  );
}





  // useLoginWithEmail({
  //   onLoginSuccess: (user: any, isNewUser?: boolean) => {
  //     setIsNewUser(!!isNewUser);
  //     if (isNewUser) {
  //       // Handle new user flow
  //     }
  //   }
  // });

  // useLoginWithOAuth({
  //   onSuccess: (user: any, isNewUser?: boolean) => {
  //     setIsNewUser(!!isNewUser);
  //     if (isNewUser) {
  //       // Handle new user flow
  //     }
  //   },
  // });

  // // Only render the home screen if user is not new
  // if (isNewUser || !user) {
  //   return null; // Or you could return a loading screen or onboarding flow
  // }