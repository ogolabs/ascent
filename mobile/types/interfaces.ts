import type { RecentRecipientItem } from "@/services/walletApi";

export interface Token {
  symbol: string;
  name: string;
  decimals: number;
  address?: `0x${string}` | null;
  icon: any;
  balance?: string;
  usdAmount?: number;
  value: string;
  amount?: string;
  isLegacy?: boolean;
  isHyperlane?: boolean;
  hyperlaneDomains?: string[];
}
export interface UseTokenBalancesOptions {
  enabled?: boolean;
  staleTime?: number;
  refetchInterval?: number;
}

export interface TokenListProps {
  tokens: Token[];
  onTokenPress: (token: Token) => void;
}

export interface TokenBalanceData {
  tokens: Token[];
  totalBalance: number;
}

export interface PriceOracleResponse {
  prices: Record<string, number>;
  updatedAt: string;
  source: "cache" | "coingecko" | "fallback";
}

export interface LogoutModalProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export interface SettingsRowProps {
  title: string;
  onPress?: () => void;
  rightComponent?: React.ReactNode;
  showArrow?: boolean;
}

export interface ToggleSwitchProps {
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
}

export interface SendTokensModalProps {
  visible: boolean;
  onClose: () => void;
  navigation: any;
  initialRecipientAddress?: string;
}

export interface WalletAccount {
  type: string;
  address: string;
}

export interface FeeBreakdown {
  networkFee: string;
  serviceFee: string;
  totalFee: string;
  platformAddress: string;
  isSponsoredGas: boolean;
  feeInclusive: boolean;
  isCapped: boolean;
  recipientReceives: string;
  totalUserDebit: string;
  feeBps: number;
}

export interface SuccessScreenProps {
  amount: string;
  selectedToken: Token;
  recipientAddress: string;
  recipientLabel?: string;
  txHash: string;
  serviceFeeHash?: string | null;
  feeBreakdown?: FeeBreakdown | null;
  onBack: () => void;
  onClose: () => void;
  onViewExplorer: () => void;
  walletAddress?: `0x${string}`;
}

export interface TokenSelectorProps {
  visible: boolean;
  onClose: () => void;
  tokens: Token[];
  onSelectToken: (token: Token) => void;
}

export interface TransactionPreviewProps {
  visible: boolean;
  selectedToken: Token;
  recipientAddress: string;
  recipientLabel?: string;
  amount: string;
  gasEstimate: string;
  isEstimating: boolean;
  feeInclusive: boolean;
  setFeeInclusive: (inclusive: boolean) => void;
  feeBreakdown: FeeBreakdown;
  onBack: () => void;
  onConfirm: () => void;
  isSending: boolean;
  error: string | null;
  walletAddress?: `0x${string}`;
}

export interface TransferResult {
  success: boolean;
  txHash?: string;
  serviceFeeHash?: string;
  error?: string;
}

export interface SendTokenFormProps {
  selectedToken: Token | null;
  recipientInput: string;
  setRecipientInput: (input: string) => void;
  resolvedRecipientAddress: string | null;
  resolvedRecipientLabel?: string;
  isResolvingRecipient: boolean;
  recentRecipients: RecentRecipientItem[];
  amount: string;
  setAmount: (amount: string) => void;
  gasEstimate: string;
  feeInclusive: boolean;
  onMaxPress: () => void;
  feeBps: number;
  onTokenSelectorPress: () => void;
  onPreview: () => void;
  onClose: () => void;
  error: string | null;
  isLoading: boolean;
}
