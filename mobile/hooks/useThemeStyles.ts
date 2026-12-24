import { useTheme } from '@/contexts/ThemeContext';

export const useThemeStyles = () => {
  const { darkMode } = useTheme();

  const getBackgroundColor = () => ({
    backgroundColor: darkMode ? '#1F2937' : '#FFFFFF',
  });

  const getTextColor = () => ({
    color: darkMode ? '#FFFFFF' : '#1F2937',
  });

  const getCardColor = () => ({
    backgroundColor: darkMode ? '#374151' : '#F3F4F6',
  });

  return {
    getBackgroundColor,
    getTextColor,
    getCardColor,
    darkMode,
  };
};