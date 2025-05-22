import { View, Text } from 'react-native'
import React from 'react'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Link, Redirect } from 'expo-router'
import { usePrivy } from '@privy-io/expo'

const OnboardingScreen = () => {
  const {isReady, user} = usePrivy();

  if (isReady && user ) return <Redirect href="/(tabs)/home"/>

  return (
    <SafeAreaView className='bg-primary flex-1 justify-center items-center'>
      <Text className='mb-4 text-white'>Onboarding......</Text>
      <Link href="/(auth)/sign-in" className='bg-white px-4 py-2 rounded-lg'>Get Started</Link>
    </SafeAreaView>
  )
}

export default OnboardingScreen