import React, { useState, useEffect, useRef } from "react";
import {
  Text,
  View,
  TouchableOpacity,
  Share,
  Alert,
} from "react-native";
import { Ionicons, SimpleLineIcons } from "@expo/vector-icons";
import AntDesign from "@expo/vector-icons/AntDesign";
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import { SuccessScreenProps } from "@/types/interfaces";
import { formatAddress } from "@/utils/walletUtils";
import { useTokenBalances } from "@/hooks/useTokenBalances";
import { useTokenTransfer } from "@/hooks/useTokenTransfer";
import { copyToClipboard } from "@/utils/utils";
import GradientButton from "@/components/GradientButton";
import { createPublicClientInstance } from "@/config/config";
import { LinearGradient } from "expo-linear-gradient";

const SuccessScreen: React.FC<
  SuccessScreenProps & {
    walletAddress?: `0x${string}`;
  }
> = ({
  amount,
  selectedToken,
  recipientAddress,
  txHash,
  onBack,
  onViewExplorer,
  walletAddress,
}) => {
  // Ref for screenshot capture
  const screenshotRef = useRef<View>(null);
  const [isCapturingScreenshot, setIsCapturingScreenshot] = useState(false);

  // State for transaction details
  const [transactionDetails, setTransactionDetails] = useState<{
    timestamp: string;
    blockNumber: string;
    gasUsed: string;
    status: "Confirmed" | "Pending" | "Failed";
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
          publicClient.getTransactionReceipt({ hash: txHash as `0x${string}` }),
        ]);

        // Get block details for timestamp
        const block = await publicClient.getBlock({
          blockNumber: receipt.blockNumber,
        });

        // Format timestamp from blockchain
        const blockTimestamp = new Date(Number(block.timestamp) * 1000);
        const formattedTimestamp = blockTimestamp.toLocaleDateString("en-US", {
          year: "numeric",
          month: "short",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        });

        // Determine transaction status
        const status =
          receipt.status === "success"
            ? "Confirmed"
            : receipt.status === "reverted"
              ? "Failed"
              : "Pending";

        const details = {
          timestamp: formattedTimestamp,
          blockNumber: receipt.blockNumber.toString(),
          gasUsed: receipt.gasUsed.toString(),
          status: status as "Confirmed" | "Pending" | "Failed",
        };

        setTransactionDetails(details);
      } catch (error) {
        console.error("Failed to fetch transaction details:", error);
        // Fallback to current time if blockchain fetch fails
        setTransactionDetails({
          timestamp: new Date().toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
          }),
          blockNumber: "Unknown",
          gasUsed: (parseFloat(feeBreakdown.totalFee) * 1000000).toFixed(0),
          status: "Confirmed",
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
    } catch (error) {
      console.error("Failed to copy transaction hash:", error);
      Alert.alert("Error", "Failed to copy transaction hash");
    }
  };

  // Handle screenshot sharing
  const handleShare = async () => {
    if (isCapturingScreenshot) return;
    
    setIsCapturingScreenshot(true);
    
    try {
      // Add a small delay to ensure content is fully rendered
      await new Promise(resolve => setTimeout(resolve, 300));
      
      // Capture screenshot with corrected options
      const uri = await captureRef(screenshotRef, {
        format: 'png',
        quality: 1.0,
        result: 'tmpfile',
      });

      // Check if sharing is available
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'image/png',
          dialogTitle: 'ETN Transaction Receipt',
        });
      } else {
        // Fallback to native share if expo-sharing is not available
        await Share.share({
          url: uri,
          title: 'ETN Transaction Receipt',
        });
      }
    } catch (error) {
      console.error('Screenshot share failed:', error);
      Alert.alert('Error', 'Failed to share screenshot. Please try again.');
    } finally {
      setIsCapturingScreenshot(false);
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
      <TouchableOpacity onPress={onBack} className="mb-8">
        <AntDesign name="left" size={24} color="white" />
      </TouchableOpacity>

      {/* Success Content - This is what gets captured */}
      <View 
        ref={screenshotRef}
        className="flex-1 items-center"
        style={{
          backgroundColor: "#0F214D",
          paddingHorizontal: 16,
          paddingVertical: 20,
          minHeight: 600,
        }}
        collapsable={false}
      >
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
            <Text className="text-white text-xs font-i_regular_400">Token</Text>
            <Text className="text-white text-xs font-p_regular_400">
              {selectedToken.symbol}
            </Text>
          </View>

          {/* Amount */}
          <View className="flex-row justify-between items-center mb-3">
            <Text className="text-white text-xs font-i_regular_400">
              Amount
            </Text>
            <Text className="text-white text-xs font-p_regular_400">
              {amount} {selectedToken.symbol}
            </Text>
          </View>

          {/* Fiat Equivalent */}
          <View className="flex-row justify-between items-center mb-3">
            <Text className="text-white text-xs font-i_regular_400">
              Fiat Equivalent
            </Text>
            <Text className="text-white text-xs font-p_regular_400">
              ${tokenUsdValue}
            </Text>
          </View>

          {/* To */}
          <View className="flex-row justify-between items-center mb-3">
            <Text className="text-white text-xs font-i_regular_400">To</Text>
            <Text className="text-white text-xs font-p_regular_400">
              {formatAddress(recipientAddress)}
            </Text>
          </View>

          {/* Transaction Fee */}
          <View className="flex-row justify-between items-center mb-3">
            <Text className="text-white text-xs font-i_regular_400">
              Transaction Fee
            </Text>
            <Text className="text-white text-xs font-p_regular_400">
              {parseFloat(feeBreakdown.totalFee).toFixed(3)} ETN
            </Text>
          </View>

          {/* Status */}
          <View className="flex-row justify-between items-center mb-3">
            <Text className="text-white text-xs font-i_regular_400">
              Status
            </Text>
            <View className="flex-row items-center">
              {isLoadingDetails ? (
                <Text className="text-yellow-400 text-xs font-p_regular_400">
                  Confirming...
                </Text>
              ) : (
                <Text
                  className="text-xs font-p_regular_400 "
                  style={{
                    color:
                      transactionDetails?.status === "Confirmed"
                        ? "#34C759"
                        : transactionDetails?.status === "Failed"
                          ? "#F21B1B"
                          : "#facc15",
                  }}
                >
                  {transactionDetails?.status || "Confirming"}
                </Text>
              )}
            </View>
          </View>

          {/* Network */}
          <View className="flex-row justify-between items-center mb-3">
            <Text className="text-white text-xs font-i_regular_400">
              Network
            </Text>
            <Text className="text-white text-xs font-p_regular_400">
              ETN-SC Network
            </Text>
          </View>

          {/* Date & Time - fetched from blockchain */}
          <View className="flex-row justify-between items-center mb-3">
            <Text className="text-white text-xs font-i_regular_400">
              Date & Time
            </Text>
            <Text className="text-white text-xs font-p_regular_400">
              {isLoadingDetails
                ? "Loading..."
                : transactionDetails?.timestamp || "Processing..."}
            </Text>
          </View>

          {/* Transaction ID */}
          {txHash && (
            <View className="flex-row justify-between items-center">
              <Text className="text-white text-xs font-i_regular_400">
                Transaction ID:
              </Text>
              <View className="flex-row items-center">
                <Text className="text-white text-xs font-p_regular_400 mr-2">
                  {txHash.slice(0, 6)}...{txHash.slice(-4)}
                </Text>
                <TouchableOpacity onPress={handleCopyTxHash}>
                  <Text className="text-xs" style={{ color: "#34C759" }}>
                    {" "}
                    Copy
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </View>

      {/* Action Buttons - Outside screenshot area */}
      <View className="mb-6">
        {/* View on Explorer and Share Buttons Row */}
        <View className="flex-row mb-4 gap-4 justify-center">
          {txHash && (
            <LinearGradient
              colors={["#5CC6FF", "#EFEDCE"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={{ borderRadius: 10, padding: 0.5, width: "50%" }}
            >
              <TouchableOpacity
                onPress={onViewExplorer}
                className="w-[40%] bg-transparent flex-row items-center justify-center py-3 rounded-xl"
                style={{
                  backgroundColor: "#0F214D",
                  opacity: 1,
                }}
              >
                <Ionicons name="open-outline" size={20} color="white" />

                <Text className="text-white text-xs font-b_medium_500 ml-3">
                  View on Explorer
                </Text>
              </TouchableOpacity>
            </LinearGradient>
          )}

          <LinearGradient
            colors={["#EFEDCE", "#5CC6FF"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={{ borderRadius: 10, padding: 0.5, width: "46%" }}
          >
            <TouchableOpacity
              onPress={handleShare}
              disabled={isCapturingScreenshot}
              className="w-[40%] bg-transparent flex-row items-center justify-center py-3 px-6 rounded-xl"
              style={{
                backgroundColor: "#0F214D",
                opacity: isCapturingScreenshot ? 0.7 : 1,
              }}
            >
              <AntDesign name="sharealt" size={20} color="white" />
              <Text className="text-white text-xs font-b_medium_500 ml-3">
                {isCapturingScreenshot ? "Sharing..." : "Share"}
              </Text>
            </TouchableOpacity>
          </LinearGradient>
        </View>

        {/* Done Button */}
        <GradientButton
          onPress={onBack}
          colors={["#EFEDCE", "#5CC6FF"]}
          style={{ width: "100%", marginBottom: 16 }}
        >
          <Text className="text-blue-200 font-b_semibold_600">Done</Text>
        </GradientButton>
      </View>
    </View>
  );
};

export default SuccessScreen;