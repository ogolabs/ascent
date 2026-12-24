import { ELECTRONEUM_CHAIN_ID } from "@/constants/blockchain";

export const switchToElectroneumChain = async (wallet: any): Promise<boolean> => {
  try {
    const provider = await wallet.getProvider();
    await provider.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: `0x${ELECTRONEUM_CHAIN_ID.toString(16)}` }],
    });
    return true;
  } catch (error) {
    console.error("Error switching chain:", error);
    return false;
  }
};

export const getCurrentChainId = async (wallet: any): Promise<string | null> => {
  try {
    const provider = await wallet.getProvider();
    return await provider.request({ method: 'eth_chainId' });
  } catch (error) {
    console.error("Error getting chain ID:", error);
    return null;
  }
};

export const formatAddress = (address: string): string => {
  return `${address.substring(0, 6)}...${address.substring(address.length - 4)}`;
};

export const validateAddress = (address: string): boolean => {
  return /^0x[a-fA-F0-9]{40}$/.test(address);
};

export const formatTokenAmount = (amount: string, decimals: number = 2): string => {
  const num = parseFloat(amount) || 0;
  return num.toFixed(decimals);
};