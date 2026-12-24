import React from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { formatUnits } from "viem";
import { tokenDetails } from "@/constants/tokens";
import type { HistoryCardData } from "@/services/aiApi";
import { formatAddress } from "@/utils/walletUtils";

interface HistoryCardProps {
  data: HistoryCardData;
  onViewAll: () => void;
}

function getTokenMeta(address: string): { symbol: string; decimals: number } {
  const matched = tokenDetails.find(
    (t) => t.address?.toLowerCase() === address.toLowerCase()
  );
  return {
    symbol: matched?.symbol ?? "TOKEN",
    decimals: matched?.decimals ?? 6,
  };
}

export const HistoryCard: React.FC<HistoryCardProps> = ({
  data,
  onViewAll,
}) => (
  <View className="bg-secondary-200 border border-white/10 rounded-3xl p-4 mt-2">
    <View className="flex-row items-center justify-between mb-2">
      <Text className="text-white text-sm font-p_semibold_600">
        Recent Activity
      </Text>
      <TouchableOpacity onPress={onViewAll}>
        <Text className="text-blue-100 text-xs font-b_semibold_600">
          View All
        </Text>
      </TouchableOpacity>
    </View>

    {data.items.length === 0 ? (
      <Text className="text-grey text-xs font-i_regular_400 py-2">
        No transfers yet. Try sending your first zero-gas payment!
      </Text>
    ) : (
      data.items.map((item, idx) => {
        const meta = getTokenMeta(item.tokenAddress);
        const isServiceFee = Boolean(item.isServiceFee);
        const formattedAmount = (() => {
          try {
            return parseFloat(
              formatUnits(BigInt(item.amountBaseUnits || "0"), meta.decimals)
            ).toFixed(2);
          } catch {
            return item.amountBaseUnits || "0.00";
          }
        })();
        return (
          <View
            key={`${item.txHash}-${idx}`}
            className={`flex-row items-center justify-between py-2 ${
              idx > 0 ? "border-t border-white/10" : ""
            }`}
          >
            <View>
              <Text className="text-white text-xs font-p_medium_500">
                {isServiceFee
                  ? "Service Fee"
                  : item.direction === "sent"
                    ? "Sent"
                    : "Received"}
              </Text>
              <Text className="text-grey-100 text-[11px] font-i_regular_400">
                {isServiceFee
                  ? "Ascent Service Fee"
                  : (item.counterpartyLabel ?? formatAddress(item.counterparty))}
              </Text>
            </View>
            <Text
              className={`text-xs font-p_semibold_600 ${
                isServiceFee
                  ? "text-grey-100"
                  : item.direction === "sent"
                    ? "text-white"
                    : "text-green"
              }`}
            >
              {item.direction === "sent" ? "-" : "+"}
              {formattedAmount} {meta.symbol}
            </Text>
          </View>
        );
      })
    )}
  </View>
);
