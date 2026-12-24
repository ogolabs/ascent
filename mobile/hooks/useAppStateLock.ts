import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import * as SecureStore from 'expo-secure-store';

export const useAppStateLock = () => {
  const [appStateVisible, setAppStateVisible] = useState(AppState.currentState);

  useEffect(() => {
    const handleAppStateChange = async (nextAppState: string) => {
      const biometricsEnabled = await SecureStore.getItemAsync('biometricsEnabled');
      
      // Set the app state for UI changes
      setAppStateVisible(nextAppState as typeof appStateVisible);

      if (biometricsEnabled !== 'true') return;

      // Only lock when app goes to background (not inactive)
      // 'inactive' happens during navigation, 'background' means truly backgrounded
      if (nextAppState === 'background') {
        await SecureStore.setItemAsync('isLocked', 'true');
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      subscription.remove();
    };
  }, []);

  return { appStateVisible };
};