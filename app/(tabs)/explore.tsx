import React from 'react';
import { Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import LogoutButton from "@/components/LogoutButton"

export default function Explore() {
  return (
    <SafeAreaView className='h-full bg-primary'>
      <Text className='text-white-100'>Hello</Text>
      <LogoutButton/>
    </SafeAreaView>
  );
}

