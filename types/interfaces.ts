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

