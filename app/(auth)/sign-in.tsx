import { View, Text } from 'react-native'
import React from 'react'
import { SafeAreaView } from 'react-native-safe-area-context'
import LoginWithEmail from '@/components/LoginWithEmail'

const SignIn = () => {
  return (
    <SafeAreaView>
      <Text>SignIn</Text>
      <LoginWithEmail/>
    </SafeAreaView>
  )
}

export default SignIn