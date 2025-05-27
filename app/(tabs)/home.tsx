import { WalletAccount } from "@/types/types";
import { truncateWalletAddress } from "@/utils/utils";
import { usePrivy, useEmbeddedEthereumWallet } from "@privy-io/expo";
import React, { useEffect, useState } from "react";
import {
  Image,
  ScrollView,
  Text,
  View,
  TouchableOpacity,
  ImageBackground,
  Alert,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import Feather from "@expo/vector-icons/Feather";
import AntDesign from "@expo/vector-icons/AntDesign";
import GradientText from "@/components/GradientText";
import TokenList from "@/components/TokenList";
import { createPublicClientInstance } from "@/config/config";
import { formatUnits } from "viem";
import ERC20ABI from "@/constants/ERC20ABI.json";
import axios from "axios";
import { tokenDetails } from "@/constants/tokens";
import { CoinMarketCapResponse, Token } from "@/types/interfaces";

const publicClient = createPublicClientInstance();

export default function HomeScreen() {
  const { user } = usePrivy();
  const { wallets } = useEmbeddedEthereumWallet();

  const [balanceVisible, setBalanceVisible] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<"tokens" | "nfts">("tokens");
  const [tokens, setTokens] = useState<Token[]>([]);
  const [totalBalance, setTotalBalance] = useState<number>(0);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  // Google OAuth Account Data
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

  // Wallet Account Data
  const shortenAddress = truncateWalletAddress(walletAddress as string);

  const getTokenBalances = async () => {
    if (!walletAddress) return;

    try {
      setIsRefreshing(true);

      // Get ETN balance (native token)
      const etnBalance = await publicClient.getBalance({
        address: walletAddress,
      });

      // Get ERC20 token balances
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

      // Combine all token data with balances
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

      // Get prices from CoinMarketCap API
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

      // Check if response data is valid
      if (!response.data || !response.data.data) {
        throw new Error("Invalid CoinMarketCap API response");
      }

      // Add USD values to tokens
      const tokensWithPrices: Token[] = tokensData.map((token) => {
        const tokenData = response.data.data[token.symbol.toUpperCase()];

        // Check if token data exists and has quote
        if (!tokenData || !tokenData[0] || !tokenData[0].quote?.USD) {
          console.warn(`No price data available for ${token.symbol}`);
          return {
            ...token,
            usdAmount: 0,
            value: "$0.00",
            amount: `${parseFloat(token.balance || "0").toFixed(4)} ${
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
          amount: `${parseFloat(token.balance || "0").toFixed(4)} ${
            token.symbol
          }`,
        };
      });

      setTokens(tokensWithPrices);

      // Calculate total balance
      const total = tokensWithPrices.reduce(
        (sum, token) => sum + (token.usdAmount || 0),
        0
      );
      setTotalBalance(total);
    } catch (error: any) {
      console.error(
        "CoinMarketCap API Error:",
        error.response?.data || error.message
      );
      throw new Error("Failed to fetch token prices");
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    getTokenBalances();
  }, [walletAddress]);

  // Toggle balance visibility
  const toggleBalanceVisibility = () => {
    setBalanceVisible(!balanceVisible);
  };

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
    <SafeAreaView className="flex-1 bg-primary pt-2">
      <ScrollView
        className="flex-1 px-4"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 20 }}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={getTokenBalances}
          />
        }
      >
        {/* Header */}
        <View className="flex-row justify-between items-center mb-6">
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
            <View className="p-5 flex-1 justify-between z-10">
              <Text className="text-white text-lg font-p_regular_400">
                Total Wallet Value
              </Text>
              <View className="flex-row gap-2 items-center">
                <Text className="text-white text-3xl font-p_semibold_600">
                  {balanceVisible ? `$${totalBalance.toFixed(2)}` : "•••••••"}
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
                style={{
                  fontFamily: "font-p_regular_400",
                  textAlign: "center",
                }}
              >
                <AntDesign name="upload" size={24} />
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
                style={{
                  fontFamily: "font-p_regular_400",
                  textAlign: "center",
                }}
              >
                <AntDesign name="download" size={24} />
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
                style={{
                  fontFamily: "font-p_regular_400",
                  textAlign: "center",
                }}
              >
                <Ionicons name="card-outline" size={24} />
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
                style={{
                  fontFamily: "font-p_regular_400",
                  textAlign: "center",
                }}
              >
                <Feather name="refresh-ccw" size={26} />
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
              Swap
            </GradientText>
          </TouchableOpacity>
        </View>

        {/* Tokens and NFTs tabs */}
        <View className="mt-6">
          <View className="flex-row border-b border-white/10 mb-4">
            <TouchableOpacity
              className={`flex-1 pb-3 ${
                activeTab === "tokens" ? "border-b-2 border-[#5CC6FF]" : ""
              }`}
              onPress={() => setActiveTab("tokens")}
            >
              <Text
                className={`text-center font-p_semibold_600 ${
                  activeTab === "tokens" ? "text-white" : "text-white/50"
                }`}
              >
                Tokens
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              className={`flex-1 pb-3 ${
                activeTab === "nfts" ? "border-b-2 border-[#5CC6FF]" : ""
              }`}
              onPress={() => setActiveTab("nfts")}
            >
              <Text
                className={`text-center font-p_semibold_600 ${
                  activeTab === "nfts" ? "text-white" : "text-white/50"
                }`}
              >
                NFTs
              </Text>
            </TouchableOpacity>
          </View>

          {activeTab === "tokens" ? (
            <TokenList tokens={tokens} />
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
      </ScrollView>
    </SafeAreaView>
  );
}
