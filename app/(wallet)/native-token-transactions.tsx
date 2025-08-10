import { useTheme } from '@/contexts/ThemeContext';
import React from 'react';
import { View, Text, SafeAreaView } from 'react-native';

export default function NativeTokenTransactions() {
  

  return (
    <SafeAreaView className={`flex-1 pt-6 px-4 ${darkMode ? 'bg-light-background' : 'bg-light-text'}`}>

      <Text>NativeTokenTransactions</Text>
    </SafeAreaView>
  )
}