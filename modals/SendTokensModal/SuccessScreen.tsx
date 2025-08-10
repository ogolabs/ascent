import React from 'react';
import {
  Text,
  View,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SuccessScreenProps } from '@/types/interfaces';
import { formatAddress } from '@/utils/walletUtils';

const SuccessScreen: React.FC<SuccessScreenProps> = ({
  amount,
  selectedToken,
  recipientAddress,
  txHash,
  onBack,
  onClose,
  onViewExplorer,
}) => {
  return (
    <View 
      className="flex-1 rounded-t-3xl px-6 pt-6" 
      style={{ 
        backgroundColor: '#0F214D',
        opacity: 1, // Force opacity to override BlurView
      }}
    >
      <TouchableOpacity onPress={onBack}>
          <Ionicons
            name="arrow-back"
            size={24}
            color="white"
          />
        </TouchableOpacity>
      {/* Success Content */}
      <View className="flex-1 justify-center items-center px-8">
        {/* Success Icon with background */}
        <View className="bg-green-100 rounded-full p-4 mb-6">
          <Ionicons name="checkmark-circle" size={64} color="#10B981" />
        </View>
        
        {/* Success Title */}
        <Text className="text-white text-2xl font-bold mb-2 text-center">
          Transaction Sent!
        </Text>
        
        {/* Transaction Details */}
        <View className="items-center mb-8">
          <Text className="text-gray-400 text-base mb-2 text-center">
            Successfully sent
          </Text>
          <Text className="text-white text-xl font-semibold mb-2">
            {amount} {selectedToken.symbol}
          </Text>
          <Text className="text-gray-400 text-sm text-center">
            to {formatAddress(recipientAddress)}
          </Text>
        </View>

        {/* Transaction Hash Card */}
        {txHash && (
          <View className="w-full rounded-2xl p-4 mb-6 bg-gray-800 border border-gray-700">
            <Text className="text-gray-400 text-sm mb-2">
              Transaction Hash
            </Text>
            <Text className="text-white text-xs font-mono">
              {txHash}
            </Text>
          </View>
        )}

        {/* Action Buttons */}
        <View className="w-full space-y-4">
          {txHash && (
            <TouchableOpacity 
              className="py-4 px-6 rounded-xl border-2 border-blue-700 bg-blue-900/20"
              onPress={onViewExplorer}
            >
              <View className="flex-row items-center justify-center">
                <Ionicons 
                  name="open-outline" 
                  size={20} 
                  color="#93C5FD" 
                  style={{ marginRight: 8 }}
                />
                <Text className="text-blue-300 font-semibold">
                  View on Explorer
                </Text>
              </View>
            </TouchableOpacity>
          )}
          
          <TouchableOpacity
            className="py-4 px-6 rounded-xl bg-gray-100"
            onPress={onClose}
          >
            <Text className="text-gray-900 font-semibold text-center text-base">
              Done
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

export default SuccessScreen;