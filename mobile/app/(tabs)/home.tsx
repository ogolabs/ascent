import { WalletAccount } from "@/types/types";
import { truncateWalletAddress } from "@/utils/utils";
import { useAuth } from "@/contexts/AuthContext";
import React, { useState } from "react";
import {
  Image,
  Text,
  View,
  TouchableOpacity,
  ImageBackground,
  FlatList,
  ActivityIndicator,
  ListRenderItem,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import Feather from "@expo/vector-icons/Feather";
import GradientText from "@/components/GradientText";
import { Token } from "@/types/interfaces";
import { router } from "expo-router";
import { getActionButtons } from "@/constants/actionButtons";
import SendTokensModal from "@/modals/SendTokensModal/SendTokensModal";
import { useTokenBalances } from "@/hooks/useTokenBalances";
import QRCodeScanner from "@/components/QRScanner";

export default function HomeScreen() {
  const { user } = useAuth();

  const [balanceVisible, setBalanceVisible] = useState<boolean>(true);
  const [showSendTokensModal, setShowSendTokensModal] = useState<boolean>(false);
  const [showQRScanner, setShowQRScanner] = useState<boolean>(false);
  const [scannedAddress, setScannedAddress] = useState<string>("");

  // Extract user info
  const googleAccount = user?.linked_accounts.find(
    (account) => account.type === "google_oauth"
  );
  const googleEmail = googleAccount?.email;
  const googleName = googleAccount?.name;
  const googleFirstName = googleName ? googleName.split(" ")[0] : null;
  const avatarInitials = (googleFirstName || googleEmail || "A")
    .slice(0, 1)
    .toUpperCase();

  const walletAccount = user?.linked_accounts.find(
    (account) => account.type === "wallet"
  ) as WalletAccount | undefined;
  const walletAddress = walletAccount?.address as `0x${string}` | undefined;
  const shortenAddress = truncateWalletAddress(walletAddress as string);

  // Use the custom hook for token balances
  const {
    data: tokenData,
    isLoading,
    isError,
    refetch,
    isRefetching,
  } = useTokenBalances(walletAddress, {
    enabled: !!walletAddress,
    staleTime: 30000, // 30 seconds
    refetchInterval: 900000, // Refetch every 15 minutes
  });

  // Handle QR scanner
  const handleQRScan = () => {
    if (!walletAddress) {
      Alert.alert(
        'Wallet Not Connected',
        'Please connect your wallet first to use QR scanning functionality.',
        [{ text: 'OK' }]
      );
      return;
    }
    setShowQRScanner(true);
  };

  const handleQRScanSuccess = (address: string) => {
    setScannedAddress(address);
    setShowQRScanner(false);
  };

  const handleSendTokensModalClose = () => {
    setShowSendTokensModal(false);
    // Clear scanned address when modal closes
    setScannedAddress("");
  };

  // Get action buttons with handlers
  const actionButtons = getActionButtons({
    onSendPress: () => {
      setScannedAddress(""); // Clear any previously scanned address
      setShowSendTokensModal(true);
    },
    onBuyPress: () => {
      // Buy functionality here
      console.log("Buy pressed");
    },
  });

  const handleTokenPress = (token: Token) => {
    if (token.address) {
      router.push({
        pathname: "/(wallet)/token-transactions",
        params: {
          tokenAddress: token.address,
          symbol: token.symbol,
          name: token.name,
          balance: token.balance,
          value: token.value,
          amount: token.amount,
        },
      });
    } else {
      // Handle native token (ETN) which doesn't have an address
      router.push("/(wallet)/native-token-transactions");
    }
  };

  const handleRefresh = () => {
    refetch();
  };

  const handleNotifications = () => {
    // Navigate to notifications screen
    router.push("/home");
  };

  // Static header component (only user info)
  const renderStaticHeader = () => (
    <View className="px-4">
      {/* Header */}
      <View className="flex-row justify-between items-center my-2">
        <TouchableOpacity
          className="flex-row items-center gap-3 flex-1"
          activeOpacity={0.7}
        >
          <View className="relative">
            <View className="w-11 h-11 rounded-full bg-secondary-200 border border-blue-100 items-center justify-center">
              <Text className="text-white font-p_semibold_600 text-base">
                {avatarInitials}
              </Text>
            </View>
            <View className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green rounded-full border-2 border-primary" />
          </View>
          <View className="flex-1">
            <Text
              className="text-sm font-p_semibold_600 text-white"
              numberOfLines={1}
            >
              Hi, {googleFirstName || shortenAddress || googleEmail || "User"}
            </Text>
            <Text
              className="text-xs font-i_light_300 text-white/70"
              numberOfLines={1}
            >
              Ethical digital dollars, zero gas.
            </Text>
          </View>
        </TouchableOpacity>

        <View className="flex-row gap-4 ml-2">
          <TouchableOpacity 
            className="p-2 -m-2" 
            activeOpacity={0.7}
            onPress={handleNotifications}
          >
            <Ionicons
              name="notifications-outline"
              size={24}
              color="white"
            />
          </TouchableOpacity>
          <TouchableOpacity 
            className="p-2 -m-2" 
            activeOpacity={0.7}
            onPress={handleQRScan}
          >
            <MaterialCommunityIcons
              name="line-scan"
              size={24}
              color="white"
            />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  // Scrollable content header (wallet value, actions)
  const renderScrollableHeader = () => (
    <View className="px-4">
      {/* Wallet Value */}
      <View
        className="h-48 w-full rounded-2xl mb-6 mt-2 bg-secondary-200"
      >
        <View className="flex-1 flex-row">
          <View className="p-5 flex-1 justify-between z-10">
            <Text className="text-lg font-p_regular_400 text-white">
              Total Wallet Value
            </Text>
            <View className="flex-row gap-2 items-center">
              {isLoading ? (
                <ActivityIndicator
                  size="small"
                  color="white"
                />
              ) : (
                <Text className="text-3xl font-p_semibold_600 text-white">
                  {balanceVisible
                    ? `$ ${(tokenData?.totalBalance ?? 0).toFixed(2)}`
                    : "•••••••"}
                </Text>
              )}
              <TouchableOpacity
                onPress={() => setBalanceVisible(!balanceVisible)}
              >
                {balanceVisible ? (
                  <Feather name="eye" size={24} color="white" />
                ) : (
                  <Feather name="eye-off" size={24} color="white" />
                )}
              </TouchableOpacity>
            </View>
            <Text
              className="font-p_regular_400 opacity-70 text-white"
            >
              Real-time USD
            </Text>
          </View>
          <ImageBackground
            source={require("../../assets/images/circle-shadow.png")}
            className="absolute right-0 h-full w-1/2 z-0"
            resizeMode="cover"
          />
        </View>
      </View>

      {/* Quick Scan CTA (if address was scanned) */}
      {scannedAddress && (
        <View className="bg-[#5CC6FF]/20 border border-[#5CC6FF]/30 rounded-2xl p-4 mb-6">
          <View className="flex-row items-center justify-between">
            <View className="flex-1">
              <Text className="text-white font-p_semibold_600 text-sm mb-1">
                📱 Address Scanned
              </Text>
              <Text className="text-white/70 font-p_regular_400 text-xs">
                Ready to send to: {scannedAddress.slice(0, 6)}...{scannedAddress.slice(-4)}
              </Text>
            </View>
            <TouchableOpacity
              className="bg-[#5CC6FF] px-4 py-2 rounded-lg"
              onPress={() => setShowSendTokensModal(true)}
            >
              <Text className="text-white font-p_semibold_600 text-sm">
                Send Now
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Action Buttons */}
      <View className="flex-row justify-between mb-6">
        {actionButtons.map((action: any, index: any) => (
          <TouchableOpacity
            key={index}
            className="items-center gap-2"
            activeOpacity={0.7}
            onPress={action.route}
          >
            <View
              className="w-20 h-14 justify-center items-center rounded-2xl bg-[#EFEDCE1A]"
            >
              <GradientText
                colors={["#5CC6FF", "#EFEDCE"]}
                style={{
                  fontFamily: "Poppins-Regular",
                  textAlign: "center",
                }}
              >
                {action.icon}
              </GradientText>
            </View>
            <GradientText
              colors={["#5CC6FF", "#EFEDCE"]}
              style={{
                fontSize: 14,
                fontFamily: "Poppins-Regular",
                textAlign: "center",
              }}
            >
              {action.label}
            </GradientText>
          </TouchableOpacity>
        ))}
      </View>

      {/* Assets Heading */}
      <View className="mb-4">
        <Text
          className="text-xl font-p_semibold_600 text-white"
        >
          Assets
        </Text>
      </View>
    </View>
  );

  // Token list item renderer
  const renderTokenItem: ListRenderItem<Token> = ({ item: token }) => (
    <View className="px-4">
      <TouchableOpacity
        className="flex-row items-center justify-between py-4 mb-3 p-3 rounded-lg bg-secondary-200"
        onPress={() => handleTokenPress(token)}
        activeOpacity={0.7}
      >
        <View className="flex-row items-center flex-1">
          <View className="justify-center items-center bg-grey-100 h-12 w-12 mr-3 rounded-md">
            <Image
              source={token.icon}
              className="w-10 h-10 rounded-full"
              style={{ resizeMode: "cover" }}
            />
          </View>
          <View className="flex-1">
            <Text className="text-white font-p_semibold_600 text-base">
              {token.symbol}
            </Text>
            <Text className="text-white/70 font-p_regular_400 text-sm">
              {token.name}
            </Text>
          </View>
        </View>
        <View className="items-end">
          <Text className="text-white font-p_semibold_600 text-base">
            {token.amount}
          </Text>
          <Text className="text-white/70 font-p_regular_400 text-sm">
            {token.value}
          </Text>
        </View>
      </TouchableOpacity>
    </View>
  );

  const renderEmptyTokens = () => (
    <View className="items-center justify-center py-10 px-4">
      <MaterialCommunityIcons
        name="wallet-outline"
        size={40}
        color="#FFFFFF50"
      />
      <Text
        className="mt-2 font-p_regular_400 text-white/50"
      >
        No tokens found
      </Text>
    </View>
  );

  const renderLoadingTokens = () => (
    <View className="items-center justify-center py-10 px-4">
      <ActivityIndicator
        size="large"
        color="#5CC6FF"
      />
      <Text className="text-white/70 mt-2 font-p_regular_400">
        Loading tokens...
      </Text>
    </View>
  );

  const renderErrorTokens = () => (
    <View className="items-center justify-center py-10 px-4">
      <MaterialCommunityIcons
        name="alert-circle-outline"
        size={40}
        color="#FF6B6B"
      />
      <Text
        className="mt-2 font-p_regular_400 text-white/70"
      >
        Error loading tokens
      </Text>
      <TouchableOpacity
        className="mt-2 bg-[#5CC6FF] px-4 py-2 rounded-lg"
        onPress={handleRefresh}
      >
        <Text className="text-white font-p_semibold_600">Retry</Text>
      </TouchableOpacity>
    </View>
  );

  // Get data for FlatList based on loading state
  const getFlatListData = () => {
    if (isLoading) return [{ type: "loading" }];
    if (isError) return [{ type: "error" }];
    return tokenData?.tokens || [];
  };

  // Render different item types
  const renderItem: ListRenderItem<any> = ({ item }) => {
    if (item.type === "loading") return renderLoadingTokens();
    if (item.type === "error") return renderErrorTokens();
    return renderTokenItem({
      item,
      index: 0,
      separators: {
        highlight: function (): void {
          throw new Error("Function not implemented.");
        },
        unhighlight: function (): void {
          throw new Error("Function not implemented.");
        },
        updateProps: function (
          select: "leading" | "trailing",
          newProps: any
        ): void {
          throw new Error("Function not implemented.");
        },
      },
    });
  };

  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      className="flex-1 bg-primary"
    >
      <View className="flex-1">
        {renderStaticHeader()}
        <FlatList
          data={getFlatListData()}
          renderItem={renderItem}
          keyExtractor={(item, index) => item.symbol || `${item.type}-${index}`}
          ListHeaderComponent={renderScrollableHeader}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={renderEmptyTokens}
          onRefresh={handleRefresh}
          refreshing={isRefetching}
          contentContainerStyle={{ paddingBottom: 20 }}
        />
      </View>

      {/* QR Code Scanner */}
      <QRCodeScanner
        visible={showQRScanner}
        onClose={() => setShowQRScanner(false)}
        onScanSuccess={handleQRScanSuccess}
      />

      {/* SendTokensModal */}
      <SendTokensModal
        visible={showSendTokensModal}
        onClose={handleSendTokensModalClose}
        navigation={router}
        initialRecipientAddress={scannedAddress}
      />
    </SafeAreaView>
  );
}