import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Linking,
  RefreshControl,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { formatUnits } from "viem";
import { ELECTRONEUM_EXPLORER } from "@/constants/blockchain";
import { tokenDetails } from "@/constants/tokens";
import { useAuth } from "@/contexts/AuthContext";
import { fetchUserTransactions } from "@/services/walletApi";
import {
  groupTransactionHistory,
  type GroupedTransactionItem,
  type HistoryFilterMode,
} from "@/utils/historyGrouping";
import { formatAddress } from "@/utils/walletUtils";

interface TransactionHistoryListProps {
  title: string;
  mode: "erc20" | "native";
}

function getTokenMeta(tokenAddress: string) {
  const matched = tokenDetails.find(
    (token) =>
      token.address &&
      token.address.toLowerCase() === tokenAddress.toLowerCase()
  );
  return {
    symbol: matched?.symbol ?? "TOKEN",
    decimals: matched?.decimals ?? 6,
  };
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const FILTER_OPTIONS: { key: HistoryFilterMode; label: string }[] = [
  { key: "all", label: "All" },
  { key: "sent", label: "Sent" },
  { key: "received", label: "Received" },
];

export default function TransactionHistoryList({
  title,
  mode,
}: TransactionHistoryListProps) {
  const { user, getAccessToken } = useAuth();
  const [filter, setFilter] = useState<HistoryFilterMode>("all");
  const walletAccount = user?.linked_accounts.find(
    (account) => account.type === "wallet"
  );
  const walletAddress = walletAccount?.address?.toLowerCase() ?? "";

  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ["transactions", walletAddress, mode],
    enabled: Boolean(walletAddress),
    staleTime: 30_000,
    queryFn: async () => fetchUserTransactions(await getAccessToken()),
  });

  const filteredItems: GroupedTransactionItem[] = useMemo(() => {
    const items = data?.items ?? [];
    if (mode === "native") {
      return items.filter((item) => item.kind === "gas_sponsored");
    }
    return groupTransactionHistory(items, walletAddress, filter);
  }, [data?.items, filter, mode, walletAddress]);

  const renderItem = ({ item }: { item: GroupedTransactionItem }) => {
    const isGasSponsored = item.kind === "gas_sponsored";
    const isServiceFee = !isGasSponsored && Boolean(item.isServiceFee);
    const isOutbound = item.from.toLowerCase() === walletAddress;
    const tokenMeta = isGasSponsored
      ? { symbol: "ETN", decimals: 18 }
      : getTokenMeta(item.tokenAddress);

    let formattedAmount = "0";
    try {
      formattedAmount = formatUnits(
        BigInt(item.amountBaseUnits),
        tokenMeta.decimals
      );
    } catch {
      formattedAmount = item.amountBaseUnits;
    }

    let formattedPairedFee: string | null = null;
    if (item.pairedServiceFeeAmount) {
      try {
        formattedPairedFee = parseFloat(
          formatUnits(BigInt(item.pairedServiceFeeAmount), tokenMeta.decimals)
        ).toFixed(2);
      } catch {
        formattedPairedFee = null;
      }
    }

    const counterpartyDisplay =
      item.counterpartyLabel ??
      formatAddress(isOutbound ? item.to : item.from);

    const badgeLabel = isGasSponsored
      ? "Gas Covered"
      : isServiceFee
        ? "Service Fee"
        : isOutbound
          ? "Sent"
          : "Received";
    const badgeColor = isGasSponsored
      ? "#5CC6FF"
      : isServiceFee
        ? "#A5A5A5"
        : isOutbound
          ? "#EFEDCE"
          : "#34C759";

    return (
      <TouchableOpacity
        onPress={() =>
          void Linking.openURL(`${ELECTRONEUM_EXPLORER}${item.txHash}`)
        }
        className="flex-row items-center justify-between bg-secondary-200 rounded-2xl p-4 mb-3 border border-white/5"
      >
        <View className="flex-row items-center flex-1 mr-3">
          <View className="w-10 h-10 rounded-full bg-[#EFEDCE1A] items-center justify-center mr-3">
            <Ionicons
              name={
                isGasSponsored
                  ? "flash-outline"
                  : isServiceFee
                    ? "receipt-outline"
                    : isOutbound
                      ? "arrow-up-outline"
                      : "arrow-down-outline"
              }
              size={18}
              color={badgeColor}
            />
          </View>
          <View className="flex-1">
            <Text className="text-white text-sm font-p_medium_500">
              {badgeLabel}
            </Text>
            <Text className="text-grey-100 text-xs font-i_regular_400 mt-0.5">
              {isGasSponsored
                ? "Ascent Gas Vault"
                : isServiceFee
                  ? "Ascent Service Fee"
                  : isOutbound
                    ? `To ${counterpartyDisplay}`
                    : `From ${counterpartyDisplay}`}
            </Text>
            {formattedPairedFee ? (
              <Text className="text-grey-100 text-[11px] font-i_regular_400 mt-0.5">
                Fee: {formattedPairedFee} {tokenMeta.symbol} · Gas: $0.00
              </Text>
            ) : null}
            <Text className="text-grey-100 text-[11px] font-i_regular_400 mt-0.5">
              {formatDate(item.timestamp)}
            </Text>
          </View>
        </View>

        <View className="items-end">
          <Text
            className="text-sm font-p_semibold_600"
            style={{ color: badgeColor }}
          >
            {isOutbound && !isGasSponsored ? "-" : "+"}
            {parseFloat(formattedAmount).toFixed(isGasSponsored ? 4 : 2)}{" "}
            {tokenMeta.symbol}
          </Text>
          <Ionicons name="open-outline" size={12} color="#A5A5A5" />
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView
      edges={["top", "bottom", "left", "right"]}
      className="flex-1 bg-primary px-4 pt-4"
    >
      <View className="flex-row items-center justify-between mb-4">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-10 h-10 justify-center items-center"
        >
          <Ionicons name="chevron-back" size={24} color="white" />
        </TouchableOpacity>
        <Text className="text-white text-lg font-p_semibold_600">{title}</Text>
        <View className="w-10" />
      </View>

      {mode === "erc20" ? (
        <View className="flex-row bg-secondary-200 rounded-2xl p-1 mb-4 border border-white/10">
          {FILTER_OPTIONS.map((option) => (
            <TouchableOpacity
              key={option.key}
              onPress={() => setFilter(option.key)}
              className={`flex-1 py-2 rounded-xl items-center ${
                filter === option.key ? "bg-blue-100" : ""
              }`}
            >
              <Text
                className={`text-xs font-b_semibold_600 ${
                  filter === option.key ? "text-blue-200" : "text-grey"
                }`}
              >
                {option.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      ) : null}

      {isLoading ? (
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator size="large" color="#5CC6FF" />
          <Text className="text-grey-100 text-sm mt-3 font-i_regular_400">
            Loading history...
          </Text>
        </View>
      ) : isError ? (
        <View className="flex-1 justify-center items-center px-6">
          <Text className="text-white text-base font-p_semibold_600 mb-2 text-center">
            Unable to Load History
          </Text>
          <Text className="text-grey-100 text-xs text-center mb-6 font-i_regular_400">
            {error instanceof Error
              ? error.message
              : "Check your connection and try again."}
          </Text>
          <TouchableOpacity
            onPress={() => void refetch()}
            className="bg-secondary-200 border border-blue-100 rounded-xl px-6 py-3"
          >
            <Text className="text-white font-b_semibold_600">Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filteredItems}
          keyExtractor={(item) => `${item.txHash}-${item.logIndex}`}
          renderItem={renderItem}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 24 }}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => void refetch()}
              tintColor="#5CC6FF"
            />
          }
          ListEmptyComponent={
            <View className="items-center justify-center py-20 px-6">
              <Ionicons name="receipt-outline" size={48} color="#669199" />
              <Text className="text-white text-base font-p_medium_500 mt-4">
                No transactions yet
              </Text>
              <Text className="text-grey-100 text-xs text-center mt-2 font-i_regular_400 leading-5">
                {mode === "erc20"
                  ? "Your confirmed Hyperlane stablecoin transfers will appear here."
                  : "Gas drips covered by Ascent for your transfers will appear here."}
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}
