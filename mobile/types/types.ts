import { Token } from "./interfaces";

export type WalletAccount = {
  type: "wallet";
  address: string;
  verified_at: number;
  first_verified_at: number | null;
  latest_verified_at: number | null;
  chain_type: "ethereum" | "solana";
  wallet_client: string;
  chain_id?: string;
  wallet_client_type?: string;
  connector_type?: string;
  delegated?: boolean;
  id?: string | null;
  imported?: boolean;
  recovery_method?: string;
  wallet_index?: number;
};

export type TabConfig = {
  name: "ai" | "dapps" | "settings" | "home" | "earn";
  title: string;
  icon: (color: string, focused?: boolean) => React.ReactNode;
};

// Token balance data response type
export interface TokenBalanceData {
  tokens: Token[];
  totalBalance: number; // Total portfolio value in USD
}

// Additional utility types that might be useful

// For token details/configuration (before balance data is fetched)
export interface TokenConfig {
  symbol: string;
  name: string;
  decimals: number;
  icon: any;
  address?: `0x${string}`;
}

// For individual token price data from CoinMarketCap
export interface TokenPriceData {
  symbol: string;
  price: number;
  priceChange24h?: number;
  marketCap?: number;
}

