import { useState } from 'react';
import { parseUnits, encodeFunctionData, Address, formatUnits } from "viem";
import { FeeBreakdown, Token, TransferResult } from "@/types/interfaces";
import ERC20ABI from "@/constants/ERC20ABI.json";

// Enhanced gas limits with better buffer calculations
const NATIVE_TRANSFER_GAS_LIMIT = 25000; // 21000 + buffer
const ERC20_TRANSFER_GAS_LIMIT = 80000;  // ~65000 + buffer
const SERVICE_FEE_GAS_LIMIT = 25000; // Additional gas for service fee transaction

// Platform fee address from environment
const PLATFORM_FEE_ADDRESS = process.env.EXPO_PUBLIC_PLATFORM_FEE_ADDRESS;

// Service fee configuration
const NATIVE_SERVICE_FEE = {
  flatFee: "0.001",      // 0.001 ETN (<$0.001)
  percentageFee: 0,      // 0% - keep native transfers simple
  minFee: "0.001",
  maxFee: "0.005"        // Cap at 0.005 ETN
};

const ERC20_SERVICE_FEE = {
  flatFee: "0.002",      // 0.002 ETN (<$0.002)
  percentageFee: 0.05,   // 0.05% (half a percent)
  minFee: "0.002",
  maxFee: "0.02"         // Cap at 0.02 ETN
};



export const useTokenTransfer = () => {
  const [isSending, setIsSending] = useState(false);
  const [txHash, setTxHash] = useState<string | null>(null);
  const [serviceFeeHash, setServiceFeeHash] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Calculate service fee based on token type and amount
  const calculateServiceFee = (selectedToken: Token, amount: string): string => {
    const amountBigInt = parseUnits(amount, selectedToken.decimals);
    
    if (selectedToken.symbol === "ETN") {
      // Native ETN: flat fee only
      const flatFee = parseUnits(NATIVE_SERVICE_FEE.flatFee, selectedToken.decimals);
      const minFee = parseUnits(NATIVE_SERVICE_FEE.minFee, selectedToken.decimals);
      const maxFee = parseUnits(NATIVE_SERVICE_FEE.maxFee, selectedToken.decimals);
      
      return formatUnits(
        flatFee < minFee ? minFee : (flatFee > maxFee ? maxFee : flatFee),
        selectedToken.decimals
      );
    } else {
      // ERC20: flat fee + percentage
      const flatFee = parseUnits(ERC20_SERVICE_FEE.flatFee, 18); // ETN decimals
      const percentageFee = amountBigInt * BigInt(Math.round(ERC20_SERVICE_FEE.percentageFee * 100)) / BigInt(10000);
      const totalFee = flatFee + percentageFee;
      
      const minFee = parseUnits(ERC20_SERVICE_FEE.minFee, 18);
      const maxFee = parseUnits(ERC20_SERVICE_FEE.maxFee, 18);
      
      const finalFee = totalFee < minFee ? minFee : (totalFee > maxFee ? maxFee : totalFee);
      return formatUnits(finalFee, 18);
    }
  };

  // Calculate fee breakdown for display
  const getFeeBreakdown = (selectedToken: Token, amount: string, gasEstimate: string): FeeBreakdown => {
    const serviceFee = calculateServiceFee(selectedToken, amount);
    const networkFee = gasEstimate || "0.0003"; // Default estimate
    
    const serviceFeeNum = parseFloat(serviceFee);
    const networkFeeNum = parseFloat(networkFee);
    // Add gas cost for service fee transaction
    const serviceFeeGasCost = 0.0003; // Approximate gas cost for service fee tx
    const totalFee = (serviceFeeNum + networkFeeNum + serviceFeeGasCost).toFixed(6);

    return {
      networkFee,
      serviceFee,
      totalFee,
      platformAddress: PLATFORM_FEE_ADDRESS || "Platform wallet"
    };
  };

  // Enhanced transaction validation
  const validateTransaction = (
    wallet: any,
    selectedToken: Token,
    recipientAddress: string,
    amount: string,
    userBalance?: string
  ): { isValid: boolean; error?: string } => {
    if (!selectedToken || !recipientAddress || !amount || !wallet) {
      return { isValid: false, error: "Missing required fields" };
    }

    // Validate amount is positive
    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      return { isValid: false, error: "Invalid amount" };
    }

    // Validate sufficient balance if provided
    if (userBalance) {
      const balanceNum = parseFloat(userBalance);
      const serviceFee = parseFloat(calculateServiceFee(selectedToken, amount));
      const totalNeeded = selectedToken.symbol === "ETN" ? amountNum + serviceFee : amountNum;
      
      if (totalNeeded > balanceNum) {
        return { isValid: false, error: "Insufficient balance including service fee" };
      }
    }

    // Validate recipient address format
    if (!/^0x[a-fA-F0-9]{40}$/.test(recipientAddress)) {
      return { isValid: false, error: "Invalid recipient address format" };
    }

    return { isValid: true };
  };

  const sendTransaction = async (
    wallet: any,
    selectedToken: Token,
    recipientAddress: string,
    amount: string,
    gasEstimate: string,
    userBalance?: string
  ): Promise<TransferResult> => {
    // Validate transaction inputs
    const validation = validateTransaction(wallet, selectedToken, recipientAddress, amount, userBalance);
    if (!validation.isValid) {
      setError(validation.error || "Validation failed");
      return { success: false, error: validation.error };
    }

    if (!PLATFORM_FEE_ADDRESS) {
      setError("Platform fee address not configured");
      return { success: false, error: "Platform configuration error" };
    }

    setIsSending(true);
    setError(null);

    try {
      const provider = await wallet.getProvider();
      const accounts = await provider.request({
        method: 'eth_requestAccounts',
      });

      if (!accounts || accounts.length === 0) {
        throw new Error("No wallet accounts available");
      }

      const fromAddress = accounts[0];
      let txHash: string;
      let serviceFeeHash: string | undefined;

      // Calculate service fee
      const serviceFee = calculateServiceFee(selectedToken, amount);
      const serviceFeeWei = parseUnits(serviceFee, 18); // Service fee always paid in ETN

      // Step 1: Send service fee to platform address (always in ETN)
      if (parseFloat(serviceFee) > 0) {
        serviceFeeHash = await provider.request({
          method: 'eth_sendTransaction',
          params: [{
            from: fromAddress,
            to: PLATFORM_FEE_ADDRESS,
            value: `0x${serviceFeeWei.toString(16)}`,
            gas: `0x${SERVICE_FEE_GAS_LIMIT.toString(16)}`,
          }],
        });
        setServiceFeeHash(serviceFeeHash?? null);
      }

      // Step 2: Send the actual token transfer
      if (selectedToken.symbol === "ETN") {
        // For native ETN transfers
        const amountWei = parseUnits(amount, selectedToken.decimals);
        
        txHash = await provider.request({
          method: 'eth_sendTransaction',
          params: [{
            from: fromAddress,
            to: recipientAddress,
            value: `0x${amountWei.toString(16)}`,
            gas: `0x${NATIVE_TRANSFER_GAS_LIMIT.toString(16)}`,
          }],
        });
      } else {
        // For ERC20 token transfers
        if (!selectedToken.address) {
          throw new Error("Token address is required for ERC20 transfers");
        }

        const amountWei = parseUnits(amount, selectedToken.decimals);
        const data = encodeFunctionData({
          abi: ERC20ABI,
          functionName: 'transfer',
          args: [recipientAddress as Address, amountWei],
        });

        txHash = await provider.request({
          method: 'eth_sendTransaction',
          params: [{
            from: fromAddress,
            to: selectedToken.address as Address,
            data,
            gas: `0x${ERC20_TRANSFER_GAS_LIMIT.toString(16)}`,
          }],
        });
      }

      setTxHash(txHash);
      return { success: true, txHash, serviceFeeHash };
      
    } catch (err: any) {
      console.error("Transaction error:", err);
      
      // Enhanced error handling with more specific messages
      let errorMessage = "Transaction failed";
      
      if (err.code === 4001 || err.message?.includes('user rejected')) {
        errorMessage = "Transaction was cancelled by user";
      } else if (err.message?.includes('insufficient funds')) {
        errorMessage = "Insufficient funds to complete the transaction including service fee";
      } else if (err.message?.includes('intrinsic gas too low')) {
        errorMessage = "Gas limit too low. Please try again";
      } else if (err.message?.includes('gas required exceeds allowance')) {
        errorMessage = "Gas limit exceeded. Transaction too complex";
      } else if (err.message?.includes('nonce too low')) {
        errorMessage = "Transaction nonce error. Please try again";
      } else if (err.message?.includes('replacement transaction underpriced')) {
        errorMessage = "Transaction replacement failed. Please wait and try again";
      } else if (err.message?.includes('network error')) {
        errorMessage = "Network error. Please check your connection";
      } else if (err.message) {
        errorMessage = err.message;
      }
      
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setIsSending(false);
    }
  };

  // Enhanced reset function
  const resetTransfer = () => {
    setTxHash(null);
    setServiceFeeHash(null);
    setError(null);
    setIsSending(false);
  };

  // Utility function to check if transaction can proceed
  const canProceed = (
    selectedToken: Token | null,
    recipientAddress: string,
    amount: string,
    userBalance?: string
  ): boolean => {
    if (!selectedToken || !recipientAddress || !amount) {
      return false;
    }

    const validation = validateTransaction(
      { getProvider: () => Promise.resolve({}) }, // Mock wallet for validation
      selectedToken,
      recipientAddress,
      amount,
      userBalance
    );

    return validation.isValid;
  };

  return {
    isSending,
    txHash,
    serviceFeeHash,
    error,
    sendTransaction,
    resetTransfer,
    calculateServiceFee,
    getFeeBreakdown,
    canProceed,
    validateTransaction,
  };
};