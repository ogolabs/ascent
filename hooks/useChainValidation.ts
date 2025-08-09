import { useState, useEffect } from 'react';
import { ELECTRONEUM_CHAIN_ID } from "@/constants/blockchain";
import { getCurrentChainId, switchToElectroneumChain } from "@/utils/walletUtils";

export const useChainValidation = (wallet: any, visible: boolean) => {
  const [currentChainId, setCurrentChainId] = useState<string | null>(null);
  const [isCorrectChain, setIsCorrectChain] = useState(false);

  useEffect(() => {
    const checkAndSwitchChain = async () => {
      if (!wallet || !visible) return;
      
      try {
        const chainId = await getCurrentChainId(wallet);
        setCurrentChainId(chainId);
        
        const correctChain = chainId === `0x${ELECTRONEUM_CHAIN_ID.toString(16)}`;
        setIsCorrectChain(correctChain);

        if (!correctChain) {
          const switched = await switchToElectroneumChain(wallet);
          if (switched) {
            const newChainId = await getCurrentChainId(wallet);
            setCurrentChainId(newChainId);
            setIsCorrectChain(true);
          }
        }
      } catch (error) {
        console.error("Chain validation error:", error);
        setIsCorrectChain(false);
      }
    };

    checkAndSwitchChain();
  }, [visible, wallet]);

  return { currentChainId, isCorrectChain };
};