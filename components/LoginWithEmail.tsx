import { FC, useState } from 'react';
import { useLoginWithEmail } from '@privy-io/expo';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, TextInput, View } from 'react-native';
import React from 'react';

const LoginWithEmail: FC = () => {
const [email, setEmail] = useState('');
const [code, setCode] = useState('');
const { sendCode, loginWithCode } = useLoginWithEmail();

return (
    <View>
        <TextInput value={email} onChangeText={setEmail} placeholder="Email" />
        <Button title='Send code' onPress={() => sendCode({ email })}>Send Code</Button>
        <TextInput value={code} onChangeText={setCode} placeholder="Code" />
        <Button title='Login with code' onPress={() => loginWithCode({ code, email })}>Login</Button>
    </View>
);
}

export default LoginWithEmail;