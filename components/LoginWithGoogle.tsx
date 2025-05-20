import React from 'react'
import { useLoginWithOAuth } from '@privy-io/expo';
import { Button } from 'react-native';
import { router } from 'expo-router';

const LoginWithGoogle = ()=> {
  const { login, state } = useLoginWithOAuth();

  return (
    <Button
    title={state.status === 'loading' ? 'Logging in...' : 'Login with Google'}
      onPress={() => {login({ provider: 'google' })
        if (state.status === "done") router.push("/(tabs)/home")
    }}
      disabled={state.status === 'loading'}
    />
  );
}

export default LoginWithGoogle;