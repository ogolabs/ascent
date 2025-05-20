import { Image } from 'expo-image';
import React from 'react';
import { Text } from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

export default function HomeScreen() {
  return (
    <SafeAreaView className='h-full bg-blue-300'>
      <Text className='text-white'>Hello</Text>
    </SafeAreaView>
  )
};