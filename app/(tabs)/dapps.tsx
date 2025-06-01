import { useTheme } from '@/contexts/ThemeContext';
import React from 'react';
import { ScrollView, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function Dapps() {
  const { lightMode, togglelightMode } = useTheme();

  return (
    <SafeAreaView className={`h-full ${lightMode ? 'bg-light-background' : 'bg-primary'}`}>
      <ScrollView>
        <Text className={`${lightMode ? 'text-light-text' : 'text-grey-100'}`}>Dapps</Text>
      </ScrollView>
    </SafeAreaView>
  )
};