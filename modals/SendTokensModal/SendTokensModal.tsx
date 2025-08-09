import React, { useState, useEffect } from "react";
import {
  Modal,
  View,
  Linking,
} from "react-native";
import { BlurView } from 'expo-blur';
import { usePrivy } from "@privy-io/expo";
import { useEmbeddedEthereumWallet } from '@privy-io/expo';
import { useTheme } from "@/contexts/ThemeContext";
import { SendTokensModalProps, Token, WalletAccount } from "@/types/interfaces";
import { validateAddress } from "@/utils/walletUtils";
import { ELECTRONEUM_EXPLORER } from "@/constants/blockchain";
import SuccessScreen from "./SuccessScreen";
import TransactionPreview from "./TransactionPreview";
import SendTokenForm from "./SendTokenForm";
import TokenSelector from "./TokenSelector";
import { useChainValidation } from "@/hooks/useChainValidation";  
import { useGasEstimation } from "@/hooks/useGasEstimation";
import { useTokenBalances } from "@/hooks/useTokenBalances";
import { useTokenTransfer } from "@/hooks/useTokenTransfer";
import { router } from "expo-router";

const SendTokensModal: React.FC<SendTokensModalProps> = ({
  visible,
  onClose,
  navigation,
}) => {
  const { lightMode } = useTheme();
  const { user } = usePrivy();
  const { wallets } = useEmbeddedEthereumWallet();
  const wallet = wallets[0];

  // State management
  const [selectedToken, setSelectedToken] = useState<Token | null>(null);
  const [showTokenSelector, setShowTokenSelector] = useState(false);
  const [recipientAddress, setRecipientAddress] = useState("");
  const [amount, setAmount] = useState("");
  const [showPreview, setShowPreview] = useState(false);

  // Get wallet address
  const walletAccount = user?.linked_accounts.find(
    (account) => account.type === "wallet"
  ) as WalletAccount | undefined;
  const walletAddress = walletAccount?.address as `0x${string}` | undefined;

  // Custom hooks
  const { data: tokenData, isLoading } = useTokenBalances(walletAddress, visible);
  const { gasEstimate, isEstimating } = useGasEstimation(
    wallet, selectedToken, recipientAddress, amount, walletAddress
  );
  const { 
    isSending, 
    txHash, 
    serviceFeeHash, 
    error, 
    sendTransaction, 
    resetTransfer,
    getFeeBreakdown
  } = useTokenTransfer();
  const { isCorrectChain } = useChainValidation(wallet, visible);

  // Validate platform fee address on mount
  useEffect(() => {
    if (visible && !process.env.EXPO_PUBLIC_PLATFORM_FEE_ADDRESS) {
      console.warn('EXPO_PUBLIC_PLATFORM_FEE_ADDRESS not configured');
    }
  }, [visible]);

  // Set default token when data loads
  useEffect(() => {
    if (!selectedToken && tokenData?.tokens && tokenData.tokens.length > 0) {
      setSelectedToken(tokenData.tokens[0]);
    }
  }, [tokenData, selectedToken]);

  const handleClose = () => {
    setSelectedToken(null);
    setRecipientAddress("");
    setAmount("");
    setShowTokenSelector(false);
    setShowPreview(false);
    resetTransfer();
    onClose();
  };

  const handlePreviewTransaction = () => {
    if (!selectedToken || !recipientAddress || !amount) {
      return;
    }

    if (!validateAddress(recipientAddress)) {
      return;
    }

    // Check if platform fee address is configured
    if (!process.env.EXPO_PUBLIC_PLATFORM_FEE_ADDRESS) {
      console.error("Platform fee address not configured");
      return;
    }

    setShowPreview(true);
  };

  const handleConfirmTransaction = async () => {
    if (!selectedToken) return;
    
    // Get user balance for validation
    const userBalance = tokenData?.tokens.find(t => 
      selectedToken.symbol === "ETN" 
        ? t.symbol === "ETN"
        : t.address === selectedToken.address
    )?.balance;
    
    const result = await sendTransaction(
      wallet,
      selectedToken,
      recipientAddress,
      amount,
      gasEstimate,
      userBalance
    );

    // Stay in preview mode if transaction failed
    if (!result.success) {
      setShowPreview(true);
    }
    // If successful, the txHash state will be set and UI will show success screen
  };

  const handleViewOnExplorer = () => {
    if (txHash) {
      Linking.openURL(`${ELECTRONEUM_EXPLORER}${txHash}`);
    }
  };

  const handleViewServiceFeeOnExplorer = () => {
    if (serviceFeeHash) {
      Linking.openURL(`${ELECTRONEUM_EXPLORER}${serviceFeeHash}`);
    }
  };

  // In SendTokensModal
  const handleGoBack = () => {
    // Reset all state
    setSelectedToken(null);
    setRecipientAddress("");
    setAmount("");
    setShowTokenSelector(false);
    setShowPreview(false);
    resetTransfer();
    
    router.push("/(wallet)/native-token-transactions");
    
    // Also close the modal
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={handleClose}
    >
      {/* Blur Background */}
      <BlurView 
        intensity={100} 
        tint="dark"
        style={{ flex: 1, justifyContent: 'flex-end' }}
      >
          {txHash ? (
            <SuccessScreen
              amount={amount}
              selectedToken={selectedToken!}
              recipientAddress={recipientAddress}
              txHash={txHash}
              onBack={handleGoBack}
              onClose={handleClose}
              onViewExplorer={handleViewOnExplorer}
              lightMode={lightMode}
            />
          ) : showPreview ? (
            <TransactionPreview
              selectedToken={selectedToken!}
              recipientAddress={recipientAddress}
              amount={amount}
              gasEstimate={gasEstimate}
              isEstimating={isEstimating}
              onBack={() => setShowPreview(false)}
              onConfirm={handleConfirmTransaction}
              isSending={isSending}
              error={error}
              lightMode={lightMode}
            />
          ) : (
            <SendTokenForm
              selectedToken={selectedToken}
              recipientAddress={recipientAddress}
              setRecipientAddress={setRecipientAddress}
              amount={amount}
              setAmount={setAmount}
              gasEstimate={gasEstimate}
              onTokenSelectorPress={() => setShowTokenSelector(true)}
              onPreview={handlePreviewTransaction}
              onClose={handleClose}
              error={error}
              lightMode={lightMode}
              isLoading={isLoading}
            />
          )}

          <TokenSelector
            visible={showTokenSelector}
            onClose={() => setShowTokenSelector(false)}
            tokens={tokenData?.tokens || []}
            onSelectToken={setSelectedToken}
            lightMode={lightMode}
          />
        </BlurView>
    </Modal>
  );
};

export default SendTokensModal;