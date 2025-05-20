import React from 'react';
import { Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import LogoutButton from "@/components/LogoutButton"

export default function Explore() {
  return (
    <SafeAreaView className='h-full bg-blue-300'>
      <Text>Hello</Text>
      <LogoutButton/>
    </SafeAreaView>
  );
}

