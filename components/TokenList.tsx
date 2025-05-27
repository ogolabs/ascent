import React from "react";
import { View, Text, Image } from "react-native";

interface TokenItem {
  symbol: string;
  name: string;
  decimals: number;
  address?: `0x${string}` | null;
  icon: any;
  balance?: string;
  usdAmount?: number;
  value?: string;
  amount?: string;
}

interface TokenListProps {
  tokens: TokenItem[];
}

const TokenList: React.FC<TokenListProps> = ({ tokens }) => {
  return (
    <View className="gap-4">
      {tokens.map((token, index) => (
        <View 
          key={index}
          className="flex-row justify-between items-center p-4 bg-secondary-200 rounded-xl"
        >
          <View className="flex-row items-center gap-3">
            <Image
              source={token.icon}
              className="w-10 h-10 rounded-full"
            />
            <View>
              <Text className="text-white font-p_semibold_600">{token.symbol}</Text>
              <Text className="text-white/70 text-xs font-p_regular_400">{token.name}</Text>
            </View>
          </View>
          <View className="items-end">
            <Text className="text-white font-p_semibold_600">{token.amount}</Text>
            <Text className="text-white/70 text-xs font-p_regular_400">{token.value}</Text>
          </View>
        </View>
      ))}
    </View>
  );
};

export default TokenList;