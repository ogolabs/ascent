import React, { createContext, useContext, useEffect, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { Appearance } from 'react-native';

type ThemeContextType = {
  lightMode: boolean;
  togglelightMode: () => void;
};

const ThemeContext = createContext<ThemeContextType>({
  lightMode: false,
  togglelightMode: () => {},
});

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lightMode, setlightMode] = useState<boolean>(false);

  useEffect(() => {
    // Load saved theme preference
    const loadTheme = async () => {
      try {
        const savedTheme = await SecureStore.getItemAsync('themePreference');
        if (savedTheme) {
          setlightMode(savedTheme === 'dark');
        } else {
          // Default to system preference if no saved preference
          setlightMode(Appearance.getColorScheme() === 'dark');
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
          setlightMode(colorScheme === 'dark');
        }
      });
    });

    return () => subscription.remove();
  }, []);

  const togglelightMode = async () => {
    const newMode = !lightMode;
    setlightMode(newMode);
    await SecureStore.setItemAsync('themePreference', newMode ? 'dark' : 'light');
  };

  return (
    <ThemeContext.Provider value={{ lightMode, togglelightMode }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);