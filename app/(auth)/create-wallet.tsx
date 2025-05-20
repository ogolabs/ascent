import { View, Text, Button } from 'react-native';
import React from 'react';
import { useEmbeddedEthereumWallet } from '@privy-io/expo';
import { SafeAreaView } from 'react-native-safe-area-context';

const CreateWallet = () => {
  // Initialize the wallet creation hook from Privy
  const { create } = useEmbeddedEthereumWallet();

  /**
   * Handles wallet creation when the button is pressed
   */
  const handleCreateWallet = async () => {
    try {
      // Create a new Ethereum wallet
      const wallet = await create();
      
      // Log the results (in a real app, you would store this securely)
      console.log("User's wallet address:", wallet.user?.custom_metadata);
      console.log("Full wallet details:", wallet);
      
      // Here you would typically:
      // 1. Store the wallet securely (using SecureStore or similar)
      // 2. Navigate to the next screen
      // 3. Update your app state
    } catch (error) {
      console.error("Failed to create wallet:", error);
      // Handle errors (show a message to user, etc.)
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <Text style={{ fontSize: 18, marginBottom: 20 }}>Create Your Ethereum Wallet</Text>
      <Button 
        title="Create Wallet" 
        onPress={handleCreateWallet}
        testID="create-wallet-button" // Good practice for testing
      />
      
      {/* Consider adding:
        - Loading indicator
        - Error message display
        - Additional security information */}
    </SafeAreaView>
  )
}

export default CreateWallet;