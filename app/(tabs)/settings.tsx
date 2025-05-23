import React from 'react';
import { ScrollView, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import LogoutButton from "@/components/LogoutButton"

export default function Settings() {
  return (
    <SafeAreaView className='h-full bg-primary'>
      <ScrollView>
      <Text className='text-white-100'>Settings</Text>
      <LogoutButton/>
      </ScrollView>
    </SafeAreaView>
  );
}

