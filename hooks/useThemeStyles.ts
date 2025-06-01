import { useTheme } from '@/contexts/ThemeContext';

export const useThemeStyles = () => {
  const { lightMode } = useTheme();

  const getBackgroundColor = () => ({
    backgroundColor: lightMode ? '#1F2937' : '#FFFFFF',
  });

  const getTextColor = () => ({
    color: lightMode ? '#FFFFFF' : '#1F2937',
  });

  const getCardColor = () => ({
    backgroundColor: lightMode ? '#374151' : '#F3F4F6',
  });

  return {
    getBackgroundColor,
    getTextColor,
    getCardColor,
    lightMode,
  };
};