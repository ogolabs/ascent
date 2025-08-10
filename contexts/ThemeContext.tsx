import React, { createContext, useContext, useEffect, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { Appearance } from 'react-native';

type ThemeContextType = {
  darkMode: boolean;
  toggledarkMode: () => void;
};

const ThemeContext = createContext<ThemeContextType>({
  darkMode: false,
  toggledarkMode: () => {},
});

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [darkMode, setdarkMode] = useState<boolean>(false);

  useEffect(() => {
    // Load saved theme preference
    const loadTheme = async () => {
      try {
        const savedTheme = await SecureStore.getItemAsync('themePreference');
        if (savedTheme) {
          setdarkMode(savedTheme === 'dark');
        } else {
          // Default to system preference if no saved preference
          setdarkMode(Appearance.getColorScheme() === 'dark');
        }
      } catch (error) {
        console.error('Error loading theme:', error);
      }
    };
    loadTheme();

    // Listen for system theme changes
    const subscription = Appearance.addChangeListener(({ colorScheme }) => {
      // Only change if user hasn't set a preference
      SecureStore.getItemAsync('themePreference').then((savedTheme) => {
        if (!savedTheme) {
          setdarkMode(colorScheme === 'dark');
        }
      });
    });

    return () => subscription.remove();
  }, []);

  const toggledarkMode = async () => {
    const newMode = !darkMode;
    setdarkMode(newMode);
    await SecureStore.setItemAsync('themePreference', newMode ? 'dark' : 'light');
  };

  return (
    <ThemeContext.Provider value={{ darkMode, toggledarkMode }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);