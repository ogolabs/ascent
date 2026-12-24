import React, { createContext, use, useEffect, useState } from "react";
import * as SecureStore from "expo-secure-store";
import { Appearance } from "react-native";

type ThemeContextType = {
  darkMode: boolean;
  toggledarkMode: () => void;
};

const ThemeContext = createContext<ThemeContextType>({
  darkMode: true,
  toggledarkMode: () => {},
});

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  // Dark Navy (#0F214D) is Ascent's signature default theme
  const [darkMode, setdarkMode] = useState<boolean>(true);

  useEffect(() => {
    const loadTheme = async () => {
      try {
        const savedTheme = await SecureStore.getItemAsync("themePreference");
        if (savedTheme) {
          setdarkMode(savedTheme === "dark");
        }
      } catch (error) {
        console.error("Error loading theme:", error);
      }
    };
    loadTheme();

    const subscription = Appearance.addChangeListener(({ colorScheme }) => {
      SecureStore.getItemAsync("themePreference").then((savedTheme) => {
        if (!savedTheme && colorScheme) {
          setdarkMode(colorScheme === "dark");
        }
      });
    });

    return () => subscription.remove();
  }, []);

  const toggledarkMode = async () => {
    const newMode = !darkMode;
    setdarkMode(newMode);
    await SecureStore.setItemAsync(
      "themePreference",
      newMode ? "dark" : "light"
    );
  };

  return <ThemeContext value={{ darkMode, toggledarkMode }}>{children}</ThemeContext>;
};

export const useTheme = () => use(ThemeContext);
