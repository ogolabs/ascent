import React from "react";
import { ActivityIndicator, Linking, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { formatEther } from "viem";
import GradientButton from "@/components/GradientButton";
import { getActiveChain, getActiveNetwork } from "@/constants/chains";
import { useAuth } from "@/contexts/AuthContext";
import { useHyperlaneBridge } from "@/hooks/useHyperlaneBridge";
import type { BridgeQuoteCardData } from "@/services/aiApi";
import { fetchHyperlaneStatus } from "@/services/hyperlaneApi";
import { formatAddress } from "@/utils/walletUtils";

function formatInterchainFee(feeWei: string | undefined): string {
  if (!feeWei) return "Unavailable";
  try {
    const val = BigInt(feeWei);
    if (val === 0n) return "Estimated on mainnet";
    const formatted = Number(formatEther(val));
    if (!Number.isFinite(formatted)) return "Quoted on-chain";
    return `${formatted.toFixed(formatted < 0.001 ? 6 : 4)} ETN`;
  } catch {
    return "Quoted on-chain";
  }
}

export const BridgeQuoteCard: React.FC<{ data: BridgeQuoteCardData }> = ({
  data,
}) => {
  const { wallets } = useAuth();
  const { isBridging, txHash, messageId, error, executeOutboundBridge } =
    useHyperlaneBridge();

  const isMainnet = getActiveNetwork() === "mainnet";
  const hasValidRecipient = Boolean(
    data.recipientAddress && /^0x[a-fA-F0-9]{40}$/.test(data.recipientAddress)
  );
  const isSelfBridge = Boolean(
    data.recipientAddress &&
      wallets[0]?.address &&
      data.recipientAddress.toLowerCase() === wallets[0].address.toLowerCase()
  );
  const canExecute =
    isMainnet &&
    Boolean(data.transactions?.[0]) &&
    hasValidRecipient &&
    !isSelfBridge &&
    !txHash;
  const explorerBaseUrl =
    getActiveChain().blockExplorers?.default?.url ??
    "https://blockexplorer.electroneum.com";

  const { data: statusData } = useQuery({
    queryKey: ["hyperlaneStatus", messageId],
    enabled: Boolean(messageId),
    queryFn: () => fetchHyperlaneStatus(messageId as string),
    refetchInterval: (query) =>
      query.state.data?.delivered ? false : 10_000,
  });

  const isDelivered = Boolean(statusData?.delivered);
  const hyperlaneExplorerUrl =
    statusData?.explorerUrl ??
    (messageId ? `https://explorer.hyperlane.xyz/message/${messageId}` : null);

  const handleConfirmBridge = () => {
    const activeWallet = wallets[0];
    if (!activeWallet) return;
    void executeOutboundBridge(activeWallet, data);
  };

  return (
    <View className="bg-secondary-200 border border-white/10 rounded-3xl p-4 mt-2">
      <View className="flex-row items-center justify-between mb-2">
        <View className="flex-row items-center gap-2">
          <Ionicons name="swap-horizontal" size={18} color="#5CC6FF" />
          <Text className="text-white text-sm font-p_semibold_600">
            Hyperlane Bridge
          </Text>
        </View>
        <View className="bg-[#EFEDCE1A] border border-white/10 rounded-full px-2.5 py-0.5">
          <Text className="text-champagne text-[10px] font-b_semibold_600">
            {isMainnet ? "Biometric Required" : "Mainnet Preview"}
          </Text>
        </View>
      </View>

      <Text className="text-champagne text-lg font-p_bold_700 mb-1">
        {data.amount} {data.tokenSymbol}
      </Text>
      <Text className="text-grey text-xs font-i_regular_400 mb-3">
        {data.summary}
      </Text>

      <View className="bg-[#EFEDCE1A] rounded-xl px-3 py-2.5 gap-2 mb-3">
        <View className="flex-row justify-between">
          <Text className="text-grey text-xs font-i_regular_400">Route</Text>
          <Text className="text-white text-xs font-p_medium_500 capitalize">
            {data.sourceChain} → {data.destinationChain}
          </Text>
        </View>
        <View className="flex-row justify-between">
          <Text className="text-grey text-xs font-i_regular_400">
            Destination
          </Text>
          <Text className="text-white text-xs font-p_medium_500">
            {hasValidRecipient && data.recipientAddress
              ? formatAddress(data.recipientAddress)
              : "Missing external address"}
          </Text>
        </View>
        <View className="flex-row justify-between">
          <Text className="text-grey text-xs font-i_regular_400">
            Cross-Chain Delivery
          </Text>
          <Text className="text-white text-xs font-p_medium_500">
            {data.quoteSource === "onchain"
              ? formatInterchainFee(data.estimatedFeeWei)
              : "Quoted on mainnet"}
          </Text>
        </View>
      </View>

      {isSelfBridge ? (
        <View className="bg-destructive/15 border border-destructive/40 rounded-xl px-3 py-2 mb-3">
          <Text className="text-destructive text-xs font-i_regular_400">
            Blocked: you cannot bridge to your Ascent wallet on another network
            because Ascent only supports Electroneum. Use an external 0x wallet
            or exchange address.
          </Text>
        </View>
      ) : null}

      {error ? (
        <Text className="text-destructive text-xs font-i_regular_400 mb-2">
          {error}
        </Text>
      ) : null}

      {txHash ? (
        <View className="bg-primary/60 border border-blue-100/30 rounded-2xl p-3">
          <View className="flex-row items-center justify-between mb-2">
            <View className="flex-row items-center gap-2">
              {isDelivered ? (
                <Ionicons name="checkmark-circle" size={16} color="#34C759" />
              ) : (
                <ActivityIndicator size="small" color="#5CC6FF" />
              )}
              <Text className="text-white text-xs font-p_semibold_600">
                {isDelivered ? "Delivered" : "In Transit via Hyperlane"}
              </Text>
            </View>
            <Text className="text-grey-100 text-[10px] font-i_regular_400">
              {isDelivered ? "Complete" : "Checking every 10s"}
            </Text>
          </View>

          <View className="flex-row gap-2">
            <TouchableOpacity
              onPress={() =>
                void Linking.openURL(`${explorerBaseUrl}/tx/${txHash}`)
              }
              className="flex-1 bg-[#EFEDCE1A] rounded-xl py-2 items-center"
            >
              <Text className="text-blue-100 text-xs font-b_semibold_600">
                Tx Explorer
              </Text>
            </TouchableOpacity>
            {hyperlaneExplorerUrl ? (
              <TouchableOpacity
                onPress={() => void Linking.openURL(hyperlaneExplorerUrl)}
                className="flex-1 bg-[#EFEDCE1A] rounded-xl py-2 items-center"
              >
                <Text className="text-champagne text-xs font-b_semibold_600">
                  Hyperlane Explorer
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      ) : canExecute ? (
        <GradientButton
          onPress={handleConfirmBridge}
          disabled={isBridging}
          colors={["#EFEDCE", "#5CC6FF"]}
          style={{ width: "100%" }}
        >
          {isBridging ? (
            <ActivityIndicator color="#050C1B" />
          ) : (
            <Text className="text-blue-200 font-b_semibold_600">
              Confirm & Bridge
            </Text>
          )}
        </GradientButton>
      ) : (
        <View className="bg-[#EFEDCE1A] rounded-xl px-3 py-2">
          <Text className="text-grey-100 text-[11px] font-i_regular_400 text-center">
            {isSelfBridge
              ? "Request a new quote with an external 0x destination address."
              : !hasValidRecipient
                ? "Provide an external 0x destination address to execute this bridge."
                : isMainnet
                  ? "Request a fresh quote to execute this bridge."
                  : "Switch to Electroneum Mainnet to execute live cross-chain bridges."}
          </Text>
        </View>
      )}
    </View>
  );
};
