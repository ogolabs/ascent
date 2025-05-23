import React from 'react';
import { ScrollView, Text } from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

export default function Dapps() {
  return (
    <SafeAreaView className='h-full bg-primary'>
      <ScrollView>
        <Text className='text-white'>Dapps</Text>
      </ScrollView>
    </SafeAreaView>
  )
};