import React from 'react';
import { ScrollView, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import SecuritySettings from '@/components/SecuritySettings';

export default function Settings() {
  return (
    <SafeAreaView className='h-full bg-primary'>
      <ScrollView className='flex-1'>
        <Text className='text-white-100'>Settings</Text>
        <SecuritySettings/>
      </ScrollView>
    </SafeAreaView>
  );
}

