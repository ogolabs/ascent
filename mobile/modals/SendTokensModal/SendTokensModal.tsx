import React, { useState, useEffect } from "react";
import {
  Modal,
  Linking,
} from "react-native";
import { BlurView } from 'expo-blur';
import { useAuth, useEmbeddedWallet } from "@/contexts/AuthContext";
import { SendTokensModalProps, Token, WalletAccount } from "@/types/interfaces";
import { validateAddress } from "@/utils/walletUtils";
import { ELECTRONEUM_EXPLORER } from "@/constants/blockchain";
import SuccessScreen from "./SuccessScreen";
import TransactionPreview from "./TransactionPreview";
import SendTokenForm from "./SendTokenForm";
import TokenSelector from "./TokenSelector";
import { useGasEstimation } from "@/hooks/useGasEstimation";
import { useTokenBalances } from "@/hooks/useTokenBalances";
import { useTokenTransfer } from "@/hooks/useTokenTransfer";
import { router } from "expo-router";

interface ExtendedSendTokensModalProps extends SendTokensModalProps {
  initialRecipientAddress?: string;
}

const SendTokensModal: React.FC<ExtendedSendTokensModalProps> = ({
  visible,
  onClose,
  navigation,
  initialRecipientAddress = "",
}) => {
  const { user } = useAuth();
  const { wallets } = useEmbeddedWallet();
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
  const { data: tokenData, isLoading } = useTokenBalances(walletAddress);

  // Derived values avoid cascading setState inside effects
  const effectiveSelectedToken = selectedToken ?? tokenData?.tokens?.[0] ?? null;
  const effectiveRecipientAddress =
    recipientAddress || (visible ? initialRecipientAddress : "");

  const { gasEstimate, isEstimating } = useGasEstimation(
    wallet,
    effectiveSelectedToken,
    effectiveRecipientAddress,
    amount,
    walletAddress
  );
  const {
    isSending,
    txHash,
    error,
    sendTransaction,
    resetTransfer,
  } = useTokenTransfer();

  // Validate platform fee address on mount
  useEffect(() => {
    if (visible && !process.env.EXPO_PUBLIC_PLATFORM_FEE_ADDRESS) {
      console.warn('EXPO_PUBLIC_PLATFORM_FEE_ADDRESS not configured');
    }
  }, [visible]);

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
    if (!effectiveSelectedToken || !effectiveRecipientAddress || !amount) {
      return;
    }

    if (!validateAddress(effectiveRecipientAddress)) {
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
    if (!effectiveSelectedToken) return;

    // Get user balance for validation
    const userBalance = tokenData?.tokens.find(t => 
      effectiveSelectedToken.symbol === "ETN" 
        ? t.symbol === "ETN"
        : t.address === effectiveSelectedToken.address
    )?.balance;

    const result = await sendTransaction(
      wallet,
      effectiveSelectedToken,
      effectiveRecipientAddress,
      amount,
      gasEstimate,
      userBalance
    );

    // Stay in preview mode if transaction failed
    if (!result.success) {
      setShowPreview(true);
    } else {
      setShowPreview(false);
    }
    // If successful, the txHash state will be set and UI will show success screen
  };

  const handleViewOnExplorer = () => {
    if (txHash) {
      Linking.openURL(`${ELECTRONEUM_EXPLORER}${txHash}`);
    }
  };

  // Updated handleGoBack with conditional routing
  const handleGoBack = () => {
    // Reset all state
    setSelectedToken(null);
    setRecipientAddress("");
    setAmount("");
    setShowTokenSelector(false);
    setShowPreview(false);
    resetTransfer();

    // Route based on token type
    if (effectiveSelectedToken?.symbol === "ETN") {
      router.push("/(wallet)/native-token-transactions");
    } else {
      // For ERC20 stablecoins and other tokens
      router.push("/(wallet)/token-transactions");
    }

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
            selectedToken={effectiveSelectedToken!}
            recipientAddress={effectiveRecipientAddress}
            txHash={txHash}
            onBack={handleGoBack}
            onClose={handleClose}
            onViewExplorer={handleViewOnExplorer}
            walletAddress={walletAddress}
          />
        ) : (
          <SendTokenForm
            selectedToken={effectiveSelectedToken}
            recipientAddress={effectiveRecipientAddress}
            setRecipientAddress={setRecipientAddress}
            amount={amount}
            setAmount={setAmount}
            gasEstimate={gasEstimate}
            onTokenSelectorPress={() => setShowTokenSelector(true)}
            onPreview={handlePreviewTransaction}
            onClose={handleClose}
            error={error}
            isLoading={isLoading}
          />
        )}

        <TokenSelector
          visible={showTokenSelector}
          onClose={() => setShowTokenSelector(false)}
          tokens={tokenData?.tokens || []}
          onSelectToken={setSelectedToken}
        />

        <TransactionPreview
          visible={showPreview}
          selectedToken={effectiveSelectedToken!}
          recipientAddress={effectiveRecipientAddress}
          amount={amount}
          gasEstimate={gasEstimate}
          isEstimating={isEstimating}
          onBack={() => setShowPreview(false)}
          onConfirm={handleConfirmTransaction}
          isSending={isSending}
          error={error}
          walletAddress={walletAddress}
        />
      </BlurView>
    </Modal>
  );
};

export default SendTokensModal;