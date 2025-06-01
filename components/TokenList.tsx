import { useTheme } from "@/contexts/ThemeContext";
import { Token, TokenListProps } from "@/types/interfaces";
import React from "react";
import { View, Text, Image, TouchableOpacity } from "react-native";

const TokenList: React.FC<TokenListProps> = ({ tokens, onTokenPress }) => {
  const { lightMode } = useTheme();

  return (
   <View className="gap-4">
      {tokens.map((token, index) => (
        <TouchableOpacity
          key={index}
          className={`flex-row justify-between items-center p-4 ${lightMode ? 'bg-dark-card' : 'bg-secondary-200'} rounded-xl`}
          onPress={() => onTokenPress(token)}
          activeOpacity={0.7}
        >
          <View className="flex-row items-center gap-3">
            <Image
              source={token.icon}
              className="w-10 h-10 rounded-full"
            />
            <View>
              <Text className="text-white text-base font-i_medium_500">
                {token.symbol}
              </Text>
              <Text className="text-grey-100 text-xs font-p_regular_400">
                {token.name}
              </Text>
            </View>
          </View>
          <View className="items-end">
            <Text className="text-white text-base font-p_medium_500">
              {parseFloat(token.amount.split(" ")[0]).toFixed(2)} {token.symbol}
            </Text>
            <Text className="text-grey-100 text-xs font-p_semibold_600">
              ${parseFloat(token.value.substring(1)).toFixed(2)}
            </Text>
          </View>
        </TouchableOpacity>
      ))}
    </View>
  );
};

export default TokenList;