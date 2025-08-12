export interface Token {
  symbol: string;
  name: string;
  decimals: number;
  address?: `0x${string}` | null;
  icon: any;
  balance?: string;
  usdAmount?: number;
  value: string;
  amount: string; 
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

export interface CoinMarketCapResponse {
    data: {
      [symbol: string]: Array<{
        id: number;
        name: string;
        symbol: string;
        quote: {
          USD: {
            price: number;
            // other USD quote fields
          };
        };
      }>;
    };
    status: {
      timestamp: string;
      error_code: number;
      error_message: string;
      elapsed: number;
      credit_count: number;
      notice: string | null;
    };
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
export interface Token {
  symbol: string;
  name: string;
  icon: any;
  address?: `0x${string}` | null;
  decimals: number;
  balance?: string;
  value: string;
  usdAmount?: number;
}

export interface WalletAccount {
  type: string;
  address: string;
}

export interface SuccessScreenProps {
  amount: string;
  selectedToken: Token;
  recipientAddress: string;
  txHash: string;
  onBack: () => void;
  onClose: () => void;
  onViewExplorer: () => void;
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
  amount: string;
  gasEstimate: string;
  isEstimating: boolean;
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

export interface FeeBreakdown {
  networkFee: string;
  serviceFee: string;
  totalFee: string;
  platformAddress: string;
}

export interface SendTokenFormProps {
  selectedToken: Token | null;
  recipientAddress: string;
  setRecipientAddress: (address: string) => void;
  amount: string;
  setAmount: (amount: string) => void;
  gasEstimate: string;
  onTokenSelectorPress: () => void;
  onPreview: () => void;
  onClose: () => void;
  error: string | null;
  isLoading: boolean;
}