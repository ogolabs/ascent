import { useState } from 'react';
import { useLoginWithEmail } from '@privy-io/expo';
import { Button, TextInput, View } from 'react-native';
import React from 'react';
import { router } from 'expo-router';

const LoginWithEmail = () => {
const [email, setEmail] = useState('');
const [code, setCode] = useState('');
const { sendCode, loginWithCode } = useLoginWithEmail();

return (
    <View>
        <TextInput value={email} onChangeText={setEmail} placeholder="Email" />
        <Button title='Send Code' onPress={() => sendCode({ email })}/>
        <TextInput value={code} onChangeText={setCode} placeholder="Code" />
        <Button title='Login with code' onPress={() => {loginWithCode({ code, email })
            router.push("/(auth)/create-wallet")
        }} />
    </View>
);
}

export default LoginWithEmail;