import React, { useEffect, useState } from "react";
import { Linking, Modal } from "react-native";
import { BlurView } from "expo-blur";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useAuth, useEmbeddedWallet } from "@/contexts/AuthContext";
import { SendTokensModalProps, Token } from "@/types/interfaces";
import { ELECTRONEUM_EXPLORER } from "@/constants/blockchain";
import { useGasEstimation } from "@/hooks/useGasEstimation";
import { useTokenBalances } from "@/hooks/useTokenBalances";
import { useTokenTransfer } from "@/hooks/useTokenTransfer";
import { fetchRecentContacts, resolveContact } from "@/services/walletApi";
import { computeMaxSendableInput } from "@/utils/feeCalculator";
import SuccessScreen from "./SuccessScreen";
import TransactionPreview from "./TransactionPreview";
import SendTokenForm from "./SendTokenForm";
import TokenSelector from "./TokenSelector";

interface ExtendedSendTokensModalProps extends SendTokensModalProps {
  initialRecipientAddress?: string;
}

const SendTokensModal: React.FC<ExtendedSendTokensModalProps> = ({
  visible,
  onClose,
  initialRecipientAddress = "",
}) => {
  const { user, getAccessToken } = useAuth();
  const { wallets } = useEmbeddedWallet();
  const wallet = wallets[0];

  const [selectedToken, setSelectedToken] = useState<Token | null>(null);
  const [showTokenSelector, setShowTokenSelector] = useState(false);
  const [recipientInput, setRecipientInput] = useState("");
  const [resolvedAddress, setResolvedAddress] = useState<string | null>(null);
  const [resolvedLabel, setResolvedLabel] = useState<string | undefined>(
    undefined
  );
  const [isResolvingRecipient, setIsResolvingRecipient] = useState(false);
  const [amount, setAmount] = useState("");
  const [feeInclusive, setFeeInclusive] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const walletAccount = user?.linked_accounts.find(
    (account) => account.type === "wallet"
  );
  const walletAddress = walletAccount?.address as `0x${string}` | undefined;

  const { data: tokenData, isLoading } = useTokenBalances(walletAddress);
  const { data: recentRecipients = [] } = useQuery({
    queryKey: ["recentContacts", walletAddress],
    enabled: visible && Boolean(walletAddress),
    staleTime: 60_000,
    queryFn: async () => fetchRecentContacts(await getAccessToken()),
  });

  // Prefer canonical USDC/USDT over ETN when opening send modal
  const defaultToken =
    tokenData?.tokens?.find((t) => t.isHyperlane) ??
    tokenData?.tokens?.[0] ??
    null;
  const effectiveSelectedToken = selectedToken ?? defaultToken;
  const effectiveRecipientInput =
    recipientInput || (visible ? initialRecipientAddress : "");

  useEffect(() => {
    const trimmed = effectiveRecipientInput.trim();
    if (!trimmed) {
      const t = setTimeout(() => {
        setResolvedAddress(null);
        setResolvedLabel(undefined);
        setIsResolvingRecipient(false);
      }, 0);
      return () => clearTimeout(t);
    }

    if (/^0x[a-fA-F0-9]{40}$/.test(trimmed)) {
      const t = setTimeout(() => {
        setResolvedAddress(trimmed.toLowerCase());
        setResolvedLabel(undefined);
        setIsResolvingRecipient(false);
      }, 0);
      return () => clearTimeout(t);
    }

    let cancelled = false;
    const timer = setTimeout(() => {
      void (async () => {
        setIsResolvingRecipient(true);
        try {
          const token = await getAccessToken();
          const result = await resolveContact(token, trimmed);
          if (cancelled) return;
          if (result.found && result.walletAddress) {
            setResolvedAddress(result.walletAddress);
            setResolvedLabel(
              result.handle ? `@${result.handle}` : result.name
            );
          } else {
            setResolvedAddress(null);
            setResolvedLabel(undefined);
          }
        } catch {
          if (!cancelled) {
            setResolvedAddress(null);
            setResolvedLabel(undefined);
          }
        } finally {
          if (!cancelled) {
            setIsResolvingRecipient(false);
          }
        }
      })();
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [effectiveRecipientInput, getAccessToken]);

  const { gasEstimate, isEstimating } = useGasEstimation(
    wallet,
    effectiveSelectedToken,
    resolvedAddress ?? "",
    amount,
    walletAddress
  );

  const {
    feeConfig,
    isSending,
    txHash,
    serviceFeeHash,
    lastFeeBreakdown,
    error,
    sendTransaction,
    resetTransfer,
    getFeeBreakdown,
  } = useTokenTransfer();

  const liveFeeBreakdown = getFeeBreakdown(
    effectiveSelectedToken,
    amount,
    gasEstimate,
    feeInclusive
  );

  const handleClose = () => {
    setSelectedToken(null);
    setRecipientInput("");
    setResolvedAddress(null);
    setResolvedLabel(undefined);
    setAmount("");
    setFeeInclusive(false);
    setShowTokenSelector(false);
    setShowPreview(false);
    resetTransfer();
    onClose();
  };

  const handleMaxPress = () => {
    if (!effectiveSelectedToken) return;
    const maxInput = computeMaxSendableInput(effectiveSelectedToken.balance);
    setAmount(maxInput);
    if (effectiveSelectedToken.symbol !== "ETN") {
      setFeeInclusive(true);
    }
  };

  const handlePreviewTransaction = () => {
    if (!effectiveSelectedToken || !resolvedAddress || !amount) {
      return;
    }
    setShowPreview(true);
  };

  const handleConfirmTransaction = async () => {
    if (!effectiveSelectedToken || !resolvedAddress) return;

    const userBalance = tokenData?.tokens.find((t) =>
      effectiveSelectedToken.symbol === "ETN"
        ? t.symbol === "ETN"
        : t.address === effectiveSelectedToken.address
    )?.balance;

    const result = await sendTransaction(
      wallet,
      effectiveSelectedToken,
      resolvedAddress,
      amount,
      gasEstimate,
      userBalance,
      feeInclusive
    );

    if (!result.success) {
      setShowPreview(true);
    } else {
      setShowPreview(false);
    }
  };

  const handleViewOnExplorer = () => {
    if (txHash) {
      void Linking.openURL(`${ELECTRONEUM_EXPLORER}${txHash}`);
    }
  };

  const handleGoBack = () => {
    const tokenSymbol = effectiveSelectedToken?.symbol;
    handleClose();
    if (tokenSymbol === "ETN") {
      router.push("/(wallet)/native-token-transactions");
    } else {
      router.push("/(wallet)/token-transactions");
    }
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={handleClose}
    >
      <BlurView
        intensity={100}
        tint="dark"
        style={{ flex: 1, justifyContent: "flex-end" }}
      >
        {txHash && effectiveSelectedToken && resolvedAddress ? (
          <SuccessScreen
            amount={amount}
            selectedToken={effectiveSelectedToken}
            recipientAddress={resolvedAddress}
            recipientLabel={resolvedLabel}
            txHash={txHash}
            serviceFeeHash={serviceFeeHash}
            feeBreakdown={lastFeeBreakdown ?? liveFeeBreakdown}
            onBack={handleGoBack}
            onClose={handleClose}
            onViewExplorer={handleViewOnExplorer}
            walletAddress={walletAddress}
          />
        ) : (
          <SendTokenForm
            selectedToken={effectiveSelectedToken}
            recipientInput={effectiveRecipientInput}
            setRecipientInput={setRecipientInput}
            resolvedRecipientAddress={resolvedAddress}
            resolvedRecipientLabel={resolvedLabel}
            isResolvingRecipient={isResolvingRecipient}
            recentRecipients={recentRecipients}
            amount={amount}
            setAmount={setAmount}
            gasEstimate={gasEstimate}
            feeInclusive={feeInclusive}
            onMaxPress={handleMaxPress}
            feeBps={feeConfig.feeBps}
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
          onSelectToken={(token) => {
            setSelectedToken(token);
            setFeeInclusive(false);
          }}
        />

        {effectiveSelectedToken && resolvedAddress ? (
          <TransactionPreview
            visible={showPreview}
            selectedToken={effectiveSelectedToken}
            recipientAddress={resolvedAddress}
            recipientLabel={resolvedLabel}
            amount={amount}
            gasEstimate={gasEstimate}
            isEstimating={isEstimating}
            feeInclusive={feeInclusive}
            setFeeInclusive={setFeeInclusive}
            feeBreakdown={liveFeeBreakdown}
            onBack={() => setShowPreview(false)}
            onConfirm={() => void handleConfirmTransaction()}
            isSending={isSending}
            error={error}
            walletAddress={walletAddress}
          />
        ) : null}
      </BlurView>
    </Modal>
  );
};

export default SendTokensModal;
