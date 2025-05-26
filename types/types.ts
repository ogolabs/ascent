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
  name: "home" | "earn" | "dapps" | "settings";
  title: string;
  icon: (color: string) => React.ReactNode;
};
