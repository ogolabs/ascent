import React, { FC, useState } from 'react';
import { Button, TextInput, View } from 'react-native';
import { dynamicClient } from '../../constants/dynamicClient';
import { SafeAreaView } from 'react-native-safe-area-context';

const EmailSignIn: FC = () => {
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  
  const handleSendOTP = async () => {
    try {
      await dynamicClient.auth.email.sendOTP(email);
      setOtpSent(true);
    } catch (error) {
      console.error('Error sending OTP:', error);
    }
  };
  
  const handleResendOTP = async () => {
    try {
      await dynamicClient.auth.email.resendOTP();
    } catch (error) {
      console.error('Error resending OTP:', error);
    }
  };
  
  const handleVerifyOTP = async () => {
    try {
      await dynamicClient.auth.email.verifyOTP(otp);ha
    } catch (error) {
      console.error('Error verifying OTP:', error);
    }
  };
  
  return (
    <SafeAreaView className=''>
      {!otpSent ? (
        <View>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="Enter your email"
          />
          
          <Button title="Send OTP" onPress={handleSendOTP} />
        </View>
      ) : (
        <View>
          <TextInput
            value={otp}
            onChangeText={setOtp}
            placeholder="Enter OTP"
          />
          
          <Button title="Verify OTP" onPress={handleVerifyOTP} />
          
          <Button title="Resend OTP" onPress={handleResendOTP} />
        </View>
      )}
    </SafeAreaView>
  );
};

export default EmailSignIn;