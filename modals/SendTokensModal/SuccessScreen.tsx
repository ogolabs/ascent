import React, { useState, useEffect } from "react";
import {
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  Share,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AntDesign from "@expo/vector-icons/AntDesign";
import { SuccessScreenProps } from "@/types/interfaces";
import { formatAddress } from "@/utils/walletUtils";
import { useTokenBalances } from "@/hooks/useTokenBalances";
import { useTokenTransfer } from "@/hooks/useTokenTransfer";
import { copyToClipboard } from "@/utils/utils";
import GradientButton from "@/components/GradientButton";
import { createPublicClientInstance } from "@/config/config";

const SuccessScreen: React.FC<SuccessScreenProps & {
  walletAddress?: `0x${string}`;
}> = ({
  amount,
  selectedToken,
  recipientAddress,
  txHash,
  onBack,
  onClose,
  onViewExplorer,
  walletAddress,
}) => {
  // State for transaction details
  const [transactionDetails, setTransactionDetails] = useState<{
    timestamp: string;
    blockNumber: string;
    gasUsed: string;
    status: 'Confirmed' | 'Pending' | 'Failed';
  } | null>(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState(true);

  // Get token balances data for ETN price
  const { data: tokenBalanceData } = useTokenBalances(walletAddress);
  const { getFeeBreakdown } = useTokenTransfer();

  // Get ETN price from token balance data
  const etnToken = tokenBalanceData?.tokens.find(
    (token) => token.symbol === "ETN"
  );
  const etnPrice =
    etnToken?.usdAmount && etnToken?.balance
      ? etnToken.usdAmount / parseFloat(etnToken.balance)
      : 0.00287; // Fallback price

  // Get fee breakdown to show transaction fee
  const feeBreakdown = getFeeBreakdown(selectedToken, amount, "0.0003");
  
  // Calculate token USD value
  const tokenAmount = parseFloat(amount);
  const tokenPricePerUnit = selectedToken?.usdAmount
    ? selectedToken.usdAmount / parseFloat(selectedToken.balance || "1")
    : etnPrice; // Use ETN price if it's ETN token
  
  const tokenUsdValue = (tokenAmount * tokenPricePerUnit).toFixed(2);

  // Fetch transaction details from blockchain using viem
  useEffect(() => {
    const fetchTransactionDetails = async () => {
      if (!txHash) return;
      
      setIsLoadingDetails(true);
      try {
        const publicClient = createPublicClientInstance();
        
        // Get transaction details
        const [transaction, receipt] = await Promise.all([
          publicClient.getTransaction({ hash: txHash as `0x${string}` }),
          publicClient.getTransactionReceipt({ hash: txHash as `0x${string}` })
        ]);
        
        // Get block details for timestamp
        const block = await publicClient.getBlock({ blockNumber: receipt.blockNumber });
        
        // Format timestamp from blockchain
        const blockTimestamp = new Date(Number(block.timestamp) * 1000);
        const formattedTimestamp = blockTimestamp.toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          hour12: true
        });
        
        // Determine transaction status
        const status = receipt.status === 'success' ? 'Confirmed' : 
                      receipt.status === 'reverted' ? 'Failed' : 'Pending';
        
        const details = {
          timestamp: formattedTimestamp,
          blockNumber: receipt.blockNumber.toString(),
          gasUsed: receipt.gasUsed.toString(),
          status: status as 'Confirmed' | 'Pending' | 'Failed',
        };
        
        setTransactionDetails(details);
      } catch (error) {
        console.error('Failed to fetch transaction details:', error);
        // Fallback to current time if blockchain fetch fails
        setTransactionDetails({
          timestamp: new Date().toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
          }),
          blockNumber: 'Unknown',
          gasUsed: (parseFloat(feeBreakdown.totalFee) * 1000000).toFixed(0),
          status: 'Confirmed',
        });
      } finally {
        setIsLoadingDetails(false);
      }
    };

    fetchTransactionDetails();
  }, [txHash, feeBreakdown.totalFee]);

  // Handle copy transaction hash to clipboard
  const handleCopyTxHash = async () => {
    if (!txHash) return;
    
    try {
      await copyToClipboard(txHash);
      Alert.alert('Copied!', 'Transaction hash copied to clipboard');
    } catch (error) {
      console.error('Failed to copy transaction hash:', error);
      Alert.alert('Error', 'Failed to copy transaction hash');
    }
  };

  // Handle share functionality
  const handleShare = async () => {
    try {
      const shareContent = `🎉 Payment Sent Successfully!\n\n` +
        `💰 Amount: ${amount} ${selectedToken.symbol} ($${tokenUsdValue})\n` +
        `📍 To: ${formatAddress(recipientAddress)}\n` +
        `⛽ Fee: ${parseFloat(feeBreakdown.totalFee).toFixed(3)} ETN\n` +
        `🌐 Network: ETN-SC Network\n` +
        `📅 ${transactionDetails?.timestamp || 'Processing...'}\n\n` +
        `🔗 Transaction: ${txHash}\n\n` +
        `Sent via Electroneum Smart Chain`;

      await Share.share({
        message: shareContent,
        title: 'ETN Transaction Receipt'
      });
    } catch (error) {
      console.error('Share failed:', error);
    }
  };

  return (
    <View
      className="flex-1 px-6 pt-6"
      style={{
        backgroundColor: "#0F214D",
        opacity: 1, //Force opacity to override BlurView
      }}
    >
      <ScrollView showsVerticalScrollIndicator={false}>
        <TouchableOpacity onPress={onBack} className="mb-8">
          <AntDesign name="left" size={24} color="white" />
        </TouchableOpacity>
        
        {/* Success Content */}
        <View className="flex-1 items-center">
          {/* Success Icon with background */}
          <View className="bg-green-100 rounded-full p-4 mb-6">
            <Ionicons name="checkmark-circle" size={114} color="#10B981" />
          </View>

          {/* Success Title */}
          <Text className="text-white text-2xl font-bold mb-2 text-center">
            Payment Sent!
          </Text>

          {/* Success Message */}
          <Text className="text-white text-center mb-8 font-i_regular_400">
            Your {selectedToken.symbol} has been successfully delivered.
          </Text>

          {/* Transaction Details Card */}
          <View className="rounded-2xl p-6 mb-6 bg-[#EFEDCE1A] w-full">
            {/* Token */}
            <View className="flex-row justify-between items-center mb-3">
              <Text className="text-white text-sm font-i_regular_400">Token</Text>
              <Text className="text-white text-base font-p_regular_400">
                {selectedToken.symbol}
              </Text>
            </View>

            {/* Amount */}
            <View className="flex-row justify-between items-center mb-3">
              <Text className="text-white text-sm font-i_regular_400">Amount</Text>
              <Text className="text-white text-base font-p_regular_400">
                {amount} {selectedToken.symbol}
              </Text>
            </View>

            {/* Fiat Equivalent */}
            <View className="flex-row justify-between items-center mb-3">
              <Text className="text-white text-sm font-i_regular_400">Fiat Equivalent</Text>
              <Text className="text-white text-base font-p_regular_400">
                ${tokenUsdValue}
              </Text>
            </View>

            {/* To */}
            <View className="flex-row justify-between items-center mb-3">
              <Text className="text-white text-sm font-i_regular_400">To</Text>
              <Text className="text-white text-base font-p_regular_400">
                {formatAddress(recipientAddress)}
              </Text>
            </View>

            {/* Transaction Fee */}
            <View className="flex-row justify-between items-center mb-3">
              <Text className="text-white text-sm font-i_regular_400">Transaction Fee</Text>
              <Text className="text-white text-base font-p_regular_400">
                {parseFloat(feeBreakdown.totalFee).toFixed(3)} ETN
              </Text>
            </View>

            {/* Status */}
            <View className="flex-row justify-between items-center mb-3">
              <Text className="text-white text-sm font-i_regular_400">Status</Text>
              <View className="flex-row items-center">
                {isLoadingDetails ? (
                  <Text className="text-yellow-400 text-base font-p_regular_400">
                    Confirming...
                  </Text>
                ) : (
                  <>
                    <View className={`w-2 h-2 rounded-full mr-2 ${
                      transactionDetails?.status === 'Confirmed' ? 'bg-green-500' :
                      transactionDetails?.status === 'Failed' ? 'bg-red-500' : 'bg-yellow-400'
                    }`} />
                    <Text className={`text-base font-p_regular_400 ${
                      transactionDetails?.status === 'Confirmed' ? 'text-green-500' :
                      transactionDetails?.status === 'Failed' ? 'text-red-500' : 'text-yellow-400'
                    }`}>
                      {transactionDetails?.status || 'Confirming'}
                    </Text>
                  </>
                )}
              </View>
            </View>

            {/* Network */}
            <View className="flex-row justify-between items-center mb-3">
              <Text className="text-white text-sm font-i_regular_400">Network</Text>
              <Text className="text-white text-base font-p_regular_400">
                ETN-SC Network
              </Text>
            </View>

            {/* Date & Time - fetched from blockchain */}
            <View className="flex-row justify-between items-center mb-3">
              <Text className="text-white text-sm font-i_regular_400">Date & Time</Text>
              <Text className="text-white text-base font-p_regular_400">
                {isLoadingDetails ? 'Loading...' : (transactionDetails?.timestamp || 'Processing...')}
              </Text>
            </View>

            {/* Transaction ID */}
            {txHash && (
              <View className="flex-row justify-between items-center">
                <Text className="text-white text-sm font-i_regular_400">Transaction ID:</Text>
                <View className="flex-row items-center">
                  <Text className="text-white text-base font-p_regular_400 mr-2">
                    {txHash.slice(0, 6)}...{txHash.slice(-4)}
                  </Text>
                  <TouchableOpacity onPress={handleCopyTxHash}>
                    <Text className="text-blue-400 text-sm"> Copy</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        </View>

        {/* Action Buttons */}
        <View className="mb-6">
          {/* View on Explorer and Share Buttons Row */}
          <View className="flex-row mb-4 gap-4">
            {txHash && (
              <TouchableOpacity
                className="flex-1 flex-row items-center justify-center py-4 rounded-2xl border border-white/20"
                onPress={onViewExplorer}
              >
                <Ionicons name="open-outline" size={20} color="white" />
                <Text className="text-white font-p_regular_400 ml-2">View on Explorer</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              className="flex-1 flex-row items-center justify-center py-4 rounded-2xl border border-white/20"
              onPress={handleShare}
            >
              <AntDesign name="sharealt" size={20} color="white" />
              <Text className="text-white font-p_regular_400 ml-2">Share</Text>
            </TouchableOpacity>
          </View>

          {/* Done Button */}
          <GradientButton
            colors={["#E5CC6FF", "#5CC6FF"]}
            onPress={onBack}
            containerStyle={{
              marginBottom: 0,
            }}
          >
            <Text className="font-p_semibold_600 text-base text-blue-200">
              Done
            </Text>
          </GradientButton>
        </View>
      </ScrollView>
    </View>
  );
};

export default SuccessScreen;