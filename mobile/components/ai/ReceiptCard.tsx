import React from "react";
import { Linking, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ELECTRONEUM_EXPLORER } from "@/constants/blockchain";
import { copyToClipboard } from "@/utils/utils";
import { formatAddress } from "@/utils/walletUtils";

export interface InlineReceiptData {
  amount: string;
  recipientReceives: string;
  serviceFee: string;
  totalUserDebit: string;
  feeInclusive: boolean;
  tokenSymbol: string;
  recipientAddress: string;
  recipientLabel?: string;
  txHash: string;
}

export const ReceiptCard: React.FC<{ data: InlineReceiptData }> = ({ data }) => {
  return (
    <View className="bg-[#EFEDCE1A] border border-white/10 rounded-3xl p-4 mt-2">
      <View className="items-center mb-3">
        <Ionicons name="checkmark-circle" size={44} color="#34C759" />
        <Text className="text-grey text-xs font-p_medium_500 mt-1">
          Payment Sent!
        </Text>
        <Text className="text-white text-xl font-p_bold_700">
          {data.recipientReceives} {data.tokenSymbol}
        </Text>
      </View>

      <View className="gap-2 mb-3">
        <View className="flex-row justify-between">
          <Text className="text-grey-100 text-xs font-i_regular_400">
            Recipient
          </Text>
          <Text className="text-white text-xs font-p_regular_400">
            {data.recipientLabel
              ? `${data.recipientLabel} (${formatAddress(data.recipientAddress)})`
              : formatAddress(data.recipientAddress)}
          </Text>
        </View>
        <View className="flex-row justify-between">
          <Text className="text-grey-100 text-xs font-i_regular_400">
            Network Gas
          </Text>
          <Text className="text-green text-xs font-p_medium_500">
            $0.00 (Covered by Ascent)
          </Text>
        </View>
        <View className="flex-row justify-between">
          <Text className="text-grey-100 text-xs font-i_regular_400">
            Service Fee ({data.feeInclusive ? "Inclusive" : "On Top"})
          </Text>
          <Text className="text-white text-xs font-p_regular_400">
            {data.serviceFee} {data.tokenSymbol}
          </Text>
        </View>
        <View className="flex-row justify-between">
          <Text className="text-grey-100 text-xs font-i_regular_400">
            Total Deducted
          </Text>
          <Text className="text-champagne text-xs font-p_semibold_600">
            {data.totalUserDebit} {data.tokenSymbol}
          </Text>
        </View>
      </View>

      <View className="flex-row gap-2">
        <TouchableOpacity
          onPress={() => void copyToClipboard(data.txHash)}
          className="flex-1 bg-secondary-200 rounded-xl py-2.5 flex-row items-center justify-center"
        >
          <Ionicons name="copy-outline" size={14} color="#5CC6FF" />
          <Text className="text-white text-xs font-b_medium_500 ml-1.5">
            Copy ID
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => void Linking.openURL(`${ELECTRONEUM_EXPLORER}${data.txHash}`)}
          className="flex-1 bg-secondary-200 rounded-xl py-2.5 flex-row items-center justify-center"
        >
          <Ionicons name="open-outline" size={14} color="#EFEDCE" />
          <Text className="text-white text-xs font-b_medium_500 ml-1.5">
            Explorer
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};
