import { WalletAccount } from "@/types/types";
import { truncateWalletAddress } from "@/utils/utils";
import { usePrivy } from "@privy-io/expo";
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
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import Feather from "@expo/vector-icons/Feather";
import GradientText from "@/components/GradientText";
import { createPublicClientInstance } from "@/config/config";
import { formatUnits } from "viem";
import ERC20ABI from "@/constants/ERC20ABI.json";
import axios from "axios";
import { tokenDetails } from "@/constants/tokens";
import { CoinMarketCapResponse, Token, TokenBalanceData } from "@/types/interfaces";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { actionButtons } from "@/constants/actionButtons";

const publicClient = createPublicClientInstance();

export default function HomeScreen() {
  const { user } = usePrivy();

  const [balanceVisible, setBalanceVisible] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<"tokens" | "nfts">("tokens");

  const googleAccount = user?.linked_accounts.find(
    (account) => account.type === "google_oauth"
  );
  const googleEmail = googleAccount?.email;
  const googleName = googleAccount?.name;
  const googleFirstName = googleName ? googleName.split(" ")[0] : null;

  const walletAccount = user?.linked_accounts.find(
    (account) => account.type === "wallet"
  ) as WalletAccount | undefined;
  const walletAddress = walletAccount?.address as `0x${string}` | undefined;
  const shortenAddress = truncateWalletAddress(walletAddress as string);

  const getTokenBalances = async (): Promise<TokenBalanceData> => {
    if (!walletAddress) {
      throw new Error("No wallet address available");
    }

    try {
      const etnBalance = await publicClient.getBalance({
        address: walletAddress,
      });

      const erc20Balances = await Promise.all(
        tokenDetails
          .filter(
            (token): token is Token & { address: `0x${string}` } =>
              !!token.address
          )
          .map(async (token) => {
            try {
              const balance = await publicClient.readContract({
                address: token.address,
                abi: ERC20ABI,
                functionName: "balanceOf",
                args: [walletAddress],
              });
              return balance;
            } catch (error) {
              console.error(
                `Error fetching balance for ${token.symbol}:`,
                error
              );
              return 0n;
            }
          })
      );

      const tokensData: Token[] = tokenDetails.map((token, index) => {
        if (token.symbol === "ETN") {
          return {
            ...token,
            balance: formatUnits(etnBalance, token.decimals),
          };
        } else {
          const erc20Index = tokenDetails
            .slice(0, index)
            .filter((t) => t.address).length;
          return {
            ...token,
            balance: formatUnits(
              typeof erc20Balances[erc20Index] === "bigint"
                ? erc20Balances[erc20Index]
                : 0n,
              token.decimals
            ),
          };
        }
      });

      const tokenSymbols = tokenDetails.map((token) => token.symbol).join(",");
      const response = await axios.get<CoinMarketCapResponse>(
        "https://pro-api.coinmarketcap.com/v2/cryptocurrency/quotes/latest",
        {
          params: {
            symbol: tokenSymbols,
            convert: "USD",
          },
          headers: {
            "X-CMC_PRO_API_KEY": process.env.EXPO_PUBLIC_COINMARKETCAP_API,
            Accept: "application/json",
            "Accept-Encoding": "deflate, gzip",
          },
        }
      );

      if (!response.data || !response.data.data) {
        throw new Error("Invalid CoinMarketCap API response");
      }

      const tokensWithPrices: Token[] = tokensData.map((token) => {
        const tokenData = response.data.data[token.symbol.toUpperCase()];

        if (!tokenData || !tokenData[0] || !tokenData[0].quote?.USD) {
          console.warn(`No price data available for ${token.symbol}`);
          return {
            ...token,
            usdAmount: 0,
            value: "$0.00",
            amount: `${parseFloat(token.balance || "0").toFixed(2)} ${
              token.symbol
            }`,
          };
        }

        const tokenPrice = tokenData[0].quote.USD.price || 0;
        const tokenValue = tokenPrice * parseFloat(token.balance || "0");

        return {
          ...token,
          usdAmount: tokenValue,
          value: `$${tokenValue.toFixed(2)}`,
          amount: `${parseFloat(token.balance || "0").toFixed(2)} ${
            token.symbol
          }`,
        };
      });

      const totalBalance = tokensWithPrices.reduce(
        (sum, token) => sum + (token.usdAmount || 0),
        0
      );

      return {
        tokens: tokensWithPrices,
        totalBalance,
      };
    } catch (error: any) {
      console.error(
        "CoinMarketCap API Error:",
        error.response?.data || error.message
      );
      throw error;
    }
  };

  // TanStack Query for token balances
  const {
    data: tokenData,
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ["tokenBalances", walletAddress],
    queryFn: getTokenBalances,
    enabled: !!walletAddress,
    staleTime: 30000, // 30 seconds
    refetchInterval: 900000, // Refetch every 15 minute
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

  // Token list item renderer
  const renderTokenItem: ListRenderItem<Token> = ({ item: token }) => (
    <TouchableOpacity
      className="flex-row items-center justify-between py-4 bg-secondary-200 mb-3 p-3 rounded-lg"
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
  );

  const renderEmptyTokens = () => (
    <View className="items-center justify-center py-10">
      <MaterialCommunityIcons
        name="wallet-outline"
        size={40}
        color="#FFFFFF50"
      />
      <Text className="text-white/50 mt-2 font-p_regular_400">
        No tokens found
      </Text>
    </View>
  );

  const renderTokensContent = () => {
    if (isLoading) {
      return (
        <View className="items-center justify-center py-10">
          <ActivityIndicator size="large" color="#5CC6FF" />
          <Text className="text-white/70 mt-2 font-p_regular_400">
            Loading tokens...
          </Text>
        </View>
      );
    }

    if (isError) {
      return (
        <View className="items-center justify-center py-10">
          <MaterialCommunityIcons
            name="alert-circle-outline"
            size={40}
            color="#FF6B6B"
          />
          <Text className="text-white/70 mt-2 font-p_regular_400">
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
    }

    return (
      <FlatList
        data={tokenData?.tokens || []}
        renderItem={renderTokenItem}
        keyExtractor={(item) => item.symbol}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={renderEmptyTokens}
        onRefresh={handleRefresh}
        refreshing={isRefetching}
        contentContainerStyle={{ paddingBottom: 20 }}
        ItemSeparatorComponent={null}
      />
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-primary pt-2">
      <View className="flex-1 px-4">
        {/* Header */}
        <View className="flex-row justify-between items-center mb-6">
          <TouchableOpacity
            className="flex-row items-center gap-3 flex-1"
            activeOpacity={0.7}
          >
            <View className="relative">
              <Image
                source={require("../../assets/images/HolaPow1.jpeg")}
                className="w-11 h-11 rounded-full"
                style={{ resizeMode: "cover" }}
              />
              <View className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 rounded-full border-2 border-primary" />
            </View>
            <View className="flex-1">
              <Text
                className="text-white text-sm font-p_semibold_600"
                numberOfLines={1}
              >
                Hi, {googleFirstName || shortenAddress || googleEmail || "User"}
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
            <TouchableOpacity className="p-2 -m-2" activeOpacity={0.7}>
              <Ionicons
                name="notifications-outline"
                size={24}
                color="#E7E9ED"
              />
            </TouchableOpacity>
            <TouchableOpacity className="p-2 -m-2" activeOpacity={0.7}>
              <MaterialCommunityIcons
                name="line-scan"
                size={24}
                color="#E7E9ED"
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Wallet Value */}
        <View className="h-48 w-full rounded-2xl bg-secondary-200 mb-6">
          <View className="flex-1 flex-row">
            <View className="p-5 flex-1 justify-between z-10">
              <Text className="text-white text-lg font-p_regular_400">
                Total Wallet Value
              </Text>
              <View className="flex-row gap-2 items-center">
                {isLoading ? (
                  <ActivityIndicator size="small" color="white" />
                ) : (
                  <Text className="text-white text-3xl font-p_semibold_600">
                    {balanceVisible
                      ? `$${tokenData?.totalBalance?.toFixed(2) || "0.00"}`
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
              <Text className="text-white font-p_regular_400 opacity-70">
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

        {/* Action Buttons */}
        <View className="flex-row justify-between mb-6">
          {actionButtons.map((action: any, index: any) => (
            <TouchableOpacity
              key={index}
              className="items-center gap-2"
              activeOpacity={0.7}
              onPress={action.route}
            >
              <View className="bg-[#EFEDCE1A] w-20 h-14 justify-center items-center rounded-2xl">
                <GradientText
                  colors={["#5CC6FF", "#EFEDCE"]}
                  style={{
                    fontFamily: "font-p_regular_400",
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
                  fontFamily: "font-p_regular_400",
                  textAlign: "center",
                }}
              >
                {action.label}
              </GradientText>
            </TouchableOpacity>
          ))}
        </View>

        {/* Tokens and NFTs tabs */}
        <View className="flex-1 pb-14">
          <View className="flex-row border-b border-white/10 mb-4">
            {["tokens", "nfts"].map((tab) => (
              <TouchableOpacity
                key={tab}
                className={`flex-1 pb-3 ${
                  activeTab === tab ? "border-b-2 border-[#5CC6FF]" : ""
                }`}
                onPress={() => setActiveTab(tab as "tokens" | "nfts")}
              >
                <Text
                  className={`text-center font-p_semibold_600 ${
                    activeTab === tab ? "text-white" : "text-white/50"
                  }`}
                >
                  {tab.toUpperCase()}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {activeTab === "tokens" ? (
            renderTokensContent()
          ) : (
            <View className="items-center justify-center py-10">
              <MaterialCommunityIcons
                name="image-off-outline"
                size={40}
                color="#FFFFFF50"
              />
              <Text className="text-white/50 mt-2 font-p_regular_400">
                No NFTs found
              </Text>
            </View>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}