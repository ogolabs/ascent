import { View, Text } from 'react-native'
import React from 'react'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Link, Redirect } from 'expo-router'
import { usePrivy } from '@privy-io/expo'

const OnboardingScreen = () => {
  const {isReady, user} = usePrivy();

  if (isReady && user ) return <Redirect href="/home"/>

  return (
    <SafeAreaView className='flex-1 justify-center items-center'>
      <Text className='mb-4'>Onboarding......</Text>
      <Link href="/(auth)/sign-in">Get Started</Link>
    </SafeAreaView>
  )
}

export default OnboardingScreen