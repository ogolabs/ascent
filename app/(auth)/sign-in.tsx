import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, Pressable, Modal, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLoginWithOAuth, useLoginWithEmail, usePrivy } from '@privy-io/expo';
import { router } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

const SignIn = () => {
  const { isReady, user } = usePrivy();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [isOtpModalVisible, setIsOtpModalVisible] = useState(false);

  // handle navigation after render
  useEffect(() => {
    if (isReady && user) {
        router.replace("/(tabs)/home");
    }
  }, [isReady, user]);

  // Email login hook
  const { sendCode, loginWithCode, state: emailState } = useLoginWithEmail({
    onSendCodeSuccess: (email) => {
      setIsOtpModalVisible(true);
    },
    onLoginSuccess: (user, isNewUser) => {
      setIsOtpModalVisible(false);
      const message = isNewUser 
        ? 'Welcome! Your account has been created successfully.' 
        : 'Welcome back!';
      
      Alert.alert(
        'Login Successful', 
        message,
        [{ 
          text: 'Continue', 
            onPress: () => router.push("/(tabs)/home")
        }]
      );
    },
    onError: (error) => {
      Alert.alert(
        'Error', 
        error.message || 'Something went wrong. Please try again.',
        [{ text: 'OK' }]
      );
    }
  });

  // OAuth login hook
  const { login: loginWithOAuth, state: oauthState } = useLoginWithOAuth({
    onSuccess: (user, isNewUser) => {
      const message = isNewUser 
        ? 'Welcome! Your account has been created successfully.' 
        : 'Welcome back!';
      
      Alert.alert(
        'Login Successful', 
        message,
        [{ 
          text: 'Continue', 
          onPress: () => router.push("/(tabs)/home")
        }]
      );
    },
    onError: (error) => {
      Alert.alert(
        'Error', 
        error.message || 'Something went wrong with OAuth login.',
        [{ text: 'OK' }]
      );
    }
  });

  // Show loading while Privy is initializing
  if (!isReady) {
    return (
      <View className="flex-1 justify-center items-center bg-gray-100">
        <ActivityIndicator size="large" color="#3B82F6" />
        <Text className="mt-4 text-gray-600">Loading...</Text>
      </View>
    );
  }

  const handleSendCode = async () => {
    if (!email.trim()) {
      Alert.alert('Error', 'Please enter your email address.');
      return;
    }
    
    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      Alert.alert('Error', 'Please enter a valid email address.');
      return;
    }

    try {
      await sendCode({ email: email.trim() });
    } catch (error) {
      console.error('Send code error:', error);
    }
  };

  const handleLoginWithCode = async () => {
    if (!code.trim()) {
      Alert.alert('Error', 'Please enter the verification code.');
      return;
    }

    try {
      await loginWithCode({ code: code.trim() });
    } catch (error) {
      console.error('Login error:', error);
    }
  };

  const closeOtpModal = () => {
    setIsOtpModalVisible(false);
  };

  return (
    <SafeAreaView className="flex-1 bg-primary">
      <View className="flex-1 px-6 justify-center items-center">
        <View className="w-full max-w-sm">
          {/* Header */}
          <View className="items-center mb-10">
            <Text className="text-3xl font-bold text-gray-800 mb-2">Welcome</Text>
            <Text className="text-gray-600 text-center">Sign in to continue</Text>
          </View>

          {/* Email Input */}
          <View className="mb-6 w-full">
            <Text className="text-sm font-medium text-gray-700 mb-2">Email Address</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="your@email.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              className="w-full px-4 py-3 bg-white border border-gray-300 rounded-lg text-gray-900"
            />
          </View>

          {/* Continue with Email Button */}
          <Pressable 
            onPress={handleSendCode}
            className="w-full bg-blue-500 py-3 rounded-lg items-center mb-4"
            disabled={emailState.status === 'sending-code'}
          >
            {emailState.status === 'sending-code' ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Text className="text-white font-semibold">Continue with Email</Text>
            )}
          </Pressable>

          {/* Separator */}
          <View className="flex-row items-center justify-center my-4">
            <View className="flex-1 h-px bg-gray-300" />
            <Text className="mx-4 text-gray-500">OR</Text>
            <View className="flex-1 h-px bg-gray-300" />
          </View>

          {/* OAuth Options */}
          <Pressable 
            onPress={() => loginWithOAuth({ provider: 'google' })}
            className="w-full bg-white border border-gray-300 py-3 rounded-lg items-center mb-4 flex-row justify-center"
            disabled={oauthState.status === 'loading'}
          >
            {oauthState.status === 'loading' ? (
              <ActivityIndicator size="small" color="#3B82F6" />
            ) : (
              <>
                <MaterialIcons name="account-circle" size={20} color="#DB4437" />
                <Text className="ml-2 text-gray-800 font-medium">Continue with Google</Text>
              </>
            )}
          </Pressable>

          <Pressable 
            onPress={() => loginWithOAuth({ provider: 'apple' })}
            className="w-full bg-black py-3 rounded-lg items-center flex-row justify-center"
            disabled={oauthState.status === 'loading'}
          >
            {oauthState.status === 'loading' ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <>
                <MaterialIcons name="apple" size={22} color="#ffffff" />
                <Text className="ml-2 text-white font-medium">Continue with Apple</Text>
              </>
            )}
          </Pressable>
        </View>
      </View>

      {/* OTP Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={isOtpModalVisible}
        onRequestClose={closeOtpModal}
      >
        <View className="flex-1 justify-end">
          <View className="bg-white rounded-t-3xl p-6 shadow-lg">
            {/* Modal Header */}
            <View className="flex-row items-center justify-between mb-6">
              <Text className="text-xl font-bold text-gray-800">Verification Code</Text>
              <Pressable onPress={closeOtpModal}>
                <MaterialIcons name="close" size={24} color="#000000" />
              </Pressable>
            </View>

            {/* Modal Content */}
            <Text className="text-gray-600 mb-6">
              We've sent a verification code to {email}. Please enter it below.
            </Text>

            {/* OTP Input */}
            <View className="mb-6">
              <Text className="text-sm font-medium text-gray-700 mb-2">
                6-Digit Code
              </Text>
              <TextInput
                value={code}
                onChangeText={setCode}
                placeholder="Enter code"
                keyboardType="number-pad"
                maxLength={6}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg bg-white text-gray-900 text-center text-lg tracking-widest"
              />
            </View>

            {/* Verify Button */}
            <Pressable 
              onPress={handleLoginWithCode}
              className="w-full bg-blue-500 py-4 rounded-lg items-center mb-4"
              disabled={emailState.status === 'submitting-code'}
            >
              {emailState.status === 'submitting-code' ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text className="text-white font-semibold">Verify & Continue</Text>
              )}
            </Pressable>

            {/* Resend Code */}
            <View className="items-center mt-2">
              <Text className="text-gray-600 mb-2">Didn't receive the code?</Text>
              <Pressable 
                onPress={handleSendCode}
                disabled={emailState.status === 'sending-code'}
              >
                <Text className="text-blue-500 font-medium">
                  {emailState.status === 'sending-code' ? 'Sending...' : 'Resend Code'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

export default SignIn;