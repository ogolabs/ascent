import React from 'react';
import { ScrollView, Text } from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

export default function HomeScreen() {
  return (
    <SafeAreaView className='h-full bg-primary'>
      <ScrollView>
        <Text className='text-white'>Hello</Text>
      </ScrollView>
    </SafeAreaView>
  )
};