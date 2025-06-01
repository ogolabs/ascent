import React, { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated from "react-native-reanimated";
import { WalletAccount } from "@/types/types";
import { truncateWalletAddress } from "@/utils/utils";
import { useEmbeddedEthereumWallet, usePrivy } from "@privy-io/expo";
import { useTheme } from "@/contexts/ThemeContext";

export default function Earn() {
  const { user } = usePrivy();
  const { lightMode } = useTheme();

  // user's embedded wallet
const {wallets} = useEmbeddedEthereumWallet();
// Main user properties
const userId = user?.id;
const userCreatedAt = user?.created_at;
const hasAcceptedTerms = user?.has_accepted_terms;
const isGuest = user?.is_guest;
const mfaMethods = user?.mfa_methods;

// Google OAuth Account Data
const googleAccount = user?.linked_accounts.find(
  (account) => account.type === "google_oauth"
);
const googleEmail = googleAccount?.email;
const googleName = googleAccount?.name;
const googleFirstName = googleName ? googleName.split(" ")[0] : null;
const googleSubject = googleAccount?.subject;
const googleType = googleAccount?.type;
const googleVerifiedAt = googleAccount?.verified_at;
const googleFirstVerifiedAt = googleAccount?.first_verified_at;
const googleLatestVerifiedAt = googleAccount?.latest_verified_at;

// Wallet Account Data
const walletAccount = user?.linked_accounts.find(
  (account) => account.type === "wallet"
) as WalletAccount | undefined;
const walletAddress = walletAccount?.address;
const shortenAddress = truncateWalletAddress(walletAddress as string);
const walletChainId = walletAccount?.chain_id;
const walletChainType = walletAccount?.chain_type;
const walletConnectorType = walletAccount?.connector_type;
const walletDelegated = walletAccount?.delegated;
const walletId = walletAccount?.id;
const walletImported = walletAccount?.imported;
const walletRecoveryMethod = walletAccount?.recovery_method;
const walletType = walletAccount?.type;
const walletVerifiedAt = walletAccount?.verified_at;
const walletFirstVerifiedAt = walletAccount?.first_verified_at;
const walletLatestVerifiedAt = walletAccount?.latest_verified_at;
const walletClient = walletAccount?.wallet_client;
const walletClientType = walletAccount?.wallet_client_type;
const walletIndex = walletAccount?.wallet_index;

// Arrays for easier access
const linkedAccounts = user?.linked_accounts;
const totalLinkedAccounts = linkedAccounts?.length;

// Log all variables for verification
console.log("=== USER DATA ===");
console.log("User ID:", userId);
console.log("Created At:", userCreatedAt);
console.log("Has Accepted Terms:", hasAcceptedTerms);
console.log("Is Guest:", isGuest);
console.log("MFA Methods:", mfaMethods);

console.log("\n=== GOOGLE ACCOUNT ===");
console.log("Email:", googleEmail);
console.log("Name:", googleName);
console.log("Subject:", googleSubject);
console.log("Type:", googleType);
console.log("Verified At:", googleVerifiedAt);
console.log("First Verified At:", googleFirstVerifiedAt);
console.log("Latest Verified At:", googleLatestVerifiedAt);

console.log("\n=== WALLET ACCOUNT ===");
console.log("Address:", walletAddress);
console.log("Chain ID:", walletChainId);
console.log("Chain Type:", walletChainType);
console.log("Connector Type:", walletConnectorType);
console.log("Delegated:", walletDelegated);
console.log("ID:", walletId);
console.log("Imported:", walletImported);
console.log("Recovery Method:", walletRecoveryMethod);
console.log("Type:", walletType);
console.log("Verified At:", walletVerifiedAt);
console.log("First Verified At:", walletFirstVerifiedAt);
console.log("Latest Verified At:", walletLatestVerifiedAt);
console.log("Wallet Client:", walletClient);
console.log("Wallet Client Type:", walletClientType);
console.log("Wallet Index:", walletIndex);

console.log("\n=== SUMMARY ===");
console.log("Total Linked Accounts:", totalLinkedAccounts);



  return (
    <SafeAreaView className={`h-full ${lightMode ? 'bg-light-background' : 'bg-primary'}`}>
      <ScrollView>
        <Text className={`${lightMode ? 'text-light-text' : 'text-grey-100'}`}>Earn</Text>
      </ScrollView>
    </SafeAreaView>
  )
}
