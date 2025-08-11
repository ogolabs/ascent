import React from 'react';
import {
  Modal,
  Text,
  View,
  TouchableOpacity,
  Image,
  FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TokenSelectorProps } from '@/types/interfaces';

const TokenSelector: React.FC<TokenSelectorProps> = ({
  visible,
  onClose,
  tokens,
  onSelectToken,
}) => {
  return (
    <Modal
      animationType="slide"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={{backgroundColor: "#050C1B", flex: 1, marginTop: 100, borderTopRightRadius: 30, borderTopLeftRadius: 30}}>
        <View className="flex-row justify-between items-center p-4 border-b border-gray-700">
          <TouchableOpacity onPress={onClose}>
            <Ionicons
              name="close"
              size={24}
              color="white"
            />
          </TouchableOpacity>
          <Text className="text-white text-lg font-p_regular_400">
            Select a Token
          </Text>
          <View className="w-6" />
        </View>
                
        <FlatList
          data={tokens}
          keyExtractor={(item) => item.symbol}
          renderItem={({ item }) => (
            <TouchableOpacity
              className="flex-row items-center justify-between p-4 border-b border-grey-100"
              onPress={() => {
                onSelectToken(item);
                onClose();
              }}
            >
              <View className="flex-row items-center">
                <Image source={item.icon} className="w-10 h-10 rounded-full mr-3" />
                <View>
                  <Text className="text-white font-medium text-base">
                    {item.symbol}
                  </Text>
                  <Text className="text-grey-100 text-sm">
                    {item.name}
                  </Text>
                </View>
              </View>
              <View className="items-end">
                <Text className="text-white font-p_medium_500 text-base">
                  {parseFloat(item.balance || "0").toFixed(2)}
                </Text>
                <Text className="text-grey-100 font-p_regular_400 text-sm"
                >
                  {item.value}
                </Text>
              </View>
            </TouchableOpacity>
          )}
        />
      </View>
    </Modal>
  );
};

export default TokenSelector;