import { useTheme } from '@/contexts/ThemeContext';
import React from 'react'
import { View, Text, SafeAreaView } from 'react-native'

export default function Swap() {
  

  return (
    <SafeAreaView className={`flex-1 pt-6 px-4 ${darkMode ? 'bg-light-background' : 'bg-light-text'}`}>

      <Text className={`${darkMode ? "text-light-text": "text-white"}`}>Swap</Text>

    </SafeAreaView>
  )
}